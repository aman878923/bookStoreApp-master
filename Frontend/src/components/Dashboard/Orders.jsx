import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import apiClient from "../../api/client";
import { useAuth } from "../../context/AuthProvider";

const STATUS_BADGES = {
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
  processing: "bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300",
  shipped: "bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-300",
  delivered: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300",
  cancelled: "bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-300",
};

const Orders = () => {
  const { socket } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const { data } = await apiClient.get("/order/my-orders");
        if (data.success) {
          setOrders(data.orders || []);
        }
      } catch (error) {
        console.error("Error fetching orders:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, []);

  useEffect(() => {
    if (!socket) return undefined;

    const handleStatusUpdated = ({ orderId, status, order }) => {
      if (!orderId) return;
      setOrders((prev) =>
        prev.map((o) => (o._id === orderId ? order || { ...o, status } : o))
      );
    };

    socket.on("order:statusUpdated", handleStatusUpdated);
    return () => {
      socket.off("order:statusUpdated", handleStatusUpdated);
    };
  }, [socket]);

  return (
    <div className="space-y-6">
      {loading ? (
        <div className="space-y-4">
          {[0, 1].map((idx) => (
            <div
              key={idx}
              className="h-36 rounded-2xl bg-slate-100 dark:bg-slate-700/60 animate-pulse"
            />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="text-center py-12 px-4 rounded-2xl bg-slate-50 dark:bg-slate-700/40 border border-slate-200 dark:border-slate-700">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
            No orders yet
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
            When you place an order, you can track its status and view details here.
          </p>
          <Link
            to="/course"
            className="inline-block px-6 py-2.5 bg-gradient-to-r from-pink-500 to-purple-600 text-white rounded-full text-sm font-semibold hover:opacity-95"
          >
            Browse Books
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order._id}
              className="bg-slate-50 dark:bg-slate-700/50 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 hover:border-pink-400/60 transition-all"
            >
              <div className="flex flex-wrap justify-between items-start gap-4">
                <div>
                  <h3 className="font-semibold text-base sm:text-lg text-slate-900 dark:text-white">
                    Order #{order._id}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                    Placed on {new Date(order.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${
                      STATUS_BADGES[order.status] ||
                      "bg-slate-200 text-slate-700 dark:bg-slate-600 dark:text-slate-200"
                    }`}
                  >
                    {order.status}
                  </span>
                  <p className="font-bold text-slate-900 dark:text-white">
                    ${Number(order.totalAmount || 0).toFixed(2)}
                  </p>
                </div>
              </div>

              <div className="mt-4 border-t border-slate-200 dark:border-slate-600 pt-4 space-y-1.5">
                {order.books.map((item, idx) => (
                  <div
                    key={item._id || idx}
                    className="flex justify-between text-sm text-slate-700 dark:text-slate-200"
                  >
                    <span className="truncate pr-4">{item.book?.name || "Book"}</span>
                    <span className="shrink-0 text-slate-500 dark:text-slate-400">
                      Qty: {item.quantity}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-4 border-t border-slate-200 dark:border-slate-600 pt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {order.shippingAddress?.city}, {order.shippingAddress?.country}
                </p>
                <Link
                  to={`/orders/${order._id}`}
                  className="text-sm font-semibold text-pink-600 dark:text-pink-400 hover:underline"
                >
                  View Order Details →
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Orders;
