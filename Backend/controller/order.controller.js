import crypto from "crypto";
import mongoose from "mongoose";
import Order from "../model/order.model.js";
import Book from "../model/book.model.js";
import Coupon from "../model/coupon.model.js";
import User from "../model/user.model.js";
import UserActivity from "../model/userActivity.model.js";
import { sendOrderConfirmationEmail } from "../utils/emailService.js";
import {
  computeVerifiedOrder,
  evaluateCoupon,
  computeOrderPricing,
  canCancelOrder,
} from "../utils/orderPricing.js";
import {
  ALLOWED_ORDER_STATUSES,
  isValidOrderStatus,
  validateAddressInput,
} from "../utils/validation.js";
import { emitOrderCreated, emitOrderStatusUpdated } from "../config/socket.js";

const ALLOWED_PAYMENT_METHODS = new Set(["credit_card", "debit_card", "paypal"]);

const restoreStock = async (items) => {
  if (!Array.isArray(items) || items.length === 0) return;
  await Promise.all(
    items.map((item) =>
      Book.findByIdAndUpdate(item.book, {
        $inc: { stock: Number(item.quantity || 0) },
      })
    )
  );
};

export const validateCoupon = async (req, res) => {
  try {
    const rawCode = typeof req.body?.code === "string" ? req.body.code.trim().toUpperCase() : "";
    const subtotal = Number(req.body?.subtotal || 0);

    if (!rawCode) {
      return res.status(400).json({
        success: false,
        message: "Coupon code is required",
      });
    }

    const coupon = await Coupon.findOne({ code: rawCode }).lean();
    const evaluation = evaluateCoupon(coupon, subtotal);

    if (!evaluation.valid) {
      return res.status(400).json({
        success: false,
        message: evaluation.reason,
      });
    }

    return res.status(200).json({
      success: true,
      coupon: {
        code: evaluation.code,
        discountType: evaluation.discountType,
        value: evaluation.value,
        discountAmount: evaluation.discountAmount,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to validate coupon",
    });
  }
};

export const createOrder = async (req, res) => {
  const decrementedItems = [];
  let reservedCouponId;
  let orderCreated = false;
  try {
    const { books, shippingAddress, paymentMethod, couponCode, saveAddress } = req.body;
    const userId = req.user.id;

    if (!Array.isArray(books) || books.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Order must contain at least one book",
      });
    }

    if (!ALLOWED_PAYMENT_METHODS.has(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment method",
      });
    }

    const addressResult = validateAddressInput(shippingAddress);
    if (!addressResult.valid) {
      return res.status(400).json({
        success: false,
        message: addressResult.error,
      });
    }
    const sanitizedAddress = addressResult.data;

    // Aggregate duplicate book IDs cleanly
    const quantityByBookId = new Map();
    for (const item of books) {
      const bookId = item?.book;
      const quantity = Number(item?.quantity);
      if (
        !mongoose.isValidObjectId(bookId) ||
        !Number.isInteger(quantity) ||
        quantity < 1
      ) {
        return res.status(400).json({
          success: false,
          message: "Each order item must have a valid book id and positive integer quantity",
        });
      }
      const key = String(bookId);
      quantityByBookId.set(key, (quantityByBookId.get(key) || 0) + quantity);
    }

    const requestedItems = Array.from(quantityByBookId.entries()).map(
      ([bookId, quantity]) => ({ bookId, quantity })
    );
    const uniqueBookIds = requestedItems.map((i) => i.bookId);
    const dbBooks = await Book.find({ _id: { $in: uniqueBookIds } });
    const bookMap = new Map(dbBooks.map((b) => [b._id.toString(), b]));

    let verifiedBooks;
    let subtotal;
    try {
      ({ verifiedBooks, subtotal } = computeVerifiedOrder(requestedItems, bookMap));
    } catch (pricingError) {
      return res.status(pricingError.statusCode || 400).json({
        success: false,
        message: pricingError.message,
      });
    }

    // Optional coupon validation
    let appliedCouponDoc = null;
    let discountAmount = 0;
    if (typeof couponCode === "string" && couponCode.trim()) {
      const normalizedCode = couponCode.trim().toUpperCase();
      appliedCouponDoc = await Coupon.findOne({ code: normalizedCode });
      const evaluation = evaluateCoupon(appliedCouponDoc, subtotal);
      if (!evaluation.valid) {
        return res.status(400).json({
          success: false,
          message: evaluation.reason,
        });
      }
      discountAmount = evaluation.discountAmount;
    }

    const pricing = computeOrderPricing({ subtotal, discountAmount });

    // Atomically decrement stock for each item; roll back on conflict
    for (const item of verifiedBooks) {
      const updated = await Book.findOneAndUpdate(
        { _id: item.book, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } },
        { new: true }
      );
      if (!updated) {
        await restoreStock(decrementedItems);
        const bookDoc = bookMap.get(String(item.book));
        return res.status(409).json({
          success: false,
          message: `Insufficient stock for "${bookDoc?.name || "selected book"}"`,
        });
      }
      decrementedItems.push(item);
    }

    if (appliedCouponDoc) {
      const coupon = await Coupon.findOneAndUpdate(
        {
          _id: appliedCouponDoc._id,
          active: true,
          updatedAt: appliedCouponDoc.updatedAt,
          $and: [
            { $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }] },
            { $or: [{ usageLimit: null }, { $expr: { $lt: [{ $ifNull: ["$usedCount", 0] }, "$usageLimit"] } }] },
          ],
        },
        { $inc: { usedCount: 1 } },
        { timestamps: false }
      );
      if (!coupon) {
        await restoreStock(decrementedItems);
        return res.status(409).json({
          success: false,
          message: "This coupon changed or is no longer available. Please check it again.",
        });
      }
      reservedCouponId = coupon._id;
    }

    const paymentReference = `PAY-${Date.now().toString(36).toUpperCase()}-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;

    const order = await Order.create({
      user: userId,
      books: verifiedBooks,
      shippingAddress: sanitizedAddress,
      paymentMethod,
      paymentStatus: "paid",
      paymentReference,
      subtotal: pricing.subtotal,
      discountAmount: pricing.discountAmount,
      couponCode: appliedCouponDoc ? appliedCouponDoc.code : null,
      shippingCost: pricing.shippingCost,
      taxAmount: pricing.taxAmount,
      totalAmount: pricing.totalAmount,
    });
    orderCreated = true;

    await UserActivity.insertMany(
      verifiedBooks.map((item) => ({
        userId,
        bookId: item.book,
        activityType: "purchase",
      }))
    );

    const userDoc = await User.findById(userId).select(
      "email notificationPreferences addresses"
    );

    if (saveAddress && userDoc) {
      const alreadySaved = userDoc.addresses.some(
        (addr) =>
          addr.street.toLowerCase() === sanitizedAddress.street.toLowerCase() &&
          addr.zipCode.toLowerCase() === sanitizedAddress.zipCode.toLowerCase()
      );
      if (!alreadySaved) {
        if (sanitizedAddress.isDefault || userDoc.addresses.length === 0) {
          userDoc.addresses.forEach((a) => {
            a.isDefault = false;
          });
          sanitizedAddress.isDefault = true;
        }
        userDoc.addresses.push(sanitizedAddress);
        await userDoc.save();
      }
    }

    await order.populate([
      { path: "books.book", select: "name author isbn price category image" },
      { path: "user", select: "fullname email" },
    ]);
    emitOrderCreated(order);

    const shouldSendEmail =
      userDoc?.notificationPreferences?.emailNotifications !== false &&
      userDoc?.notificationPreferences?.orderUpdates !== false;
    if (shouldSendEmail) {
      try {
        await sendOrderConfirmationEmail(req.user.email, order);
      } catch (emailError) {
        console.error("Order confirmation email error:", emailError);
      }
    }

    res.status(201).json({
      success: true,
      order,
    });
  } catch (error) {
    if (!orderCreated) {
      if (reservedCouponId) {
        await Coupon.updateOne({ _id: reservedCouponId }, { $inc: { usedCount: -1 } }, { timestamps: false });
      }
      await restoreStock(decrementedItems);
    }
    res.status(500).json({
      success: false,
      message: "Failed to create order",
      error: error.message,
    });
  }
};

export const cancelOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    if (!mongoose.isValidObjectId(orderId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order id",
      });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    if (order.user.toString() !== req.user.id) {
      const requestingUser = await User.findById(req.user.id).select("role");
      if (!requestingUser || requestingUser.role !== "admin") {
        return res.status(403).json({
          success: false,
          message: "Not authorized to cancel this order",
        });
      }
    }

    if (!canCancelOrder(order)) {
      return res.status(400).json({
        success: false,
        message: `Orders in "${order.status}" status can no longer be cancelled`,
      });
    }

    order.status = "cancelled";
    order.cancelledAt = new Date();
    if (order.paymentStatus === "paid") {
      order.paymentStatus = "refunded";
    }
    await order.save();
    await restoreStock(order.books);

    await order.populate([
      { path: "books.book", select: "name author isbn price category image" },
      { path: "user", select: "fullname email" },
    ]);

    emitOrderStatusUpdated(order);

    return res.status(200).json({
      success: true,
      message: "Order cancelled and stock restored",
      order,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to cancel order",
    });
  }
};

export const getOrderCount = async (req, res) => {
  try {
    const count = await Order.countDocuments();
    res.status(200).json({ count });
  } catch (error) {
    res.status(500).json({ message: "Error fetching order count" });
  }
};

export const getRevenue = async (req, res) => {
  try {
    const revenue = await Order.aggregate([
      { $match: { status: { $ne: "cancelled" } } },
      {
        $group: {
          _id: { month: { $month: "$createdAt" } },
          amount: { $sum: "$totalAmount" },
        },
      },
      { $sort: { _id: 1 } },
    ]);
    res.status(200).json(revenue);
  } catch (error) {
    res.status(500).json({ message: "Error fetching revenue data" });
  }
};

export const getRecentOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .sort({ createdAt: -1 })
      .limit(10)
      .populate("user", "fullname email");
    res.status(200).json(orders);
  } catch (error) {
    res.status(500).json({ message: "Error fetching recent orders" });
  }
};

export const getUserOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user.id })
      .populate("books.book", "name author isbn price category image stock")
      .sort("-createdAt");

    res.status(200).json({
      success: true,
      orders,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch orders",
      error: error.message,
    });
  }
};

export const getOrderById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.orderId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order id",
      });
    }

    const order = await Order.findById(req.params.orderId).populate(
      "books.book",
      "name author isbn price category image stock"
    );

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    if (order.user.toString() !== req.user.id) {
      const requestingUser = await User.findById(req.user.id).select("role");
      if (!requestingUser || requestingUser.role !== "admin") {
        return res.status(403).json({
          success: false,
          message: "Not authorized to view this order",
        });
      }
    }

    res.status(200).json({
      success: true,
      order,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch order",
      error: error.message,
    });
  }
};

export const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .sort({ createdAt: -1 })
      .populate("user", "fullname email")
      .populate("books.book", "name author isbn price category image stock");

    return res.status(200).json({
      success: true,
      orders,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch orders",
    });
  }
};

export const updateOrderStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;

    if (!mongoose.isValidObjectId(orderId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order id",
      });
    }

    if (!isValidOrderStatus(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Allowed values: ${ALLOWED_ORDER_STATUSES.join(", ")}`,
      });
    }

    const existing = await Order.findById(orderId);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    const wasCancelled = existing.status === "cancelled";
    existing.status = status;
    if (status === "cancelled" && !wasCancelled) {
      existing.cancelledAt = new Date();
      if (existing.paymentStatus === "paid") {
        existing.paymentStatus = "refunded";
      }
      await restoreStock(existing.books);
    }
    await existing.save();

    await existing.populate([
      { path: "user", select: "fullname email" },
      { path: "books.book", select: "name author isbn price category image stock" },
    ]);

    emitOrderStatusUpdated(existing);

    return res.status(200).json({
      success: true,
      message: "Order status updated",
      order: existing,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to update order status",
    });
  }
};
