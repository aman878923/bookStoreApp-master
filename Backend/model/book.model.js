import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  username: {
    type: String,
    required: true,
  },
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5,
  },
  review: {
    type: String,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const bookSchema = mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    author: {
      type: String,
      default: "Unknown Author",
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0.01,
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    image: {
      type: String,
      default: "",
    },
    title: {
      type: String,
      default: "",
    },
    description: {
      type: String,
      default: "",
    },
    isbn: {
      type: String,
      default: "",
      trim: true,
    },
    publisher: {
      type: String,
      default: "",
      trim: true,
    },
    pages: {
      type: Number,
      default: null,
      min: 1,
    },
    stock: {
      type: Number,
      required: true,
      default: 25,
      min: 0,
    },
    reviews: [reviewSchema],
  },
  { timestamps: true }
);

const Book = mongoose.model("Book", bookSchema);
export default Book;