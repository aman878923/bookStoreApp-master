import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { FaTag, FaTimes } from "react-icons/fa";
import { useAuth } from "../context/AuthProvider";
import apiClient from "../api/client";
import { computeOrderTotals } from "../utils/pricing";

const PAYMENT_OPTIONS = [
  { value: "credit_card", label: "Credit Card", desc: "Visa, Mastercard, Amex" },
  { value: "debit_card", label: "Debit Card", desc: "Direct bank card" },
  { value: "paypal", label: "PayPal", desc: "Express wallet checkout" },
];

const ADDRESS_FIELDS = [
  { key: "label", label: "Address Label", placeholder: "Home, Office...", span: "md:col-span-2", required: false },
  { key: "street", label: "Street Address", placeholder: "123 Literary Lane", span: "md:col-span-2", required: true },
  { key: "city", label: "City", placeholder: "San Francisco", span: "", required: true },
  { key: "state", label: "State / Province", placeholder: "CA", span: "", required: true },
  { key: "zipCode", label: "ZIP / Postal Code", placeholder: "94107", span: "", required: true },
  { key: "country", label: "Country", placeholder: "United States", span: "", required: true },
];

const EMPTY_ADDRESS = {
  label: "Home",
  street: "",
  city: "",
  state: "",
  zipCode: "",
  country: "",
};

const Checkout = () => {
  const navigate = useNavigate();
  const { authUser, cartItems, clearCart, refreshUser, addToCart } = useAuth();
  const savedAddresses = authUser?.addresses || [];

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderCompleted, setOrderCompleted] = useState(false);
  const [selectedAddressId, setSelectedAddressId] = useState(() => {
    const def = savedAddresses.find((a) => a.isDefault) || savedAddresses[0];
    return def?._id || "new";
  });
  const [saveAddress, setSaveAddress] = useState(false);
  const [shippingAddress, setShippingAddress] = useState(() => {
    const def = savedAddresses.find((a) => a.isDefault) || savedAddresses[0];
    if (def) {
      return {
        label: def.label || "Home",
        street: def.street || "",
        city: def.city || "",
        state: def.state || "",
        zipCode: def.zipCode || "",
        country: def.country || "",
      };
    }
    return EMPTY_ADDRESS;
  });

  const [paymentMethod, setPaymentMethod] = useState("credit_card");
  const [cardLastFour, setCardLastFour] = useState("");
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [suggestion, setSuggestion] = useState(null);
  const [addingSuggestion, setAddingSuggestion] = useState(false);
  const [suggestionAdded, setSuggestionAdded] = useState(false);

  const validCartItems = (cartItems || []).filter((item) => item?.bookId);

  useEffect(() => {
    if (!orderCompleted && (!authUser || !validCartItems.length)) {
      navigate("/cart");
    }
  }, [authUser, validCartItems.length, orderCompleted, navigate]);

  const subtotal =
    validCartItems.reduce(
      (total, item) => total + Number(item.bookId?.price || 0) * Number(item.quantity || 0),
      0
    ) || 0;

  const cartKey = validCartItems.map((item) => item.bookId._id).sort().join(",");
  const userId = authUser?._id;
  useEffect(() => {
    if (!userId || !cartKey || suggestionAdded || orderCompleted) return;
    const controller = new AbortController();
    apiClient.get("/cart/suggestion", { signal: controller.signal, timeout: 5000 })
      .then(({ data }) => setSuggestion({ cartKey, book: data.book }))
      .catch(() => {});
    return () => controller.abort();
  }, [userId, cartKey, suggestionAdded, orderCompleted]);

  const couponCode = appliedCoupon?.code;
  const couponNeedsCheck = Boolean(couponCode && appliedCoupon.subtotal !== subtotal);
  useEffect(() => {
    if (!couponNeedsCheck) return;
    const controller = new AbortController();
    apiClient.post("/order/validate-coupon", { code: couponCode, subtotal }, { signal: controller.signal, timeout: 8000 })
      .then(({ data }) => {
        if (!controller.signal.aborted) setAppliedCoupon({ ...data.coupon, subtotal });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setAppliedCoupon(null);
        setCouponInput(couponCode);
        toast.error(error.response?.data?.message || "Could not recheck your coupon. Please apply it again.");
      });
    return () => controller.abort();
  }, [couponCode, couponNeedsCheck, subtotal]);

  const totals = computeOrderTotals(subtotal, couponNeedsCheck ? 0 : appliedCoupon?.discountAmount || 0);
  const suggestedBook = !suggestionAdded && suggestion?.cartKey === cartKey ? suggestion.book : null;

  const handleAddSuggestion = async () => {
    if (!suggestedBook || addingSuggestion || isSubmitting) return;
    setAddingSuggestion(true);
    try {
      await addToCart(suggestedBook._id);
      setSuggestionAdded(true);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not add this book.");
    } finally {
      setAddingSuggestion(false);
    }
  };

  const handleSelectSavedAddress = (addr) => {
    setSelectedAddressId(addr._id);
    setShippingAddress({
      label: addr.label || "Home",
      street: addr.street || "",
      city: addr.city || "",
      state: addr.state || "",
      zipCode: addr.zipCode || "",
      country: addr.country || "",
    });
    setSaveAddress(false);
  };

  const handleUseNewAddress = () => {
    setSelectedAddressId("new");
    setShippingAddress(EMPTY_ADDRESS);
  };

  const handleApplyCoupon = async () => {
    const trimmed = couponInput.trim().toUpperCase();
    if (!trimmed) return;
    try {
      setApplyingCoupon(true);
      const { data } = await apiClient.post("/order/validate-coupon", {
        code: trimmed,
        subtotal,
      });
      if (data?.success && data.coupon) {
        setAppliedCoupon({ ...data.coupon, subtotal });
        setCouponInput("");
        toast.success(`Coupon ${data.coupon.code} applied`);
      }
    } catch (error) {
      setAppliedCoupon(null);
      toast.error(error.response?.data?.message || "Invalid coupon code");
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting || addingSuggestion || applyingCoupon || couponNeedsCheck || !validCartItems.length) return;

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
        couponCode: appliedCoupon?.code || undefined,
        saveAddress: selectedAddressId === "new" && saveAddress,
      });

      if (!data?.success) {
        toast.error(data?.message || "Failed to create order");
        return;
      }

      setOrderCompleted(true);
      await clearCart();
      if (selectedAddressId === "new" && saveAddress && refreshUser) {
        refreshUser();
      }
      toast.success("Order placed successfully");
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
    <div className="min-h-screen bg-paper dark:bg-espresso pt-28 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        <div className="mb-8 pb-6 border-b border-line dark:border-line-dark">
          <Link
            to="/cart"
            className="text-sm font-medium text-clay-600 dark:text-clay-400 hover:underline inline-block mb-2"
          >
            ← Back to Bag
          </Link>
          <h1 className="font-display text-3xl sm:text-4xl font-medium text-ink dark:text-[#F4EFE8]">
            Checkout
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-6">
            {/* Shipping Address */}
            <div className="surface-card p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-medium text-ink dark:text-[#F4EFE8]">
                  Shipping address
                </h2>
                {savedAddresses.length > 0 && selectedAddressId !== "new" && (
                  <button
                    type="button"
                    onClick={handleUseNewAddress}
                    className="text-xs font-semibold text-clay-600 dark:text-clay-400 hover:underline"
                  >
                    + Use new address
                  </button>
                )}
              </div>

              {/* Saved address picker */}
              {savedAddresses.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {savedAddresses.map((addr) => {
                    const active = selectedAddressId === addr._id;
                    return (
                      <button
                        key={addr._id}
                        type="button"
                        onClick={() => handleSelectSavedAddress(addr)}
                        className={`text-left p-4 rounded-xl border transition-all ${
                          active
                            ? "border-ink bg-parchment/80 dark:border-[#F4EFE8] dark:bg-umber-soft"
                            : "border-line dark:border-[#38322C] hover:border-stone-400"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-xs font-semibold uppercase tracking-wider text-ink dark:text-[#F4EFE8]">
                            {addr.label || "Saved"}
                          </span>
                          {addr.isDefault && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-sage-50 text-sage-600 dark:bg-sage-500/20 dark:text-sage-400">
                              Default
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                          {addr.street}, {addr.city}, {addr.state} {addr.zipCode}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Address Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {ADDRESS_FIELDS.map(({ key, label, placeholder, span, required }) => (
                  <div key={key} className={span}>
                    <label
                      htmlFor={`addr-${key}`}
                      className="block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-2"
                    >
                      {label}
                    </label>
                    <input
                      id={`addr-${key}`}
                      type="text"
                      placeholder={placeholder}
                      className="input-editorial"
                      value={shippingAddress[key]}
                      onChange={(e) => {
                        setSelectedAddressId("new");
                        setShippingAddress((prev) => ({
                          ...prev,
                          [key]: e.target.value,
                        }));
                      }}
                      required={required}
                    />
                  </div>
                ))}
              </div>

              {selectedAddressId === "new" && (
                <label className="inline-flex items-center gap-2 text-sm text-stone-600 dark:text-stone-300 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={saveAddress}
                    onChange={(e) => setSaveAddress(e.target.checked)}
                    className="checkbox checkbox-sm rounded border-stone-400 checked:bg-clay-500 checked:border-clay-500"
                  />
                  <span>Save this address to my account for future orders</span>
                </label>
              )}
            </div>

            {/* Payment Method */}
            <div className="surface-card p-6 sm:p-8 space-y-5">
              <h2 className="font-display text-2xl font-medium text-ink dark:text-[#F4EFE8]">
                Payment method
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {PAYMENT_OPTIONS.map((opt) => {
                  const selected = paymentMethod === opt.value;
                  return (
                    <label
                      key={opt.value}
                      className={`cursor-pointer p-4 rounded-xl border transition-all ${
                        selected
                          ? "border-ink bg-parchment/80 dark:border-[#F4EFE8] dark:bg-umber-soft"
                          : "border-line dark:border-[#38322C] hover:border-stone-400"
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
                      <span className="block font-semibold text-sm text-ink dark:text-[#F4EFE8]">
                        {opt.label}
                      </span>
                      <span className="block text-xs text-stone-500 dark:text-stone-400 mt-1">
                        {opt.desc}
                      </span>
                    </label>
                  );
                })}
              </div>

              {(paymentMethod === "credit_card" || paymentMethod === "debit_card") && (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-2">
                    Card Reference (Demo Checkout — Last 4 Digits Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={4}
                    inputMode="numeric"
                    value={cardLastFour}
                    onChange={(e) => setCardLastFour(e.target.value.replace(/\D/g, ""))}
                    placeholder="4242"
                    className="input-editorial max-w-[160px] tabular-nums"
                  />
                  <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-1.5">
                    Never enter real card numbers in demo mode. A payment reference is recorded server-side.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Summary & Coupon */}
          <div className="lg:col-span-5">
            <div className="surface-card p-6 sm:p-8 sticky top-28 space-y-5">
              <h2 className="font-display text-2xl font-medium text-ink dark:text-[#F4EFE8]">
                Order summary
              </h2>

              <div className="divide-y divide-line dark:divide-line-dark max-h-60 overflow-y-auto pr-1">
                {validCartItems.map((item) => (
                  <div
                    key={item.bookId._id}
                    className="flex justify-between items-start gap-3 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <h4 className="font-medium text-ink dark:text-[#F4EFE8] truncate">
                        {item.bookId.name}
                      </h4>
                      <p className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                        Qty {item.quantity}
                      </p>
                    </div>
                    <span className="font-medium text-ink dark:text-[#F4EFE8] shrink-0 tabular-nums">
                      ${(Number(item.bookId.price) * Number(item.quantity)).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              {suggestedBook && (
                <div className="rounded-xl border border-line p-3 dark:border-line-dark">
                  <p className="text-sm font-semibold">You might also like</p>
                  <Link to={`/buy/${suggestedBook._id}`} className="text-sm underline">{suggestedBook.name}</Link>
                  <p className="text-sm">${Number(suggestedBook.price).toFixed(2)}</p>
                  <button type="button" className="btn-secondary mt-2"
                    disabled={addingSuggestion || isSubmitting || applyingCoupon || couponNeedsCheck} onClick={handleAddSuggestion}>
                    {addingSuggestion ? "Adding…" : "Add to cart"}
                  </button>
                </div>
              )}

              {/* Coupon Code */}
              <div className="pt-3 border-t border-line dark:border-line-dark space-y-2.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400">
                  Promo code
                </label>
                {appliedCoupon ? (
                  <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-sage-50 dark:bg-sage-500/15 border border-sage-100 dark:border-sage-500/30 text-sm">
                    <span className="inline-flex items-center gap-2 font-semibold text-sage-600 dark:text-sage-400">
                      <FaTag className="w-3 h-3" />
                      {appliedCoupon.code}
                      <span className="font-normal text-xs">
                        {couponNeedsCheck ? "Checking…" : `(−$${appliedCoupon.discountAmount.toFixed(2)})`}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setAppliedCoupon(null)}
                      aria-label="Remove coupon"
                      className="text-stone-500 hover:text-ink dark:hover:text-white"
                    >
                      <FaTimes className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="WELCOME10"
                      className="input-editorial !py-2.5 flex-1 uppercase"
                    />
                    <button
                      type="button"
                      disabled={applyingCoupon || !couponInput.trim()}
                      onClick={handleApplyCoupon}
                      className="btn-secondary !py-2.5 !px-5 shrink-0"
                    >
                      {applyingCoupon ? "..." : "Apply"}
                    </button>
                  </div>
                )}
              </div>

              {/* Totals */}
              <div className="border-t border-line dark:border-line-dark pt-4 space-y-2 text-sm">
                <div className="flex justify-between text-stone-600 dark:text-stone-400">
                  <span>Subtotal</span>
                  <span className="tabular-nums">${totals.subtotal.toFixed(2)}</span>
                </div>
                {totals.discountAmount > 0 && (
                  <div className="flex justify-between text-sage-600 dark:text-sage-400 font-medium">
                    <span>Discount</span>
                    <span className="tabular-nums">−${totals.discountAmount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-stone-600 dark:text-stone-400">
                  <span>Shipping</span>
                  <span className={`tabular-nums ${totals.shippingCost === 0 ? "text-sage-600 dark:text-sage-400 font-medium" : ""}`}>
                    {totals.shippingCost === 0 ? "Free" : `$${totals.shippingCost.toFixed(2)}`}
                  </span>
                </div>
                <div className="flex justify-between text-stone-600 dark:text-stone-400">
                  <span>Tax (8%)</span>
                  <span className="tabular-nums">${totals.taxAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center text-lg font-semibold text-ink dark:text-[#F4EFE8] pt-3 border-t border-line dark:border-line-dark">
                  <span>Total</span>
                  <span className="tabular-nums">${totals.totalAmount.toFixed(2)}</span>
                </div>
              </div>

              <button
                type="submit"
                className="btn-accent w-full !py-3.5"
                disabled={isSubmitting || addingSuggestion || applyingCoupon || couponNeedsCheck || !validCartItems.length}
              >
                {isSubmitting
                  ? "Placing Order..."
                  : `Place Order — $${totals.totalAmount.toFixed(2)}`}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Checkout;
