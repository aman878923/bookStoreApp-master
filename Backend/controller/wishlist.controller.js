import mongoose from "mongoose";
import Wishlist from "../model/wishlist.model.js";
import Book from "../model/book.model.js";
import UserActivity from "../model/userActivity.model.js";

const populateWishlist = (wishlist) =>
  wishlist.populate({
    path: "items.bookId",
    select: "name author title category price image stock reviews",
  });

export const getWishlist = async (req, res) => {
  const userId = req.user.id;
  try {
    const wishlist = await Wishlist.findOne({ userId }).populate({
      path: "items.bookId",
      select: "name author title category price image stock reviews",
    });

    if (!wishlist) {
      return res.status(200).json({ success: true, userId, items: [] });
    }

    const validItems = wishlist.items.filter((item) => item.bookId !== null);
    if (validItems.length !== wishlist.items.length) {
      wishlist.items = validItems;
      await wishlist.save();
    }

    return res.status(200).json({
      success: true,
      userId,
      items: wishlist.items,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch wishlist",
    });
  }
};

export const addToWishlist = async (req, res) => {
  const userId = req.user.id;
  const { bookId } = req.body;

  if (!mongoose.isValidObjectId(bookId)) {
    return res.status(400).json({
      success: false,
      message: "Valid bookId is required",
    });
  }

  try {
    const book = await Book.findById(bookId).select("_id");
    if (!book) {
      return res.status(404).json({
        success: false,
        message: "Book not found",
      });
    }

    let wishlist = await Wishlist.findOne({ userId });
    if (!wishlist) {
      wishlist = new Wishlist({ userId, items: [] });
    }

    const exists = wishlist.items.some(
      (item) => item.bookId.toString() === String(bookId)
    );

    if (!exists) {
      wishlist.items.unshift({ bookId });
      await wishlist.save();
      await UserActivity.create({
        userId,
        bookId,
        activityType: "wishlist",
      });
    }

    await populateWishlist(wishlist);

    return res.status(200).json({
      success: true,
      added: !exists,
      items: wishlist.items.filter((item) => item.bookId !== null),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to add book to wishlist",
    });
  }
};

export const removeFromWishlist = async (req, res) => {
  const userId = req.user.id;
  const { bookId } = req.body;

  if (!mongoose.isValidObjectId(bookId)) {
    return res.status(400).json({
      success: false,
      message: "Valid bookId is required",
    });
  }

  try {
    const wishlist = await Wishlist.findOne({ userId });
    if (!wishlist) {
      return res.status(200).json({
        success: true,
        items: [],
      });
    }

    wishlist.items = wishlist.items.filter(
      (item) => item.bookId.toString() !== String(bookId)
    );
    await wishlist.save();
    await populateWishlist(wishlist);

    return res.status(200).json({
      success: true,
      items: wishlist.items.filter((item) => item.bookId !== null),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to remove book from wishlist",
    });
  }
};

export const toggleWishlist = async (req, res) => {
  const userId = req.user.id;
  const { bookId } = req.body;

  if (!mongoose.isValidObjectId(bookId)) {
    return res.status(400).json({
      success: false,
      message: "Valid bookId is required",
    });
  }

  try {
    const book = await Book.findById(bookId).select("_id");
    if (!book) {
      return res.status(404).json({
        success: false,
        message: "Book not found",
      });
    }

    let wishlist = await Wishlist.findOne({ userId });
    if (!wishlist) {
      wishlist = new Wishlist({ userId, items: [] });
    }

    const idx = wishlist.items.findIndex(
      (item) => item.bookId.toString() === String(bookId)
    );

    let saved;
    if (idx > -1) {
      wishlist.items.splice(idx, 1);
      saved = false;
    } else {
      wishlist.items.unshift({ bookId });
      saved = true;
      await UserActivity.create({
        userId,
        bookId,
        activityType: "wishlist",
      });
    }

    await wishlist.save();
    await populateWishlist(wishlist);

    return res.status(200).json({
      success: true,
      saved,
      items: wishlist.items.filter((item) => item.bookId !== null),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to update wishlist",
    });
  }
};
