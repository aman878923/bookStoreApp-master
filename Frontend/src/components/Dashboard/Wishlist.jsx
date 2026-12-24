import React from "react";
import { Link } from "react-router-dom";
import { FaHeart, FaShoppingBag, FaTrash } from "react-icons/fa";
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
      toast.success("Added to bag");
    } catch {
      toast.error("Failed to add to bag");
    }
  };

  if (validItems.length === 0) {
    return (
      <div className="text-center py-12 px-4 rounded-2xl bg-parchment/50 dark:bg-espresso/40 border border-line dark:border-line-dark space-y-4">
        <div className="w-12 h-12 mx-auto rounded-full bg-paper dark:bg-umber-soft border border-line dark:border-[#38322C] flex items-center justify-center text-clay-500 dark:text-clay-400">
          <FaHeart className="w-4 h-4" />
        </div>
        <h3 className="font-display text-2xl font-medium text-ink dark:text-[#F4EFE8]">
          Your wishlist is empty
        </h3>
        <p className="text-sm text-stone-600 dark:text-stone-400 max-w-sm mx-auto">
          Tap the heart on any book to save it for later and refine your recommendations.
        </p>
        <Link to="/course" className="btn-primary">
          Browse Catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <p className="text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-stone-400 tabular-nums">
        {validItems.length} saved {validItems.length === 1 ? "book" : "books"}
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {validItems.map((item) => {
          const book = item.bookId;
          const outOfStock =
            book.stock !== undefined && book.stock !== null && Number(book.stock) <= 0;
          return (
            <div
              key={book._id}
              className="flex gap-4 p-4 rounded-2xl bg-parchment/40 dark:bg-espresso/40 border border-line dark:border-line-dark"
            >
              <Link to={`/buy/${book._id}`} className="shrink-0">
                <img
                  src={book.image}
                  alt={book.name}
                  onError={handleBookImageError}
                  className="w-20 h-28 object-cover rounded-xl border border-line dark:border-line-dark"
                />
              </Link>
              <div className="flex-1 min-w-0 flex flex-col justify-between">
                <div>
                  <Link to={`/buy/${book._id}`}>
                    <h3 className="font-display text-lg font-medium text-ink dark:text-[#F4EFE8] hover:text-clay-600 dark:hover:text-clay-400 truncate">
                      {book.name}
                    </h3>
                  </Link>
                  {book.author && (
                    <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5 truncate">
                      by {book.author}
                    </p>
                  )}
                  <p className="font-semibold text-sm mt-2 text-ink dark:text-[#F4EFE8] tabular-nums">
                    ${Number(book.price).toFixed(2)}
                  </p>
                </div>

                <div className="flex items-center gap-2 mt-3">
                  <button
                    type="button"
                    disabled={outOfStock}
                    onClick={() => handleMoveToCart(book._id)}
                    className="btn-primary !py-1.5 !px-3.5 !text-xs flex-1"
                  >
                    <FaShoppingBag className="w-3 h-3" />
                    <span>{outOfStock ? "Out of Stock" : "Add to Bag"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(book._id)}
                    aria-label={`Remove ${book.name} from wishlist`}
                    className="p-2 rounded-full border border-line dark:border-[#38322C] text-stone-500 hover:text-red-600 hover:border-red-300 dark:text-stone-400 dark:hover:text-red-400 transition-colors"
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
