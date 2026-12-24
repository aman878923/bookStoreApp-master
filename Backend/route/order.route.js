import express from "express";
import { authenticateJWT, requireAdmin } from "../middleware/auth.js";
import {
  createOrder,
  validateCoupon,
  getUserOrders,
  getOrderById,
  cancelOrder,
  getOrderCount,
  getRevenue,
  getRecentOrders,
  getAllOrders,
  updateOrderStatus,
} from "../controller/order.controller.js";

const router = express.Router();

router.post("/validate-coupon", authenticateJWT, validateCoupon);
router.post("/create", authenticateJWT, createOrder);
router.get("/my-orders", authenticateJWT, getUserOrders);
router.get("/count", authenticateJWT, requireAdmin, getOrderCount);
router.get("/revenue", authenticateJWT, requireAdmin, getRevenue);
router.get("/recent", authenticateJWT, requireAdmin, getRecentOrders);
router.get("/all", authenticateJWT, requireAdmin, getAllOrders);
router.patch("/:orderId/cancel", authenticateJWT, cancelOrder);
router.patch("/:orderId/status", authenticateJWT, requireAdmin, updateOrderStatus);
router.get("/:orderId", authenticateJWT, getOrderById);

export default router;
