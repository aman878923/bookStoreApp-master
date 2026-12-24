import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { FaPrint, FaRedo, FaTimesCircle } from "react-icons/fa";
import apiClient from "../api/client";
import { useAuth } from "../context/AuthProvider";

const ORDER_STEPS = ["pending", "processing", "shipped", "delivered"];

const OrderDetails = () => {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const { socket, addToCart } = useAuth();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [reordering, setReordering] = useState(false);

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

  const handleCancelOrder = async () => {
    if (!order || order.status !== "pending") return;
    if (!window.confirm("Cancel this pending order and restore inventory?")) return;
    try {
      setCancelling(true);
      const { data } = await apiClient.patch(`/order/${order._id}/cancel`);
      if (data?.success && data.order) {
        setOrder(data.order);
        toast.success("Order cancelled");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to cancel order");
    } finally {
      setCancelling(false);
    }
  };

  const handleReorder = async () => {
    if (!order?.books?.length) return;
    try {
      setReordering(true);
      let addedCount = 0;
      for (const item of order.books) {
        const bookId = item?.book?._id;
        if (!bookId) continue;
        await addToCart(bookId, Number(item.quantity || 1));
        addedCount += 1;
      }
      if (addedCount > 0) {
        toast.success("Items added back to your bag");
        navigate("/cart");
      } else {
        toast.error("None of these books are currently available");
      }
    } catch {
      toast.error("Could not reorder all items");
    } finally {
      setReordering(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-paper dark:bg-espresso pt-20">
        <div className="animate-spin rounded-full h-10 w-10 border-2 border-line border-t-clay-500" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-paper dark:bg-espresso pt-20 px-4">
        <div className="surface-card p-10 max-w-md w-full text-center space-y-4">
          <h2 className="font-display text-2xl font-medium text-ink dark:text-[#F4EFE8]">
            Order unavailable
          </h2>
          <p className="text-sm text-stone-600 dark:text-stone-400">
            {error || "Order not found."}
          </p>
          <Link to="/dashboard" className="btn-primary">
            Go to Account
          </Link>
        </div>
      </div>
    );
  }

  const subtotal =
    Number(order.subtotal) ||
    (order.books || []).reduce(
      (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0),
      0
    );
  const discount = Number(order.discountAmount || 0);
  const shipping = Number(order.shippingCost || 0);
  const tax = Number(order.taxAmount || 0);

  return (
    <div className="min-h-screen bg-paper dark:bg-espresso pt-28 pb-20 px-4 print:pt-4 print:bg-white">
      <div className="max-w-3xl mx-auto surface-card p-7 sm:p-10 space-y-8 print:shadow-none print:border-0">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line dark:border-line-dark pb-6">
          <div>
            <p className="eyebrow mb-2">bookWonder · Order Receipt</p>
            <h1 className="font-display text-2xl sm:text-3xl font-medium text-ink dark:text-[#F4EFE8]">
              Order #{String(order._id).slice(-8).toUpperCase()}
            </h1>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-1.5">
              Placed on {new Date(order.createdAt).toLocaleDateString()}
              {order.paymentReference ? ` · Ref ${order.paymentReference}` : ""}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <span
              className={`px-3.5 py-1 rounded-full text-xs font-semibold capitalize ${
                order.status === "delivered"
                  ? "bg-sage-50 text-sage-600 dark:bg-sage-500/20 dark:text-sage-400"
                  : order.status === "cancelled"
                  ? "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-400"
                  : "bg-clay-50 text-clay-600 dark:bg-clay-500/20 dark:text-clay-400"
              }`}
            >
              {order.status}
            </span>
            <span className="text-[11px] text-stone-500 dark:text-stone-400 capitalize">
              Payment: {order.paymentStatus || "paid"}
            </span>
          </div>
        </div>

        {/* Status Progress Stepper */}
        {order.status !== "cancelled" && (
          <div className="grid grid-cols-4 gap-3 print:hidden">
            {ORDER_STEPS.map((step, idx) => {
              const currentIdx = ORDER_STEPS.indexOf(order.status);
              const reached = idx <= currentIdx;
              return (
                <div key={step} className="space-y-2">
                  <div
                    className={`h-1.5 rounded-full transition-colors ${
                      reached
                        ? "bg-clay-500 dark:bg-clay-400"
                        : "bg-parchment dark:bg-umber-soft"
                    }`}
                  />
                  <span
                    className={`block text-xs capitalize ${
                      reached
                        ? "font-semibold text-ink dark:text-[#F4EFE8]"
                        : "text-stone-400 dark:text-stone-500"
                    }`}
                  >
                    {step}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Line Items */}
        <div>
          <h2 className="font-display text-xl font-medium text-ink dark:text-[#F4EFE8] mb-3">
            Items
          </h2>
          <div className="divide-y divide-line dark:divide-line-dark">
            {order.books?.map((item, idx) => (
              <div
                key={item._id || idx}
                className="py-3.5 flex items-center justify-between gap-4 text-sm"
              >
                <div>
                  <p className="font-medium text-ink dark:text-[#F4EFE8]">
                    {item.book?.name || "Book"}
                  </p>
                  <p className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                    {item.book?.author ? `${item.book.author} · ` : ""}
                    {item.book?.isbn ? `ISBN ${item.book.isbn} · ` : ""}
                    Qty {item.quantity} × ${Number(item.price).toFixed(2)}
                  </p>
                </div>
                <p className="font-semibold text-ink dark:text-[#F4EFE8] tabular-nums shrink-0">
                  ${(Number(item.price) * Number(item.quantity)).toFixed(2)}
                </p>
              </div>
            ))}
          </div>

          <div className="border-t border-line dark:border-line-dark pt-4 mt-2 space-y-2 text-sm">
            <div className="flex justify-between text-stone-600 dark:text-stone-400">
              <span>Subtotal</span>
              <span className="tabular-nums">${subtotal.toFixed(2)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-sage-600 dark:text-sage-400 font-medium">
                <span>Discount {order.couponCode ? `(${order.couponCode})` : ""}</span>
                <span className="tabular-nums">−${discount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-stone-600 dark:text-stone-400">
              <span>Shipping</span>
              <span className="tabular-nums">
                {shipping === 0 ? "Free" : `$${shipping.toFixed(2)}`}
              </span>
            </div>
            {tax > 0 && (
              <div className="flex justify-between text-stone-600 dark:text-stone-400">
                <span>Tax</span>
                <span className="tabular-nums">${tax.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between items-center text-lg font-semibold text-ink dark:text-[#F4EFE8] pt-3 border-t border-line dark:border-line-dark">
              <span>{order.paymentStatus === "refunded" ? "Total (Refunded)" : "Total Paid"}</span>
              <span className="tabular-nums">${Number(order.totalAmount).toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Shipping & Payment */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-line dark:border-line-dark pt-6 text-sm">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-2">
              Shipping Address
            </h3>
            <p className="text-stone-700 dark:text-stone-300 leading-relaxed">
              {order.shippingAddress?.street}
              <br />
              {order.shippingAddress?.city}, {order.shippingAddress?.state}{" "}
              {order.shippingAddress?.zipCode}
              <br />
              {order.shippingAddress?.country}
            </p>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-2">
              Payment Method
            </h3>
            <p className="text-stone-700 dark:text-stone-300 capitalize">
              {String(order.paymentMethod || "").replace("_", " ")}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap gap-3 pt-2 print:hidden">
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-secondary !py-2.5 !px-5"
          >
            <FaPrint className="w-3.5 h-3.5" />
            <span>Print Invoice</span>
          </button>

          <button
            type="button"
            disabled={reordering}
            onClick={handleReorder}
            className="btn-primary !py-2.5 !px-5"
          >
            <FaRedo className="w-3 h-3" />
            <span>{reordering ? "Adding..." : "Reorder Items"}</span>
          </button>

          {order.status === "pending" && (
            <button
              type="button"
              disabled={cancelling}
              onClick={handleCancelOrder}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium border border-red-300 dark:border-red-500/40 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/15 transition-colors disabled:opacity-50"
            >
              <FaTimesCircle className="w-3.5 h-3.5" />
              <span>{cancelling ? "Cancelling..." : "Cancel Order"}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default OrderDetails;
