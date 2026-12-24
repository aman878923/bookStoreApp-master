import mongoose from "mongoose";
import Book from "../model/book.model.js";
import User from "../model/user.model.js";
import UserActivity from "../model/userActivity.model.js";
import { verifyToken } from "../utils/jwt.js";
import { parsePagination } from "../utils/pagination.js";
import { extractBearerToken } from "../utils/authHeader.js";
import { validateBookInput } from "../utils/validation.js";

export const getBook = async (req, res) => {
  try {
    const pagination = parsePagination(req.query);
    if (!pagination) {
      const books = await Book.find();
      return res.status(200).json(books);
    }

    const [books, total] = await Promise.all([
      Book.find().skip(pagination.skip).limit(pagination.limit),
      Book.countDocuments(),
    ]);
    res.set({
      "X-Total-Count": String(total),
      "X-Page": String(pagination.page),
      "X-Total-Pages": String(Math.ceil(total / pagination.limit)),
    });
    res.status(200).json(books);
  } catch (error) {
    console.log("Error: ", error);
    res.status(500).json(error);
  }
};
export const getBookById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid book id" });
    }

    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ message: "Book not found" });
    }

    const bearerToken = extractBearerToken(req.headers.authorization);
    if (bearerToken) {
      try {
        const decoded = verifyToken(bearerToken);
        if (decoded?.id) {
          await UserActivity.create({
            userId: decoded.id,
            bookId: book._id,
            activityType: "view",
          });
        }
      } catch {
        // Ignore invalid/expired optional token for public book detail requests
      }
    }

    res.status(200).json(book);
  } catch (error) {
    res.status(500).json({ message: "Error fetching book id" });
  }
};
export const getBookCount = async (req, res) => {
  try {
      const count = await Book.countDocuments();
      res.status(200).json({ count });
  } catch (error) {
      res.status(500).json({ message: 'Error retrieving book count' });
  }
}

export const searchBooks = async (req, res) => {
  try {
    const searchTerm = req.query.q;

    if (!searchTerm || typeof searchTerm !== "string" || !searchTerm.trim()) {
      return res.status(400).json({ message: "Search term is required" });
    }

    const escapedTerm = searchTerm.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const filter = {
      $or: [
        { name: { $regex: escapedTerm, $options: "i" } },
        { category: { $regex: escapedTerm, $options: "i" } },
      ],
    };

    const pagination = parsePagination(req.query);
    if (!pagination) {
      const books = await Book.find(filter);
      return res.status(200).json(books);
    }

    const [books, total] = await Promise.all([
      Book.find(filter).skip(pagination.skip).limit(pagination.limit),
      Book.countDocuments(filter),
    ]);
    res.set({
      "X-Total-Count": String(total),
      "X-Page": String(pagination.page),
      "X-Total-Pages": String(Math.ceil(total / pagination.limit)),
    });
    res.status(200).json(books);
  } catch (error) {
    console.error("Search error:", error);
    res
      .status(500)
      .json({ message: "Error performing search", error: error.message });
  }
};



// Update your addReview function to track review activity
export const addReview = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const { rating, review } = req.body;
    const parsedRating = Number(rating);

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid book id" });
    }
    if (!Number.isFinite(parsedRating) || parsedRating < 1 || parsedRating > 5) {
      return res.status(400).json({ success: false, message: "Rating must be between 1 and 5" });
    }
    if (typeof review !== "string" || !review.trim()) {
      return res.status(400).json({ success: false, message: "Review text is required" });
    }

    const book = await Book.findById(id);
    if (!book) {
      return res.status(404).json({ message: "Book not found" });
    }

    const user = await User.findById(userId).select("fullname");
    const username = user?.fullname || req.user.fullname || "Anonymous";

    const newReview = {
      userId,
      username,
      rating: parsedRating,
      review: review.trim(),
      createdAt: new Date(),
    };

    book.reviews.push(newReview);
    const updatedBook = await book.save();
    
    // Record review activity
    await UserActivity.create({
      userId,
      bookId: id,
      activityType: "review",
      rating: parsedRating
    });

    res.status(201).json({
      success: true,
      message: "Review added successfully",
      book: updatedBook,
    });
  } catch (error) {
    console.error("Add review error:", error);
    res.status(500).json({
      success: false,
      message: "Error adding review",
    });
  }
};
export const updateReview = async (req, res) => {
  try {
    const { id, reviewId } = req.params;
    const userId = req.user.id;
    const { rating, review } = req.body;
    const parsedRating = Number(rating);

    if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(reviewId)) {
      return res.status(400).json({ message: "Invalid book or review id" });
    }
    if (!Number.isFinite(parsedRating) || parsedRating < 1 || parsedRating > 5) {
      return res.status(400).json({ message: "Rating must be between 1 and 5" });
    }
    if (typeof review !== "string" || !review.trim()) {
      return res.status(400).json({ message: "Review text is required" });
    }

    const book = await Book.findById(id);
    if (!book) {
      return res.status(404).json({ message: "Book not found" });
    }

    const reviewToUpdate = book.reviews.id(reviewId);
    if (!reviewToUpdate) {
      return res.status(404).json({ message: "Review not found" });
    }

    if (reviewToUpdate.userId.toString() !== userId) {
      return res
        .status(403)
        .json({ message: "Unauthorized to update this review" });
    }

    reviewToUpdate.rating = parsedRating;
    reviewToUpdate.review = review.trim();

    await book.save();

    res.status(200).json({ message: "Review updated successfully", book });
  } catch (error) {
    console.error("Update review error:", error);
    res
      .status(500)
      .json({ message: "Error updating review", error: error.message });
  }
};

export const deleteReview = async (req, res) => {
  try {
    const { id, reviewId } = req.params;
    const userId = req.user.id;

    if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(reviewId)) {
      return res.status(400).json({ message: "Invalid book or review id" });
    }

    const book = await Book.findById(id);
    if (!book) {
      return res.status(404).json({ message: "Book not found" });
    }

    const reviewToDelete = book.reviews.id(reviewId);
    if (!reviewToDelete) {
      return res.status(404).json({ message: "Review not found" });
    }

    if (reviewToDelete.userId.toString() !== userId) {
      return res
        .status(403)
        .json({ message: "Unauthorized to delete this review" });
    }

    book.reviews.pull(reviewId);
    await book.save();

    res.status(200).json({ message: "Review deleted successfully", book });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error deleting review", error: error.message });
  }
};

export const createBook = async (req, res) => {
  try {
    const { valid, errors, data } = validateBookInput(req.body);
    if (!valid) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const book = await Book.create({
      ...data,
      reviews: [],
    });

    return res.status(201).json({
      success: true,
      message: "Book created successfully",
      book,
    });
  } catch (error) {
    console.error("Create book error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create book",
    });
  }
};

export const updateBook = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid book id",
      });
    }

    const { valid, errors, data } = validateBookInput(req.body, { partial: true });
    if (!valid) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    if (Object.keys(data).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No fields provided to update",
      });
    }

    const book = await Book.findByIdAndUpdate(id, data, {
      new: true,
      runValidators: true,
    });
    if (!book) {
      return res.status(404).json({
        success: false,
        message: "Book not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Book updated successfully",
      book,
    });
  } catch (error) {
    console.error("Update book error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update book",
    });
  }
};

export const deleteBook = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid book id",
      });
    }

    const book = await Book.findByIdAndDelete(id);
    if (!book) {
      return res.status(404).json({
        success: false,
        message: "Book not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Book deleted successfully",
      deletedId: id,
    });
  } catch (error) {
    console.error("Delete book error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete book",
    });
  }
};

