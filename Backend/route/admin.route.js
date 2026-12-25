import express from "express";
import { authenticateJWT, requireAdmin } from "../middleware/auth.js";
import { listCoupons, saveCoupon, findCustomers, customerOrders } from "../controller/admin.controller.js";

const router = express.Router();
router.use(authenticateJWT, requireAdmin);
router.get("/coupons", listCoupons);
router.post("/coupons", saveCoupon);
router.put("/coupons/:id", saveCoupon);
router.get("/customers", findCustomers);
router.get("/customers/:id/orders", customerOrders);
router.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  console.error("Admin request failed:", error);
  res.status(500).json({ message: "Could not complete the admin request." });
});

export default router;
