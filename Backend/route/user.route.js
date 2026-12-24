import express from "express";
import {
  signup,
  login,
  getCurrentUser,
  getUserCount,
  getRecentUsers,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
  addAddress,
  updateAddress,
  deleteAddress,
  updateNotificationPreferences,
} from "../controller/user.controller.js";
import { authenticateJWT, requireAdmin } from "../middleware/auth.js";

const router = express.Router();

router.post("/signup", express.json(), signup);
router.post("/login", login);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.get("/me", authenticateJWT, getCurrentUser);
router.put("/profile", authenticateJWT, updateProfile);
router.put("/change-password", authenticateJWT, changePassword);
router.put("/notifications", authenticateJWT, updateNotificationPreferences);
router.post("/addresses", authenticateJWT, addAddress);
router.put("/addresses/:addressId", authenticateJWT, updateAddress);
router.delete("/addresses/:addressId", authenticateJWT, deleteAddress);
router.get("/count", authenticateJWT, requireAdmin, getUserCount);
router.get("/recent", authenticateJWT, requireAdmin, getRecentUsers);

export default router;