import express from "express";
import { authenticateJWT, requireAdmin } from "../middleware/auth.js";
import {
  createOrder,
  getUserOrders,
  getOrderById,
  getOrderCount,
  getRevenue,
  getRecentOrders,
} from "../controller/order.controller.js";

const router = express.Router();

router.post("/create", authenticateJWT, createOrder);
router.get("/my-orders", authenticateJWT, getUserOrders);
router.get("/count", authenticateJWT, requireAdmin, getOrderCount);
router.get("/revenue", authenticateJWT, requireAdmin, getRevenue);
router.get("/recent", authenticateJWT, requireAdmin, getRecentOrders);
router.get("/:orderId", authenticateJWT, getOrderById);

export default router;
