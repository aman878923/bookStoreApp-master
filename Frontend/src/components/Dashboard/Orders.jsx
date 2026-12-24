import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import apiClient from "../../api/client";
import { useAuth } from "../../context/AuthProvider";

const STATUS_BADGES = {
  pending: "bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  processing: "bg-stone-100 text-stone-700 dark:bg-stone-700 dark:text-stone-200",
  shipped: "bg-clay-50 text-clay-600 dark:bg-clay-500/20 dark:text-clay-400",
  delivered: "bg-sage-50 text-sage-600 dark:bg-sage-500/20 dark:text-sage-400",
  cancelled: "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-400",
};

const Orders = () => {
  const { socket, addToCart } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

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

  const handleCancel = async (orderId) => {
    if (!window.confirm("Cancel this pending order?")) return;
    try {
      setBusyId(orderId);
      const { data } = await apiClient.patch(`/order/${orderId}/cancel`);
      if (data?.success && data.order) {
        setOrders((prev) =>
          prev.map((o) => (o._id === orderId ? data.order : o))
        );
        toast.success("Order cancelled");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to cancel order");
    } finally {
      setBusyId(null);
    }
  };

  const handleReorder = async (order) => {
    try {
      setBusyId(order._id);
      for (const item of order.books || []) {
        if (item?.book?._id) {
          await addToCart(item.book._id, Number(item.quantity || 1));
        }
      }
      toast.success("Items added to bag");
      navigate("/cart");
    } catch {
      toast.error("Failed to reorder items");
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[0, 1].map((idx) => (
          <div key={idx} className="h-32 rounded-xl bg-parchment/80 dark:bg-umber-soft animate-pulse" />
        ))}
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="text-center py-12 px-4 rounded-2xl bg-parchment/50 dark:bg-espresso/40 border border-line dark:border-line-dark space-y-4">
        <h3 className="font-display text-2xl font-medium text-ink dark:text-[#F4EFE8]">
          No orders yet
        </h3>
        <p className="text-sm text-stone-600 dark:text-stone-400">
          When you place an order, you can track its status live right here.
        </p>
        <Link to="/course" className="btn-primary">
          Browse Catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="divide-y divide-line dark:divide-line-dark">
      {orders.map((order) => (
        <div key={order._id} className="py-6 first:pt-0 last:pb-0 space-y-4">
          <div className="flex flex-wrap justify-between items-start gap-4">
            <div>
              <h3 className="font-display text-xl font-medium text-ink dark:text-[#F4EFE8]">
                Order #{String(order._id).slice(-8).toUpperCase()}
              </h3>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                Placed on {new Date(order.createdAt).toLocaleDateString()}
              </p>
            </div>
            <div className="flex flex-col items-end gap-1.5">
              <span
                className={`px-3 py-0.5 rounded-full text-xs font-semibold capitalize ${
                  STATUS_BADGES[order.status] || "bg-parchment text-stone-700"
                }`}
              >
                {order.status}
              </span>
              <p className="font-semibold text-ink dark:text-[#F4EFE8] tabular-nums">
                ${Number(order.totalAmount || 0).toFixed(2)}
              </p>
            </div>
          </div>

          <div className="space-y-1.5 text-sm">
            {order.books.map((item, idx) => (
              <div key={item._id || idx} className="flex justify-between text-stone-700 dark:text-stone-300">
                <span className="truncate pr-4">{item.book?.name || "Book"}</span>
                <span className="shrink-0 text-stone-500 dark:text-stone-400 tabular-nums">
                  Qty {item.quantity}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-xs text-stone-500 dark:text-stone-400">
              {order.shippingAddress?.city}, {order.shippingAddress?.country}
            </p>
            <div className="flex flex-wrap items-center gap-4">
              {order.status === "pending" && (
                <button
                  type="button"
                  disabled={busyId === order._id}
                  onClick={() => handleCancel(order._id)}
                  className="text-xs font-medium text-red-600 dark:text-red-400 hover:underline disabled:opacity-50"
                >
                  Cancel
                </button>
              )}
              <button
                type="button"
                disabled={busyId === order._id}
                onClick={() => handleReorder(order)}
                className="text-xs font-medium text-stone-600 dark:text-stone-300 hover:text-clay-600 dark:hover:text-clay-400 disabled:opacity-50"
              >
                Reorder
              </button>
              <Link
                to={`/orders/${order._id}`}
                className="text-xs font-semibold text-clay-600 dark:text-clay-400 hover:underline"
              >
                View Details →
              </Link>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default Orders;
