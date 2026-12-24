import React from "react";
import { Link } from "react-router-dom";
import { FaHeart, FaShoppingCart, FaTrash } from "react-icons/fa";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthProvider";
import { handleBookImageError } from "../../utils/bookCover";

const Wishlist = () => {
  const { wishlistItems, removeFromWishlist, addToCart } = useAuth();
  const validItems = (wishlistItems || []).filter((item) => item?.bookId);

  const handleRemove = async (bookId) => {
    try {
      await removeFromWishlist(bookId);
      toast.success("Removed from wishlist");
    } catch {
      toast.error("Failed to remove from wishlist");
    }
  };

  const handleMoveToCart = async (bookId) => {
    try {
      await addToCart(bookId, 1);
      toast.success("Added to cart");
    } catch {
      toast.error("Failed to add to cart");
    }
  };

  if (validItems.length === 0) {
    return (
      <div className="text-center py-12 px-4 rounded-2xl bg-slate-50 dark:bg-slate-700/40 border border-slate-200 dark:border-slate-700">
        <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-pink-100 dark:bg-pink-500/20 flex items-center justify-center text-pink-500">
          <FaHeart className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
          Your wishlist is empty
        </h3>
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
          Tap the heart icon on any book to save it for later and improve your recommendations.
        </p>
        <Link
          to="/course"
          className="inline-block px-6 py-2.5 bg-gradient-to-r from-pink-500 to-purple-600 text-white rounded-full text-sm font-semibold hover:opacity-95"
        >
          Browse Books
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500 dark:text-slate-400">
        {validItems.length} saved {validItems.length === 1 ? "book" : "books"}
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {validItems.map((item) => {
          const book = item.bookId;
          const isFree = Number(book.price) === 0;
          return (
            <div
              key={book._id}
              className="flex gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-700 hover:border-pink-400/60 transition-colors"
            >
              <Link to={`/buy/${book._id}`} className="shrink-0">
                <img
                  src={book.image}
                  alt={book.name}
                  onError={handleBookImageError}
                  className="w-20 h-28 object-cover rounded-xl shadow"
                />
              </Link>
              <div className="flex-1 min-w-0 flex flex-col justify-between">
                <div>
                  <Link to={`/buy/${book._id}`}>
                    <h3 className="font-semibold text-slate-900 dark:text-white hover:text-pink-600 dark:hover:text-pink-400 truncate">
                      {book.name}
                    </h3>
                  </Link>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                    {book.title}
                  </p>
                  <p
                    className={`font-bold text-sm mt-2 ${
                      isFree
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-pink-600 dark:text-pink-400"
                    }`}
                  >
                    {isFree ? "Free" : `$${Number(book.price).toFixed(2)}`}
                  </p>
                </div>

                <div className="flex items-center gap-2 mt-3">
                  <button
                    type="button"
                    onClick={() => handleMoveToCart(book._id)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-pink-500 to-purple-600 text-white text-xs font-semibold hover:opacity-95"
                  >
                    <FaShoppingCart className="w-3 h-3" />
                    <span>Add to Cart</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(book._id)}
                    aria-label={`Remove ${book.name} from wishlist`}
                    className="p-2 rounded-full bg-white dark:bg-slate-600 text-red-500 hover:bg-red-50 dark:hover:bg-slate-500 transition-colors"
                  >
                    <FaTrash className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Wishlist;
