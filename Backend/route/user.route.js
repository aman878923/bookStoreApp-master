import express from "express";
import {
  signup,
  login,
  getUserCount,
  getRecentUsers,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
} from "../controller/user.controller.js";
import { authenticateJWT, requireAdmin } from "../middleware/auth.js";

const router = express.Router();

router.post("/signup", express.json(), signup);
router.post("/login", login);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.put("/profile", authenticateJWT, updateProfile);
router.put("/change-password", authenticateJWT, changePassword);
router.get("/count", authenticateJWT, requireAdmin, getUserCount);
router.get("/recent", authenticateJWT, requireAdmin, getRecentUsers);

export default router;