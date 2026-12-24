import mongoose from "mongoose";
import Order from "../model/order.model.js";
import Book from "../model/book.model.js";
import User from "../model/user.model.js";
import UserActivity from "../model/userActivity.model.js";
import { sendOrderConfirmationEmail } from "../utils/emailService.js";
import { computeVerifiedOrder } from "../utils/orderPricing.js";
import { ALLOWED_ORDER_STATUSES, isValidOrderStatus } from "../utils/validation.js";
import { emitOrderCreated, emitOrderStatusUpdated } from "../config/socket.js";

const ALLOWED_PAYMENT_METHODS = new Set(["credit_card", "debit_card", "paypal"]);
const REQUIRED_ADDRESS_FIELDS = ["street", "city", "state", "zipCode", "country"];

export const createOrder = async (req, res) => {
  try {
    const { books, shippingAddress, paymentMethod } = req.body;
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

    if (
      !shippingAddress ||
      typeof shippingAddress !== "object" ||
      REQUIRED_ADDRESS_FIELDS.some(
        (field) =>
          typeof shippingAddress[field] !== "string" ||
          !shippingAddress[field].trim()
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Complete shipping address is required",
      });
    }

    const sanitizedAddress = {
      street: shippingAddress.street.trim(),
      city: shippingAddress.city.trim(),
      state: shippingAddress.state.trim(),
      zipCode: shippingAddress.zipCode.trim(),
      country: shippingAddress.country.trim(),
    };

    const requestedItems = [];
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
      requestedItems.push({ bookId: String(bookId), quantity });
    }

    const uniqueBookIds = [...new Set(requestedItems.map((i) => i.bookId))];
    const dbBooks = await Book.find({ _id: { $in: uniqueBookIds } });
    const bookMap = new Map(dbBooks.map((b) => [b._id.toString(), b]));

    let verifiedBooks;
    let totalAmount;
    try {
      ({ verifiedBooks, totalAmount } = computeVerifiedOrder(requestedItems, bookMap));
    } catch (pricingError) {
      return res.status(pricingError.statusCode || 400).json({
        success: false,
        message: pricingError.message,
      });
    }

    const order = await Order.create({
      user: userId,
      books: verifiedBooks,
      shippingAddress: sanitizedAddress,
      paymentMethod,
      totalAmount,
    });

    await UserActivity.insertMany(
      verifiedBooks.map((item) => ({
        userId,
        bookId: item.book,
        activityType: "purchase",
      }))
    );

    await order.populate([
      { path: "books.book" },
      { path: "user", select: "fullname email" },
    ]);
    emitOrderCreated(order);
    await sendOrderConfirmationEmail(req.user.email, order);

    res.status(201).json({
      success: true,
      order,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to create order",
      error: error.message,
    });
  }
};
// order.controller.js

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
      {
        $group: {
          _id: { month: { $month: "$createdAt" } },
          amount: { $sum: "$totalAmount" },
        },
      },
      {
        $sort: { _id: 1 },
      },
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
      .populate("books.book")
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
      "books.book"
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
      .populate("books.book", "name price category image");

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

    const order = await Order.findByIdAndUpdate(
      orderId,
      { status },
      { new: true, runValidators: true }
    )
      .populate("user", "fullname email")
      .populate("books.book", "name price category image");

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    emitOrderStatusUpdated(order);

    return res.status(200).json({
      success: true,
      message: "Order status updated",
      order,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to update order status",
    });
  }
};

