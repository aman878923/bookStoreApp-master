import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import apiClient from "../api/client";
import { useAuth } from "../context/AuthProvider";

const ORDER_STEPS = ["pending", "processing", "shipped", "delivered"];

const OrderDetails = () => {
  const { orderId } = useParams();
  const { socket } = useAuth();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        setLoading(true);
        const { data } = await apiClient.get(`/order/${orderId}`);
        if (!data.success) {
          setError(data.message || "Unable to load order details");
          return;
        }
        setOrder(data.order);
      } catch (err) {
        console.error("Error fetching order details:", err);
        setError(err.response?.data?.message || "Failed to fetch order details");
      } finally {
        setLoading(false);
      }
    };

    if (orderId) {
      fetchOrder();
    }
  }, [orderId]);

  useEffect(() => {
    if (!socket || !orderId) return undefined;

    const handleStatusUpdated = (payload) => {
      if (String(payload?.orderId) === String(orderId)) {
        setOrder((prev) =>
          payload.order || (prev ? { ...prev, status: payload.status } : prev)
        );
      }
    };

    socket.on("order:statusUpdated", handleStatusUpdated);
    return () => {
      socket.off("order:statusUpdated", handleStatusUpdated);
    };
  }, [socket, orderId]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center pt-20">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-pink-500"></div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen flex items-center justify-center pt-20 px-4">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-8 max-w-md w-full text-center space-y-4">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Order Unavailable
          </h2>
          <p className="text-gray-600 dark:text-gray-300">
            {error || "Order not found."}
          </p>
          <Link
            to="/dashboard"
            className="inline-block px-6 py-3 bg-pink-500 text-white rounded-xl font-medium hover:bg-pink-600 transition-colors"
          >
            Go to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-900 pt-24 pb-12 px-4">
      <div className="max-w-3xl mx-auto bg-white dark:bg-slate-800 rounded-2xl shadow-xl p-8 space-y-6 border border-gray-100 dark:border-gray-700">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b dark:border-gray-700 pb-4">
          <div>
            <p className="text-sm font-medium text-pink-500 uppercase tracking-wide">
              Order Confirmation
            </p>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
              Order #{order._id}
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Placed on {new Date(order.createdAt).toLocaleDateString()}
            </p>
          </div>
          <span className="px-4 py-1.5 rounded-full text-sm font-semibold capitalize bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-300">
            {order.status}
          </span>
        </div>

        {/* Status Progress Stepper */}
        {order.status !== "cancelled" && (
          <div className="py-2">
            <div className="grid grid-cols-4 gap-2">
              {ORDER_STEPS.map((step, idx) => {
                const currentIdx = ORDER_STEPS.indexOf(order.status);
                const reached = idx <= currentIdx;
                return (
                  <div key={step} className="flex flex-col items-center gap-2">
                    <div className="w-full flex items-center">
                      <div
                        className={`h-1.5 flex-1 rounded-full ${
                          reached
                            ? "bg-gradient-to-r from-pink-500 to-purple-600"
                            : "bg-slate-200 dark:bg-slate-700"
                        }`}
                      />
                    </div>
                    <span
                      className={`text-xs capitalize font-medium ${
                        reached
                          ? "text-pink-600 dark:text-pink-400"
                          : "text-slate-400 dark:text-slate-500"
                      }`}
                    >
                      {step}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
            Items
          </h2>
          <div className="divide-y dark:divide-gray-700">
            {order.books?.map((item, idx) => (
              <div
                key={item._id || idx}
                className="py-3 flex items-center justify-between gap-4"
              >
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {item.book?.name || "Book"}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Qty: {item.quantity} × ${Number(item.price).toFixed(2)}
                  </p>
                </div>
                <p className="font-semibold text-gray-900 dark:text-white">
                  ${(Number(item.price) * Number(item.quantity)).toFixed(2)}
                </p>
              </div>
            ))}
          </div>
          <div className="border-t dark:border-gray-700 pt-4 mt-2 flex justify-between items-center text-lg font-bold">
            <span>Total Paid</span>
            <span className="text-pink-600 dark:text-pink-400">
              ${Number(order.totalAmount).toFixed(2)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t dark:border-gray-700 pt-6">
          <div>
            <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
              Shipping Address
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
              {order.shippingAddress?.street}
              <br />
              {order.shippingAddress?.city}, {order.shippingAddress?.state}{" "}
              {order.shippingAddress?.zipCode}
              <br />
              {order.shippingAddress?.country}
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
              Payment Method
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-300 capitalize">
              {String(order.paymentMethod || "").replace("_", " ")}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-4 pt-4">
          <Link
            to="/dashboard"
            className="px-6 py-3 bg-gradient-to-r from-pink-500 to-purple-600 text-white rounded-xl font-semibold hover:opacity-90 transition-opacity"
          >
            View My Orders
          </Link>
          <Link
            to="/course"
            className="px-6 py-3 bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-white rounded-xl font-semibold hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
};

export default OrderDetails;
