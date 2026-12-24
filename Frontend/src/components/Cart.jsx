import React from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { FaMinus, FaPlus, FaTrash, FaShoppingBag } from "react-icons/fa";
import { useAuth } from "../context/AuthProvider";
import { handleBookImageError } from "../utils/bookCover";
import { computeOrderTotals, FREE_SHIPPING_THRESHOLD } from "../utils/pricing";

const CartItem = ({ item, onQuantityChange, onRemove, loading }) => {
  const unitPrice = Number(item.bookId.price || 0);
  const lineTotal = unitPrice * Number(item.quantity || 0);
  const hasStockField = item.bookId.stock !== undefined && item.bookId.stock !== null;
  const maxStock = hasStockField ? Number(item.bookId.stock) : 99;
  const atStockLimit = hasStockField && item.quantity >= maxStock;

  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 py-6 border-b border-line dark:border-line-dark">
      <Link to={`/buy/${item.bookId._id}`} className="shrink-0">
        <img
          src={item.bookId.image}
          alt={item.bookId.name}
          onError={handleBookImageError}
          className="w-20 h-28 object-cover rounded-xl border border-line dark:border-line-dark shadow-soft"
        />
      </Link>

      <div className="flex-1 min-w-0 space-y-1">
        <Link to={`/buy/${item.bookId._id}`}>
          <h3 className="font-display text-xl font-medium text-ink dark:text-[#F4EFE8] hover:text-clay-600 dark:hover:text-clay-400 transition-colors truncate">
            {item.bookId.name}
          </h3>
        </Link>
        {item.bookId.author && (
          <p className="text-xs text-stone-500 dark:text-stone-400">
            by {item.bookId.author}
          </p>
        )}
        <p className="text-sm font-medium text-stone-600 dark:text-stone-300 tabular-nums pt-0.5">
          ${unitPrice.toFixed(2)} each
        </p>
        {hasStockField && maxStock <= 5 && (
          <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
            {maxStock <= 0 ? "Out of stock — remove to check out" : `Only ${maxStock} left in stock`}
          </p>
        )}
      </div>

      <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between gap-3 w-full sm:w-auto">
        <p className="font-semibold text-base text-ink dark:text-[#F4EFE8] tabular-nums">
          ${lineTotal.toFixed(2)}
        </p>
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-parchment dark:bg-umber border border-line dark:border-line-dark rounded-full p-0.5">
            <button
              type="button"
              aria-label={`Decrease quantity of ${item.bookId.name}`}
              onClick={() => onQuantityChange(item.bookId._id, item.quantity - 1)}
              className="p-2 rounded-full hover:bg-white dark:hover:bg-umber-soft transition-colors disabled:opacity-40"
              disabled={loading || item.quantity <= 1}
            >
              <FaMinus className="w-2.5 h-2.5" />
            </button>
            <span className="w-8 text-center text-xs font-semibold tabular-nums">
              {item.quantity}
            </span>
            <button
              type="button"
              aria-label={`Increase quantity of ${item.bookId.name}`}
              onClick={() => onQuantityChange(item.bookId._id, item.quantity + 1)}
              className="p-2 rounded-full hover:bg-white dark:hover:bg-umber-soft transition-colors disabled:opacity-40"
              disabled={loading || atStockLimit}
            >
              <FaPlus className="w-2.5 h-2.5" />
            </button>
          </div>

          <button
            type="button"
            aria-label={`Remove ${item.bookId.name} from bag`}
            onClick={() => onRemove(item.bookId._id)}
            className="p-2.5 text-stone-500 hover:text-red-600 dark:text-stone-400 dark:hover:text-red-400 rounded-full hover:bg-red-50 dark:hover:bg-red-500/15 transition-colors disabled:opacity-50"
            disabled={loading}
          >
            <FaTrash className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

const CartSummary = ({ subtotal, onClear, loading, itemCount }) => {
  const totals = computeOrderTotals(subtotal);
  const progressPct = Math.min(100, Math.round((totals.subtotal / FREE_SHIPPING_THRESHOLD) * 100));

  return (
    <div className="surface-card p-6 sm:p-8 sticky top-28 space-y-5">
      <div className="flex justify-between items-center">
        <h2 className="font-display text-2xl font-medium text-ink dark:text-[#F4EFE8]">
          Summary
        </h2>
        <button
          type="button"
          onClick={onClear}
          disabled={loading}
          className="text-xs font-medium text-stone-500 hover:text-clay-600 dark:text-stone-400 dark:hover:text-clay-400 disabled:opacity-50"
        >
          Clear bag
        </button>
      </div>

      {/* Free shipping progress */}
      <div className="space-y-2 p-3.5 rounded-xl bg-parchment/60 dark:bg-espresso/50 border border-line dark:border-line-dark">
        <p className="text-xs text-stone-600 dark:text-stone-300">
          {totals.amountForFreeShipping > 0 ? (
            <>
              Add <span className="font-semibold tabular-nums">${totals.amountForFreeShipping.toFixed(2)}</span> more for free shipping over ${FREE_SHIPPING_THRESHOLD}.
            </>
          ) : (
            <span className="text-sage-600 dark:text-sage-400 font-medium">
              Your order qualifies for free shipping!
            </span>
          )}
        </p>
        <div className="h-1.5 rounded-full bg-stone-200 dark:bg-umber-soft overflow-hidden">
          <div
            className="h-full rounded-full bg-sage-500 dark:bg-sage-400 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <div className="divide-y divide-line dark:divide-line-dark text-sm">
        <div className="flex justify-between py-3">
          <span className="text-stone-600 dark:text-stone-400">
            Subtotal ({itemCount} {itemCount === 1 ? "title" : "titles"})
          </span>
          <span className="font-medium tabular-nums">${totals.subtotal.toFixed(2)}</span>
        </div>
        <div className="flex justify-between py-3">
          <span className="text-stone-600 dark:text-stone-400">Shipping</span>
          <span className={`font-medium tabular-nums ${totals.shippingCost === 0 ? "text-sage-600 dark:text-sage-400" : ""}`}>
            {totals.shippingCost === 0 ? "Free" : `$${totals.shippingCost.toFixed(2)}`}
          </span>
        </div>
        <div className="flex justify-between py-3">
          <span className="text-stone-600 dark:text-stone-400">Estimated tax (8%)</span>
          <span className="font-medium tabular-nums">${totals.taxAmount.toFixed(2)}</span>
        </div>
        <div className="flex justify-between py-4 text-base font-semibold text-ink dark:text-[#F4EFE8]">
          <span>Estimated total</span>
          <span className="tabular-nums">${totals.totalAmount.toFixed(2)}</span>
        </div>
      </div>

      <Link
        to="/checkout"
        className={`btn-primary w-full !py-3.5 ${loading ? "opacity-50 pointer-events-none" : ""}`}
      >
        Proceed to Checkout
      </Link>
      <p className="text-[11px] text-center text-stone-500 dark:text-stone-400">
        Promo codes can be applied at checkout.
      </p>
    </div>
  );
};

const Cart = () => {
  const { authUser, cartItems, updateCartQuantity, removeFromCart, clearCart, loading } =
    useAuth();
  const validCartItems = (cartItems || []).filter((item) => item?.bookId);
  const subtotal = validCartItems.reduce(
    (sum, item) => sum + Number(item.bookId?.price || 0) * Number(item.quantity || 0),
    0
  );

  const handleQuantityChange = async (bookId, newQuantity) => {
    if (newQuantity < 1) return;
    try {
      await updateCartQuantity(bookId, newQuantity);
      toast.success("Bag updated");
    } catch {
      toast.error("Failed to update bag");
    }
  };

  const handleRemoveItem = async (bookId) => {
    try {
      await removeFromCart(bookId);
      toast.success("Item removed");
    } catch {
      toast.error("Failed to remove item");
    }
  };

  const handleClearCart = async () => {
    try {
      await clearCart();
      toast.success("Bag cleared");
    } catch {
      toast.error("Failed to clear bag");
    }
  };

  if (!authUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-paper dark:bg-espresso px-4">
        <div className="surface-card p-10 text-center max-w-md w-full space-y-4">
          <h2 className="font-display text-2xl font-medium text-ink dark:text-[#F4EFE8]">
            Sign in to view your bag
          </h2>
          <p className="text-sm text-stone-600 dark:text-stone-400">
            Your saved books and shopping bag stay synced to your account.
          </p>
          <Link to="/login" className="btn-primary">
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper dark:bg-espresso pt-28 pb-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8 pb-6 border-b border-line dark:border-line-dark">
          <Link
            to="/course"
            className="text-sm font-medium text-clay-600 dark:text-clay-400 hover:underline inline-block mb-2"
          >
            ← Continue Browsing
          </Link>
          <h1 className="font-display text-3xl sm:text-4xl font-medium text-ink dark:text-[#F4EFE8]">
            Shopping Bag
          </h1>
        </div>

        {!validCartItems.length ? (
          <div className="surface-card text-center py-16 px-6 max-w-lg mx-auto space-y-5">
            <div className="w-12 h-12 mx-auto rounded-full bg-parchment dark:bg-umber-soft flex items-center justify-center text-clay-500 dark:text-clay-400">
              <FaShoppingBag className="w-5 h-5" />
            </div>
            <h2 className="font-display text-2xl font-medium text-ink dark:text-[#F4EFE8]">
              Your bag is empty
            </h2>
            <p className="text-sm text-stone-600 dark:text-stone-400">
              Looks like you haven&apos;t added any books yet.
            </p>
            <Link to="/course" className="btn-primary">
              Explore Catalog
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-8">
              {validCartItems.map((item) => (
                <CartItem
                  key={item.bookId._id}
                  item={item}
                  onQuantityChange={handleQuantityChange}
                  onRemove={handleRemoveItem}
                  loading={loading}
                />
              ))}
            </div>
            <div className="lg:col-span-4">
              <CartSummary
                subtotal={subtotal}
                onClear={handleClearCart}
                loading={loading}
                itemCount={validCartItems.length}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Cart;
