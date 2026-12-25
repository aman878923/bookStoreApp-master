import express from "express";
import { 
  addToCart, 
  getCart, 
  updateCartQuantity,
  removeFromCart, 
  clearCart 
} from "../controller/cart.controller.js";
import { authenticateJWT } from "../middleware/auth.js";
import { suggestCartBook } from "../controller/discovery.controller.js";

const router = express.Router();

// Add item to cart
router.post("/add", authenticateJWT, addToCart);

// Update item quantity
router.put("/update", authenticateJWT, updateCartQuantity);

// Get user's cart
router.get("/suggestion", authenticateJWT, suggestCartBook);
router.get("/:userId", authenticateJWT, getCart);

// Remove item from cart
router.post("/remove", authenticateJWT, removeFromCart);

// Clear cart
router.post("/clear", authenticateJWT, clearCart);

export default router;
