import express from "express";
import { authenticateJWT } from "../middleware/auth.js";
import {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
  toggleWishlist,
} from "../controller/wishlist.controller.js";

const router = express.Router();

router.get("/", authenticateJWT, getWishlist);
router.post("/add", authenticateJWT, addToWishlist);
router.post("/remove", authenticateJWT, removeFromWishlist);
router.post("/toggle", authenticateJWT, toggleWishlist);

export default router;
