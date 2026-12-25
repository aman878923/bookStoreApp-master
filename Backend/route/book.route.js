import express from "express";
import {
  getBook,
  getBookById,
  getBookCategories,
  getBookCount,
  getRelatedBooks,
  searchBooks,
  createBook,
  updateBook,
  deleteBook,
  addReview,
  updateReview,
  deleteReview,
} from "../controller/book.controller.js";
import { authenticateJWT, requireAdmin } from "../middleware/auth.js";
import { discoverBooks } from "../controller/discovery.controller.js";
import { limitDiscovery } from "../middleware/discoveryLimit.js";

const router = express.Router();

// Public routes first
router.get("/", getBook);
router.get("/search", searchBooks);
router.get("/categories", getBookCategories);
router.get("/count", getBookCount);
router.post("/discover", authenticateJWT, limitDiscovery, discoverBooks);
router.get("/:id/related", getRelatedBooks);
router.get("/:id", getBookById);

// Admin book CRUD routes
router.post("/", authenticateJWT, requireAdmin, createBook);
router.put("/:id", authenticateJWT, requireAdmin, updateBook);
router.delete("/:id", authenticateJWT, requireAdmin, deleteBook);

// Protected review routes
router.post("/:id/reviews", authenticateJWT, addReview);
router.put("/:id/reviews/:reviewId", authenticateJWT, updateReview);
router.delete("/:id/reviews/:reviewId", authenticateJWT, deleteReview);

export default router;
