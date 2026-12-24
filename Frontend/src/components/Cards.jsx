import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaHeart, FaRegHeart, FaShoppingCart, FaStar } from "react-icons/fa";
import { useAuth } from "../context/AuthProvider";
import toast from "react-hot-toast";
import { handleBookImageError } from "../utils/bookCover";

function Cards({ item }) {
  const { authUser, addToCart, isInWishlist, toggleWishlist } = useAuth();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [savingWishlist, setSavingWishlist] = useState(false);
  const saved = isInWishlist(item._id);

  const isFree = Number(item.price) === 0;
  const reviewCount = Array.isArray(item.reviews) ? item.reviews.length : 0;
  const avgRating = reviewCount
    ? (
        item.reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) /
        reviewCount
      ).toFixed(1)
    : null;

  const handleAddToCart = async () => {
    if (!authUser) {
      toast.error("Please login to add items to the cart");
      navigate("/login");
      return;
    }
    try {
      setAdding(true);
      await addToCart(item._id);
      toast.success("Item added to cart");
    } catch {
      toast.error("Failed to add item to cart");
    } finally {
      setAdding(false);
    }
  };

  const handleWishlistToggle = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!authUser) {
      toast.error("Please login to save books to your wishlist");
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
    <article className="w-full h-full">
      <div className="group bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700 hover:border-pink-400 dark:hover:border-pink-500 shadow-sm hover:shadow-xl transform hover:-translate-y-1 transition-all duration-300 h-full min-h-[420px] flex flex-col overflow-hidden">
        {/* Image Container */}
        <Link to={`/buy/${item._id}`} className="relative h-56 overflow-hidden bg-slate-100 dark:bg-slate-900 block">
          <img
            src={item.image}
            alt={item.name}
            onError={handleBookImageError}
            className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          <button
            type="button"
            onClick={handleWishlistToggle}
            disabled={savingWishlist}
            aria-label={saved ? `Remove ${item.name} from wishlist` : `Save ${item.name} to wishlist`}
            className={`absolute top-3 left-3 p-2 rounded-full shadow-md backdrop-blur-sm transition-all disabled:opacity-50 ${
              saved
                ? "bg-pink-500 text-white"
                : "bg-white/90 dark:bg-slate-800/90 text-slate-600 dark:text-slate-200 hover:text-pink-500"
            }`}
          >
            {saved ? <FaHeart className="w-3.5 h-3.5" /> : <FaRegHeart className="w-3.5 h-3.5" />}
          </button>
          <span
            className={`absolute top-3 right-3 text-white text-xs px-3 py-1 rounded-full font-semibold shadow-md ${
              isFree
                ? "bg-emerald-500"
                : "bg-gradient-to-r from-pink-500 to-purple-600"
            }`}
          >
            {item.category}
          </span>
        </Link>

        {/* Content Container */}
        <div className="flex-1 p-5 flex flex-col">
          <Link to={`/buy/${item._id}`}>
            <h2 className="font-bold text-slate-900 dark:text-white text-lg leading-snug mb-1.5 line-clamp-1 group-hover:text-pink-600 dark:group-hover:text-pink-400 transition-colors">
              {item.name}
            </h2>
          </Link>

          <p className="text-slate-600 dark:text-slate-300 text-sm line-clamp-2 flex-1">
            {item.title}
          </p>

          {avgRating && (
            <div className="flex items-center gap-1.5 mt-3 text-xs text-slate-600 dark:text-slate-400">
              <FaStar className="w-3.5 h-3.5 text-yellow-400" />
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {avgRating}
              </span>
              <span>({reviewCount})</span>
            </div>
          )}

          {/* Price and Actions */}
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/70 flex items-center justify-between gap-2">
            <span
              className={`text-xl font-bold ${
                isFree
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-pink-600 dark:text-pink-400"
              }`}
            >
              {isFree ? "Free" : `$${Number(item.price).toFixed(2)}`}
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={adding}
                aria-label={`Add ${item.name} to cart`}
                className="p-2.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100 hover:bg-pink-500 hover:text-white dark:hover:bg-pink-500 transition-colors disabled:opacity-50"
              >
                <FaShoppingCart className="w-3.5 h-3.5" />
              </button>
              <Link
                to={`/buy/${item._id}`}
                className="px-4 py-2 bg-gradient-to-r from-pink-500 to-purple-600 text-white text-xs sm:text-sm font-semibold rounded-full hover:opacity-95 transition-opacity shadow-sm"
              >
                {isFree ? "View Free" : "Buy Now"}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

export default Cards;
