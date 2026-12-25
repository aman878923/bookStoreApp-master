import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import cors from "cors";

import bookRoute from "./route/book.route.js";
import contactRoute from "./route/contact.route.js";
import userRoute from "./route/user.route.js";
import cartRoute from "./route/cart.route.js";
import seedPaidBooks from "./inti/modeData.js";
import seedCoupons from "./inti/seedCoupons.js";
import seedAdmin from "./inti/seedAdmin.js";
import morgan from "morgan";
import { setupSocket } from "./config/socket.js";
import chatRoutes from "./route/chat.route.js";

import http from "http";
import recommendationRoutes from "./route/recommendation.route.js";
import orderRoute from "./route/order.route.js";
import wishlistRoute from "./route/wishlist.route.js";
import adminRoute from "./route/admin.route.js";
import imageRoute from "./route/image.route.js";

const app = express();
dotenv.config();

const allowedOrigins = (process.env.FRONTEND_URL || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin:
      allowedOrigins.length > 0
        ? allowedOrigins
        : process.env.NODE_ENV === "production"
        ? false
        : true,
    credentials: true,
    exposedHeaders: ["X-Total-Count", "X-Page", "X-Total-Pages"],
  })
);
app.use(express.json({ limit: "1mb" }));

const PORT = process.env.PORT || 4000;
const URI = process.env.MongoDBURI;

if (!process.env.JWT_SECRET) {
  console.error("❌ JWT_SECRET environment variable is required");
  process.exit(1);
}

if (!URI) {
  console.error("❌ MongoDBURI environment variable is required");
  process.exit(1);
}

mongoose
  .connect(URI, {
    authSource: "admin",
    retryWrites: true,
    serverSelectionTimeoutMS: 5000,
  })
  .then(() => {
    console.log("✅ Connected to MongoDB successfully");
    seedPaidBooks();
    seedCoupons();
    seedAdmin();
  })
  .catch((error) => {
    console.log("❌ MongoDB connection error:", error);
    process.exit(1);
  });
app.use(
  morgan(function (tokens, req, res) {
    return [
      tokens.method(req, res),
      tokens.url(req, res),
      tokens.status(req, res),
      tokens.res(req, res, "content-length"),
      "-",
      tokens["response-time"](req, res),
      "ms",
    ].join(" ");
  })
);

app.use("/book", bookRoute);
app.use("/user", userRoute);
app.use("/contact", contactRoute);
app.use("/cart", cartRoute);
app.use("/order", orderRoute);
app.use("/wishlist", wishlistRoute);
app.use("/api/recommendations", recommendationRoutes);
app.use("/api/chat", chatRoutes);
app.use("/admin", adminRoute);
app.use("/api/images", imageRoute);

// Setup Socket.io
const server = http.createServer(app);
const io = setupSocket(server, allowedOrigins);

// Socket event handlers
io.on("connection", (socket) => {
  console.log("User connected:", socket.userId);

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.userId);
  });
});
server.listen(PORT, () => {
  console.log(`🚀 Server is running on port ${PORT}`);
});
