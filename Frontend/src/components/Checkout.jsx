import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthProvider";
import toast from "react-hot-toast";
import apiClient from "../api/client";

const PAYMENT_OPTIONS = [
  { value: "credit_card", label: "Credit Card", desc: "Visa, Mastercard, Amex" },
  { value: "debit_card", label: "Debit Card", desc: "Direct bank card payment" },
  { value: "paypal", label: "PayPal", desc: "Fast checkout with PayPal" },
];

const ADDRESS_FIELDS = [
  { key: "street", label: "Street Address", placeholder: "123 Literary Lane", span: "md:col-span-2" },
  { key: "city", label: "City", placeholder: "San Francisco", span: "" },
  { key: "state", label: "State / Province", placeholder: "CA", span: "" },
  { key: "zipCode", label: "ZIP / Postal Code", placeholder: "94107", span: "" },
  { key: "country", label: "Country", placeholder: "United States", span: "" },
];

const Checkout = () => {
  const navigate = useNavigate();
  const { authUser, cartItems, clearCart } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderCompleted, setOrderCompleted] = useState(false);
  const [shippingAddress, setShippingAddress] = useState({
    street: "",
    city: "",
    state: "",
    zipCode: "",
    country: "",
  });
  const [paymentMethod, setPaymentMethod] = useState("credit_card");

  const validCartItems = (cartItems || []).filter((item) => item?.bookId);

  useEffect(() => {
    if (!orderCompleted && (!authUser || !validCartItems.length)) {
      navigate("/cart");
    }
  }, [authUser, validCartItems.length, orderCompleted, navigate]);

  const calculateTotal = () => {
    return (
      validCartItems.reduce(
        (total, item) => total + Number(item.bookId?.price || 0) * Number(item.quantity || 0),
        0
      ) || 0
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting || !validCartItems.length) return;

    setIsSubmitting(true);
    try {
      const orderItems = validCartItems.map((item) => ({
        book: item.bookId._id,
        quantity: item.quantity,
      }));

      const { data } = await apiClient.post("/order/create", {
        books: orderItems,
        shippingAddress,
        paymentMethod,
      });

      if (!data?.success) {
        toast.error(data?.message || "Failed to create order");
        return;
      }

      setOrderCompleted(true);
      await clearCart();
      toast.success("Order placed successfully!");
      navigate(`/order-success/${data.order._id}`);
    } catch (error) {
      setOrderCompleted(false);
      toast.error(error.response?.data?.message || "Error creating order");
      console.error("Order creation failed:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 pt-28 pb-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        <Link
          to="/cart"
          className="text-sm font-medium text-pink-600 dark:text-pink-400 hover:underline inline-block mb-2"
        >
          ← Back to Cart
        </Link>
        <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white mb-8">
          Checkout
        </h1>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            {/* Shipping */}
            <div className="bg-white dark:bg-slate-800 p-6 sm:p-8 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700">
              <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-5">
                Shipping Address
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {ADDRESS_FIELDS.map(({ key, label, placeholder, span }) => (
                  <div key={key} className={span}>
                    <label
                      htmlFor={`addr-${key}`}
                      className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      {label}
                    </label>
                    <input
                      id={`addr-${key}`}
                      type="text"
                      placeholder={placeholder}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-pink-500/40"
                      value={shippingAddress[key]}
                      onChange={(e) =>
                        setShippingAddress((prev) => ({
                          ...prev,
                          [key]: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Payment */}
            <div className="bg-white dark:bg-slate-800 p-6 sm:p-8 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700">
              <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-5">
                Payment Method
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {PAYMENT_OPTIONS.map((opt) => {
                  const selected = paymentMethod === opt.value;
                  return (
                    <label
                      key={opt.value}
                      className={`cursor-pointer p-4 rounded-xl border-2 transition-all ${
                        selected
                          ? "border-pink-500 bg-pink-50/70 dark:bg-pink-500/10"
                          : "border-slate-200 dark:border-slate-700 hover:border-pink-300"
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={opt.value}
                        checked={selected}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        className="sr-only"
                      />
                      <span className="block font-semibold text-sm text-slate-900 dark:text-white">
                        {opt.label}
                      </span>
                      <span className="block text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {opt.desc}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Summary */}
          <div className="lg:col-span-1">
            <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 sticky top-28 space-y-5">
              <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
                Order Summary
              </h2>
              <div className="divide-y divide-slate-100 dark:divide-slate-700 max-h-72 overflow-y-auto pr-1">
                {validCartItems.map((item) => (
                  <div
                    key={item.bookId._id}
                    className="flex justify-between items-start gap-3 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <h4 className="font-semibold text-slate-900 dark:text-white truncate">
                        {item.bookId.name}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Qty: {item.quantity}
                      </p>
                    </div>
                    <span className="font-medium text-slate-800 dark:text-slate-200 shrink-0">
                      ${(Number(item.bookId.price) * Number(item.quantity)).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="border-t border-slate-200 dark:border-slate-700 pt-4 space-y-2 text-sm">
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Shipping</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-medium">Free</span>
                </div>
                <div className="flex justify-between items-center text-lg font-bold text-slate-900 dark:text-white pt-2">
                  <span>Total</span>
                  <span className="text-pink-600 dark:text-pink-400">
                    ${calculateTotal().toFixed(2)}
                  </span>
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-3.5 rounded-full bg-gradient-to-r from-pink-500 to-purple-600 text-white font-semibold shadow-lg hover:opacity-95 transition-opacity disabled:opacity-50"
                disabled={isSubmitting || !validCartItems.length}
              >
                {isSubmitting ? "Processing Order..." : "Place Order"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Checkout;