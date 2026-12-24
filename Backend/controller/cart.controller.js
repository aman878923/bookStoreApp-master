import mongoose from "mongoose";
import Cart from "../model/cart.model.js";
import Book from "../model/book.model.js";
import UserActivity from "../model/userActivity.model.js";

// Add item to cart
export const addToCart = async (req, res) => {
  const userId = req.user.id;
  const { bookId, quantity = 1 } = req.body;
  const parsedQuantity = Number(quantity);

  if (!mongoose.isValidObjectId(bookId) || !Number.isInteger(parsedQuantity) || parsedQuantity < 1) {
    return res.status(400).json({ message: "Valid bookId and positive integer quantity are required" });
  }

  try {
    let cart = await Cart.findOne({ userId });

    if (!cart) {
      // Create new cart if it doesn't exist
      cart = new Cart({ userId, items: [] });
    }

    // Check if item already exists in cart
    const itemIndex = cart.items.findIndex(item => item.bookId.toString() === bookId);

    if (itemIndex > -1) {
      // Update quantity if item exists
      cart.items[itemIndex].quantity += parsedQuantity;
    } else {
      // Add new item to cart
      const book = await Book.findById(bookId);
      if (!book) {
        return res.status(404).json({ message: "Book not found" });
      }
      cart.items.push({ bookId, quantity: parsedQuantity });
    }

    // Record cart activity
    await UserActivity.create({
      userId,
      bookId,
      activityType: "cart"
    });

    await cart.save();
    res.status(200).json(cart);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get user's cart
export const getCart = async (req, res) => {
  const userId = req.user.id;
  if (req.params.userId && req.params.userId !== userId) {
    return res.status(403).json({ message: "Not authorized to access this cart" });
  }

  try {
    const cart = await Cart.findOne({ userId }).populate({
      path: 'items.bookId',
      select: 'name author isbn title category price image stock'
    });

    if (!cart) {
      return res.status(200).json({ userId, items: [] });
    }

    const validItems = cart.items.filter((item) => item.bookId !== null);
    if (validItems.length !== cart.items.length) {
      cart.items = validItems;
      await cart.save();
    }

    res.status(200).json(cart);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update cart item quantity
export const updateCartQuantity = async (req, res) => {
  const userId = req.user.id;
  const { bookId, quantity } = req.body;
  const parsedQuantity = Number(quantity);

  if (!mongoose.isValidObjectId(bookId) || !Number.isInteger(parsedQuantity) || parsedQuantity < 0) {
    return res.status(400).json({ message: "Valid bookId and non-negative integer quantity are required" });
  }

  try {
    const cart = await Cart.findOne({ userId });
    if (!cart) {
      return res.status(404).json({ message: "Cart not found" });
    }

    const itemIndex = cart.items.findIndex((item) => item.bookId.toString() === bookId);
    if (itemIndex === -1) {
      return res.status(404).json({ message: "Item not found in cart" });
    }

    if (parsedQuantity === 0) {
      cart.items.splice(itemIndex, 1);
    } else {
      cart.items[itemIndex].quantity = parsedQuantity;
    }

    await cart.save();
    res.status(200).json(cart);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Remove item from cart
export const removeFromCart = async (req, res) => {
  const userId = req.user.id;
  const { bookId } = req.body;

  if (!mongoose.isValidObjectId(bookId)) {
    return res.status(400).json({ message: "Valid bookId is required" });
  }

  try {
    const cart = await Cart.findOne({ userId });

    if (!cart) {
      return res.status(404).json({ message: "Cart not found" });
    }

    // Find the item index
    const itemIndex = cart.items.findIndex(item => item.bookId.toString() === bookId);

    if (itemIndex > -1) {
      // Remove the item from the cart
      cart.items.splice(itemIndex, 1);
      await cart.save();
      return res.status(200).json(cart);
    } else {
      return res.status(404).json({ message: "Item not found in cart" });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Clear cart
export const clearCart = async (req, res) => {
  const userId = req.user.id;

  try {
    const cart = await Cart.findOne({ userId });

    if (!cart) {
      return res.status(404).json({ message: "Cart not found" });
    }

    // Clear all items
    cart.items = [];
    await cart.save();
    
    res.status(200).json({ message: "Cart cleared successfully", cart });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
