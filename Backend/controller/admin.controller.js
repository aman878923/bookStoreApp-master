import mongoose from "mongoose";
import Coupon from "../model/coupon.model.js";
import Order from "../model/order.model.js";
import User from "../model/user.model.js";
import { escapeRegex } from "../utils/bookQuery.js";

export const listCoupons = async (req, res, next) => {
  try {
    res.json(await Coupon.find().sort({ code: 1 }).lean());
  } catch (error) {
    next(error);
  }
};

export const saveCoupon = async (req, res, next) => {
  const { id } = req.params;
  const { code, discountType, value, minOrderAmount, active, expiresAt, usageLimit } = req.body;
  const normalizedCode = typeof code === "string" ? code.trim().toUpperCase() : "";
  const expiration = expiresAt === null ? null : new Date(expiresAt);
  if (
    (id ? !mongoose.isValidObjectId(id) : !/^[A-Z0-9_-]{2,32}$/.test(normalizedCode)) ||
    !["percentage", "fixed"].includes(discountType) ||
    !Number.isFinite(value) || value < 0.01 || (discountType === "percentage" && value > 100) ||
    !Number.isFinite(minOrderAmount) || minOrderAmount < 0 ||
    typeof active !== "boolean" ||
    (expiration && (typeof expiresAt !== "string" || !Number.isFinite(expiration.getTime()))) ||
    (usageLimit !== null && (!Number.isSafeInteger(usageLimit) || usageLimit < 1))
  ) {
    return res.status(400).json({ message: "Check the coupon code, discount, minimum spend, expiration and usage limit." });
  }

  const fields = { discountType, value, minOrderAmount, active, expiresAt: expiration, usageLimit };
  try {
    const coupon = id
      ? await Coupon.findByIdAndUpdate(id, { $set: fields }, { new: true, runValidators: true })
      : await Coupon.create({ ...fields, code: normalizedCode });
    if (!coupon) return res.status(404).json({ message: "Coupon not found." });
    res.status(id ? 200 : 201).json(coupon);
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: "That coupon code already exists." });
    next(error);
  }
};

export const findCustomers = async (req, res, next) => {
  const query = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 120) : "";
  const page = Math.max(1, Math.min(10000, parseInt(req.query.page, 10) || 1));
  try {
    const match = {};
    if (query) {
      const pattern = new RegExp(escapeRegex(query), "i");
      match.$or = [{ fullname: pattern }, { email: pattern }];
      if (/^[a-f0-9]{24}$/i.test(query)) {
        const order = await Order.findById(query).select("user").lean();
        if (order) match.$or.push({ _id: order.user });
      }
    }
    const customers = await User.find(match).select("fullname email role createdAt")
      .sort({ createdAt: -1, _id: -1 }).skip((page - 1) * 20).limit(21).lean();
    res.json({ customers: customers.slice(0, 20), hasMore: customers.length > 20 });
  } catch (error) {
    next(error);
  }
};

export const customerOrders = async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid customer ID." });
  }
  try {
    const orders = await Order.find({ user: req.params.id })
      .select("status paymentStatus totalAmount createdAt")
      .sort({ createdAt: -1, _id: -1 }).limit(20).lean();
    res.json(orders);
  } catch (error) {
    next(error);
  }
};
