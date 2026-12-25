import { useState, useEffect, useCallback } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
  FaStar,
  FaShoppingBag,
  FaMinus,
  FaPlus,
  FaEdit,
  FaTrash,
  FaHeart,
  FaRegHeart,
} from "react-icons/fa";
import toast from "react-hot-toast";
import apiClient from "../api/client";
import { useAuth } from "../context/AuthProvider";
import { handleBookImageError } from "../utils/bookCover";
import Cards from "./Cards";

function Buy() {
  const [quantity, setQuantity] = useState(1);
  const [book, setBook] = useState(null);
  const [relatedBooks, setRelatedBooks] = useState([]);
  const [review, setReview] = useState("");
  const [rating, setRating] = useState(5);
  const [editingReview, setEditingReview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [savingWishlist, setSavingWishlist] = useState(false);
  const { id } = useParams();
  const navigate = useNavigate();
  const { authUser, addToCart, isInWishlist, toggleWishlist } = useAuth();
  const savedInWishlist = isInWishlist(book?._id);

  const fetchBook = useCallback(async () => {
    try {
      setLoading(true);
      const [bookRes, relatedRes] = await Promise.all([
        apiClient.get(`/book/${id}`),
        apiClient.get(`/book/${id}/related`).catch(() => ({ data: { books: [] } })),
      ]);
      setBook(bookRes.data);
      setRelatedBooks(Array.isArray(relatedRes.data?.books) ? relatedRes.data.books : []);
    } catch (error) {
      console.error("Error fetching book:", error);
      toast.error("Failed to load book details");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchBook();
    setQuantity(1);
  }, [fetchBook]);

  const handleEditClick = (reviewItem) => {
    setEditingReview(reviewItem._id);
    setReview(reviewItem.review);
    setRating(reviewItem.rating);
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!authUser) {
      toast.error("Please sign in to submit a review");
      navigate("/login");
      return;
    }

    try {
      const response = await apiClient.post(`/book/${id}/reviews`, {
        rating,
        review,
      });

      if (response.data) {
        toast.success("Review submitted");
        setReview("");
        setRating(5);
        fetchBook();
      }
    } catch {
      toast.error("Failed to submit review");
    }
  };

  const handleEditReview = async (reviewId) => {
    try {
      const response = await apiClient.put(`/book/${id}/reviews/${reviewId}`, {
        rating,
        review,
      });

      if (response.data) {
        toast.success("Review updated");
        setEditingReview(null);
        setReview("");
        setRating(5);
        await fetchBook();
      }
    } catch (error) {
      console.error("Edit review error:", error);
      toast.error("Failed to update review");
    }
  };

  const handleDeleteReview = async (reviewId) => {
    try {
      const response = await apiClient.delete(`/book/${id}/reviews/${reviewId}`);
      if (response.data) {
        toast.success("Review deleted");
        fetchBook();
      }
    } catch {
      toast.error("Failed to delete review");
    }
  };

  const hasStockField = book?.stock !== undefined && book?.stock !== null;
  const maxStock = hasStockField ? Number(book.stock) : 99;
  const isOutOfStock = hasStockField && maxStock <= 0;

  const handleAddToCart = async () => {
    if (isOutOfStock) return;
    try {
      await addToCart(book._id, quantity, book);
      toast.success("Added to bag");
    } catch {
      toast.error("Failed to add to bag");
    }
  };

  const handleWishlistToggle = async () => {
    if (!authUser) {
      toast.error("Please sign in to save books to your wishlist");
      navigate("/login");
      return;
    }
    try {
      setSavingWishlist(true);
      const isNowSaved = await toggleWishlist(book._id);
      toast.success(isNowSaved ? "Saved to wishlist" : "Removed from wishlist");
    } catch {
      toast.error("Failed to update wishlist");
    } finally {
      setSavingWishlist(false);
    }
  };

  const calculateAverageRating = () => {
    if (!book?.reviews?.length) return 0;
    const sum = book.reviews.reduce((acc, r) => acc + r.rating, 0);
    return (sum / book.reviews.length).toFixed(1);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-paper dark:bg-espresso">
        <div className="animate-spin rounded-full h-10 w-10 border-2 border-line border-t-clay-500" />
      </div>
    );
  }

  if (!book) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-paper dark:bg-espresso px-4">
        <div className="text-center space-y-4">
          <h2 className="font-display text-3xl font-medium text-ink dark:text-[#F4EFE8]">
            Book not found
          </h2>
          <Link to="/course" className="btn-primary">
            Return to Catalog
          </Link>
        </div>
      </div>
    );
  }

  const reviewCount = book.reviews?.length || 0;
  const metaRows = [
    { label: "ISBN", value: book.isbn },
    { label: "Publisher", value: book.publisher },
    { label: "Pages", value: book.pages ? `${book.pages} pages` : null },
    {
      label: "Availability",
      value: isOutOfStock
        ? "Out of stock"
        : hasStockField
        ? `${maxStock} in stock`
        : "In stock",
    },
  ].filter((row) => Boolean(row.value));

  return (
    <div className="bg-paper dark:bg-espresso min-h-screen">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-20">
        <Link
          to="/course"
          className="inline-block text-sm font-medium text-clay-600 dark:text-clay-400 hover:underline mb-8"
        >
          ← Back to Catalog
        </Link>

        {/* Book Details */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Cover */}
          <div className="md:col-span-5">
            <div className="rounded-2xl overflow-hidden border border-line dark:border-line-dark bg-parchment dark:bg-umber shadow-lift dark:shadow-dark-lift">
              <img
                src={book.image}
                alt={book.name}
                onError={handleBookImageError}
                className="w-full aspect-[4/5] object-cover"
              />
            </div>
          </div>

          {/* Info */}
          <div className="md:col-span-7 space-y-5">
            {book.category && <p className="eyebrow">{book.category}</p>}

            <div>
              <h1 className="font-display text-3xl sm:text-5xl font-medium text-ink dark:text-[#F4EFE8] leading-[1.1]">
                {book.name}
              </h1>
              {book.author && (
                <p className="text-base text-stone-500 dark:text-stone-400 mt-2">
                  by <span className="text-ink dark:text-[#F4EFE8] font-medium">{book.author}</span>
                </p>
              )}
            </div>

            {authUser ? (
              <button type="button" className="btn-secondary"
                onClick={() => window.dispatchEvent(new Event("bookwonder:ask-about-book"))}>
                Ask about this book
              </button>
            ) : (
              <Link className="underline text-sm" to="/login" state={{ from: `/buy/${id}` }}>
                Sign in to ask about this book
              </Link>
            )}

            {/* Rating */}
            <div className="flex items-center gap-3 text-sm text-stone-600 dark:text-stone-400">
              <div className="flex items-center gap-1">
                {[...Array(5)].map((_, index) => (
                  <FaStar
                    key={index}
                    className={`w-4 h-4 ${
                      index < Math.round(calculateAverageRating())
                        ? "text-clay-500 dark:text-clay-400"
                        : "text-stone-300 dark:text-stone-600"
                    }`}
                  />
                ))}
              </div>
              <span className="tabular-nums">
                {calculateAverageRating()} / 5 · {reviewCount}{" "}
                {reviewCount === 1 ? "review" : "reviews"}
              </span>
            </div>

            {/* Price & Stock */}
            <div className="flex items-baseline gap-4">
              <p className="font-display text-3xl font-medium text-ink dark:text-[#F4EFE8] tabular-nums">
                ${Number(book.price).toFixed(2)}
              </p>
              <span
                className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                  isOutOfStock
                    ? "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-400"
                    : hasStockField && maxStock <= 5
                    ? "bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
                    : "bg-sage-50 text-sage-600 dark:bg-sage-500/20 dark:text-sage-400"
                }`}
              >
                {isOutOfStock
                  ? "Out of stock"
                  : hasStockField && maxStock <= 5
                  ? `Only ${maxStock} left`
                  : "In stock"}
              </span>
            </div>

            {/* Description */}
            <div className="border-y border-line dark:border-line-dark py-6 space-y-3">
              <p className="text-stone-700 dark:text-stone-200 text-base leading-relaxed">
                {book.description || book.title}
              </p>
              {book.description && book.title && book.description !== book.title && (
                <p className="text-stone-500 dark:text-stone-400 text-sm">
                  {book.title}
                </p>
              )}
            </div>

            {/* Quantity & Actions */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-1">
              <div className="flex items-center justify-center bg-parchment dark:bg-umber border border-line dark:border-line-dark rounded-full p-1 w-fit">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={quantity <= 1 || isOutOfStock}
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="p-2.5 hover:bg-white dark:hover:bg-umber-soft rounded-full transition-colors disabled:opacity-40"
                >
                  <FaMinus className="w-3 h-3" />
                </button>
                <span className="w-11 text-center text-sm font-semibold tabular-nums">
                  {isOutOfStock ? 0 : quantity}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={isOutOfStock || quantity >= maxStock}
                  onClick={() => setQuantity(Math.min(maxStock, quantity + 1))}
                  className="p-2.5 hover:bg-white dark:hover:bg-umber-soft rounded-full transition-colors disabled:opacity-40"
                >
                  <FaPlus className="w-3 h-3" />
                </button>
              </div>

              <button
                type="button"
                disabled={isOutOfStock}
                onClick={handleAddToCart}
                className="btn-primary flex-1 !py-3.5 !px-8"
              >
                <FaShoppingBag className="w-3.5 h-3.5" />
                <span>
                  {isOutOfStock
                    ? "Out of Stock"
                    : `Add to Bag — $${(Number(book.price) * quantity).toFixed(2)}`}
                </span>
              </button>

              <button
                type="button"
                onClick={handleWishlistToggle}
                disabled={savingWishlist}
                aria-label={savedInWishlist ? "Remove from wishlist" : "Save to wishlist"}
                className={`btn-secondary !py-3.5 !px-6 ${
                  savedInWishlist
                    ? "!border-clay-500 !bg-clay-50 !text-clay-600 dark:!bg-clay-500/15 dark:!text-clay-400 dark:!border-clay-400"
                    : ""
                }`}
              >
                {savedInWishlist ? (
                  <FaHeart className="w-3.5 h-3.5" />
                ) : (
                  <FaRegHeart className="w-3.5 h-3.5" />
                )}
                <span>{savedInWishlist ? "Saved" : "Save"}</span>
              </button>
            </div>

            {/* Print Metadata */}
            {metaRows.length > 0 && (
              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5 border-t border-line dark:border-line-dark">
                {metaRows.map((row) => (
                  <div key={row.label}>
                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                      {row.label}
                    </dt>
                    <dd className="text-sm font-medium text-ink dark:text-[#F4EFE8] mt-1 tabular-nums">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </div>

        {/* Reviews */}
        <section className="mt-20 pt-14 border-t border-line dark:border-line-dark">
          <div className="mb-8">
            <p className="eyebrow mb-2">Reader Notes</p>
            <h2 className="font-display text-3xl font-medium text-ink dark:text-[#F4EFE8]">
              Customer Reviews
            </h2>
          </div>

          {authUser && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                editingReview
                  ? handleEditReview(editingReview)
                  : handleSubmitReview(e);
              }}
              className="surface-card p-6 sm:p-8 mb-10 space-y-5"
            >
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-2.5">
                  {editingReview ? "Edit Rating" : "Your Rating"}
                </label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`Rate ${star} stars`}
                      className="focus:outline-none transition-transform hover:scale-110"
                    >
                      <FaStar
                        className={`text-2xl ${
                          star <= rating
                            ? "text-clay-500 dark:text-clay-400"
                            : "text-stone-300 dark:text-stone-600"
                        } transition-colors`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-2">
                  {editingReview ? "Edit Review" : "Your Review"}
                </label>
                <textarea
                  value={review}
                  onChange={(e) => setReview(e.target.value)}
                  className="input-editorial resize-none"
                  rows="4"
                  placeholder="Share what stood out to you about this book..."
                  required
                />
              </div>

              <div className="flex gap-3">
                <button type="submit" className="btn-primary !px-7">
                  {editingReview ? "Update Review" : "Submit Review"}
                </button>
                {editingReview && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingReview(null);
                      setReview("");
                      setRating(5);
                    }}
                    className="btn-secondary"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          )}

          <div className="divide-y divide-line dark:divide-line-dark">
            {book.reviews && book.reviews.length > 0 ? (
              book.reviews.map((reviewItem) => (
                <div key={reviewItem._id} className="py-7">
                  <div className="flex justify-between items-start gap-4">
                    <div>
                      <p className="font-semibold text-ink dark:text-[#F4EFE8]">
                        {reviewItem.username}
                      </p>
                      <div className="flex items-center gap-2.5 mt-1">
                        <div className="flex gap-0.5">
                          {[...Array(5)].map((_, index) => (
                            <FaStar
                              key={index}
                              className={`w-3.5 h-3.5 ${
                                index < reviewItem.rating
                                  ? "text-clay-500 dark:text-clay-400"
                                  : "text-stone-300 dark:text-stone-600"
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-xs text-stone-500 dark:text-stone-400">
                          {new Date(reviewItem.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                    {authUser && authUser._id === reviewItem.userId && (
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          aria-label="Edit review"
                          onClick={() => handleEditClick(reviewItem)}
                          className="p-2 rounded-lg text-stone-600 dark:text-stone-300 hover:bg-parchment dark:hover:bg-umber"
                        >
                          <FaEdit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label="Delete review"
                          onClick={() => handleDeleteReview(reviewItem._id)}
                          className="p-2 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/15"
                        >
                          <FaTrash className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                  <p className="mt-3 text-sm sm:text-base text-stone-700 dark:text-stone-300 leading-relaxed">
                    {reviewItem.review}
                  </p>
                </div>
              ))
            ) : (
              <p className="py-10 text-center text-sm text-stone-500 dark:text-stone-400">
                No reviews yet. Be the first reader to leave a note.
              </p>
            )}
          </div>
        </section>

        {/* Related Books */}
        {relatedBooks.length > 0 && (
          <section className="mt-20 pt-14 border-t border-line dark:border-line-dark">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="eyebrow mb-2">Keep Exploring</p>
                <h2 className="font-display text-3xl font-medium text-ink dark:text-[#F4EFE8]">
                  You might also like
                </h2>
              </div>
              {book.category && (
                <Link
                  to={`/course?category=${encodeURIComponent(book.category)}`}
                  className="editorial-link whitespace-nowrap w-fit"
                >
                  More in {book.category} →
                </Link>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedBooks.map((item) => (
                <Cards key={item._id} item={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

export default Buy;
