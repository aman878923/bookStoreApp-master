import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaHeart, FaRegHeart, FaShoppingBag, FaStar } from "react-icons/fa";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthProvider";
import { handleBookImageError } from "../utils/bookCover";

function Cards({ item }) {
  const { authUser, addToCart, isInWishlist, toggleWishlist } = useAuth();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [savingWishlist, setSavingWishlist] = useState(false);
  const saved = isInWishlist(item._id);

  const hasStockField = item.stock !== undefined && item.stock !== null;
  const stockCount = hasStockField ? Number(item.stock) : 1;
  const isOutOfStock = hasStockField && stockCount <= 0;
  const isLowStock = hasStockField && stockCount > 0 && stockCount <= 5;

  const reviewCount = Array.isArray(item.reviews) ? item.reviews.length : 0;
  const avgRating = reviewCount
    ? (
        item.reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) /
        reviewCount
      ).toFixed(1)
    : null;

  const handleAddToCart = async () => {
    if (isOutOfStock) return;
    if (!authUser) {
      toast.error("Please sign in to add items to your bag");
      navigate("/login");
      return;
    }
    try {
      setAdding(true);
      await addToCart(item._id);
      toast.success("Added to bag");
    } catch {
      toast.error("Failed to add to bag");
    } finally {
      setAdding(false);
    }
  };

  const handleWishlistToggle = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!authUser) {
      toast.error("Please sign in to save books to your wishlist");
      navigate("/login");
      return;
    }
    try {
      setSavingWishlist(true);
      const isNowSaved = await toggleWishlist(item._id);
      toast.success(isNowSaved ? "Saved to wishlist" : "Removed from wishlist");
    } catch {
      toast.error("Failed to update wishlist");
    } finally {
      setSavingWishlist(false);
    }
  };

  return (
    <article className="w-full h-full group">
      <div className="bg-white dark:bg-umber rounded-2xl border border-line dark:border-line-dark hover:border-stone-300 dark:hover:border-[#463E36] shadow-soft hover:shadow-lift dark:hover:shadow-dark-lift transition-all duration-300 h-full flex flex-col overflow-hidden">
        {/* Book Cover */}
        <Link
          to={`/buy/${item._id}`}
          className="relative aspect-[4/5] overflow-hidden bg-parchment dark:bg-umber-soft block"
        >
          <img
            src={item.image}
            alt={item.name}
            onError={handleBookImageError}
            className={`w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04] ${
              isOutOfStock ? "opacity-65 grayscale-[30%]" : ""
            }`}
          />
          <button
            type="button"
            onClick={handleWishlistToggle}
            disabled={savingWishlist}
            aria-label={saved ? `Remove ${item.name} from wishlist` : `Save ${item.name} to wishlist`}
            className={`absolute top-3 left-3 p-2.5 rounded-full backdrop-blur-md transition-all disabled:opacity-50 ${
              saved
                ? "bg-clay-500 text-white shadow-soft"
                : "bg-paper/90 dark:bg-espresso/85 text-ink dark:text-[#F4EFE8] hover:text-clay-500 dark:hover:text-clay-400"
            }`}
          >
            {saved ? <FaHeart className="w-3.5 h-3.5" /> : <FaRegHeart className="w-3.5 h-3.5" />}
          </button>

          {item.category && (
            <span className="absolute bottom-3 left-3 text-[10px] font-semibold uppercase tracking-[0.14em] px-2.5 py-1 rounded-full backdrop-blur-md bg-paper/92 dark:bg-espresso/88 text-ink dark:text-[#F4EFE8]">
              {item.category}
            </span>
          )}

          {isOutOfStock ? (
            <span className="absolute top-3 right-3 text-[10px] font-semibold uppercase tracking-[0.1em] px-2.5 py-1 rounded-full bg-red-600 text-white">
              Sold Out
            </span>
          ) : isLowStock ? (
            <span className="absolute top-3 right-3 text-[10px] font-semibold uppercase tracking-[0.1em] px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 dark:bg-amber-500/90 dark:text-espresso">
              Only {stockCount} left
            </span>
          ) : null}
        </Link>

        {/* Details */}
        <div className="flex-1 p-5 flex flex-col">
          <Link to={`/buy/${item._id}`}>
            <h3 className="font-display text-lg font-medium text-ink dark:text-[#F4EFE8] leading-snug line-clamp-1 group-hover:text-clay-600 dark:group-hover:text-clay-400 transition-colors">
              {item.name}
            </h3>
          </Link>

          {item.author && (
            <p className="text-xs font-medium text-stone-500 dark:text-stone-400 mt-0.5 line-clamp-1">
              by {item.author}
            </p>
          )}

          <p className="text-stone-600 dark:text-stone-400 text-sm leading-relaxed line-clamp-2 mt-2 flex-1">
            {item.title}
          </p>

          {avgRating && (
            <div className="flex items-center gap-1.5 mt-3 text-xs text-stone-500 dark:text-stone-400">
              <FaStar className="w-3 h-3 text-clay-500 dark:text-clay-400" />
              <span className="font-semibold text-ink dark:text-[#F4EFE8] tabular-nums">
                {avgRating}
              </span>
              <span className="tabular-nums">({reviewCount})</span>
            </div>
          )}

          {/* Price and Actions */}
          <div className="mt-4 pt-3.5 border-t border-line dark:border-line-dark flex items-center justify-between gap-2">
            <span className="text-base font-semibold text-ink dark:text-[#F4EFE8] tabular-nums">
              ${Number(item.price).toFixed(2)}
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={adding || isOutOfStock}
                aria-label={`Add ${item.name} to bag`}
                className="p-2.5 rounded-full bg-parchment dark:bg-umber-soft text-ink dark:text-[#F4EFE8] hover:bg-clay-500 hover:text-white dark:hover:bg-clay-400 dark:hover:text-espresso transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <FaShoppingBag className="w-3.5 h-3.5" />
              </button>
              <Link
                to={`/buy/${item._id}`}
                className="px-4 py-2 rounded-full bg-ink text-paper hover:bg-clay-500 dark:bg-[#F4EFE8] dark:text-espresso dark:hover:bg-clay-400 text-xs font-semibold transition-colors"
              >
                Details
              </Link>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

export default Cards;
