import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthProvider";
import toast from "react-hot-toast";
import apiClient from "../api/client";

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
    <div className="max-w-4xl mx-auto p-6 pt-24">
      <h2 className="text-2xl font-bold mb-6">Checkout</h2>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white p-6 rounded-lg shadow dark:bg-gray-800">
          <h3 className="text-xl font-semibold mb-4">Shipping Address</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Object.entries({
              street: "Street Address",
              city: "City",
              state: "State",
              zipCode: "ZIP Code",
              country: "Country",
            }).map(([field, placeholder]) => (
              <input
                key={field}
                type="text"
                placeholder={placeholder}
                className="input input-bordered w-full dark:bg-gray-700"
                value={shippingAddress[field]}
                onChange={(e) =>
                  setShippingAddress((prev) => ({
                    ...prev,
                    [field]: e.target.value,
                  }))
                }
                required
              />
            ))}
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow dark:bg-gray-800">
          <h3 className="text-xl font-semibold mb-4">Payment Method</h3>
          <select
            className="select select-bordered w-full dark:bg-gray-700"
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
          >
            <option value="credit_card">Credit Card</option>
            <option value="debit_card">Debit Card</option>
            <option value="paypal">PayPal</option>
          </select>
        </div>

        <div className="bg-white p-6 rounded-lg shadow dark:bg-gray-800">
          <h3 className="text-xl font-semibold mb-4">Order Summary</h3>
          <div className="space-y-2">
            {validCartItems.map((item) => (
              <div
                key={item.bookId._id}
                className="flex justify-between items-center py-2"
              >
                <div>
                  <h4 className="font-semibold">{item.bookId.name}</h4>
                  <p className="text-sm text-gray-500">
                    Quantity: {item.quantity}
                  </p>
                </div>
                <span>${(Number(item.bookId.price) * Number(item.quantity)).toFixed(2)}</span>
              </div>
            ))}
            <div className="border-t pt-4 mt-4">
              <div className="flex justify-between items-center font-bold">
                <span>Total Amount:</span>
                <span>${calculateTotal().toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>

        <button
          type="submit"
          className={`btn btn-primary w-full ${isSubmitting ? "loading" : ""}`}
          disabled={isSubmitting || !validCartItems.length}
        >
          {isSubmitting ? "Processing..." : "Place Order"}
        </button>
      </form>
    </div>
  );
};

export default Checkout;