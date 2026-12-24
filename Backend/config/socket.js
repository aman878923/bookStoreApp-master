import { Server } from "socket.io";
import { verifyToken } from "../utils/jwt.js";
import User from "../model/user.model.js";

let ioInstance = null;

export const setupSocket = (server, allowedOrigins = []) => {
  const io = new Server(server, {
    cors: {
      origin:
        allowedOrigins.length > 0
          ? allowedOrigins
          : process.env.NODE_ENV === "production"
          ? false
          : true,
      methods: ["GET", "POST", "PATCH"],
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error("Authentication required"));
    }

    try {
      const decoded = verifyToken(token);
      if (!decoded?.id) {
        return next(new Error("Invalid token"));
      }
      const user = await User.findById(decoded.id).select("role");
      if (!user) {
        return next(new Error("Invalid token"));
      }
      socket.userId = String(user._id);
      socket.userRole = user.role || "user";
      next();
    } catch (err) {
      next(new Error("Invalid token"));
    }
  });

  io.on("connection", (socket) => {
    socket.join(`user:${socket.userId}`);
    if (socket.userRole === "admin") {
      socket.join("admins");
    }
  });

  ioInstance = io;
  return io;
};

export const getIO = () => ioInstance;

export const emitOrderCreated = (order) => {
  if (!ioInstance || !order) return;
  ioInstance.to("admins").emit("order:created", { order });
};

export const emitOrderStatusUpdated = (order) => {
  if (!ioInstance || !order) return;
  const userId =
    typeof order.user === "object" && order.user?._id
      ? order.user._id.toString()
      : String(order.user);
  const payload = {
    orderId: String(order._id),
    status: order.status,
    order,
  };
  ioInstance.to(`user:${userId}`).emit("order:statusUpdated", payload);
  ioInstance.to("admins").emit("order:statusUpdated", payload);
};

