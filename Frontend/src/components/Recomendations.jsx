import { useState, useEffect } from "react";
import apiClient from "../api/client";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthProvider";
import { handleBookImageError } from "../utils/bookCover";

const Recommendations = () => {
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const { authUser } = useAuth();

  useEffect(() => {
    const fetchRecommendations = async () => {
      if (!authUser) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const response = await apiClient.get(
          `/api/recommendations/${authUser._id}`
        );
        setRecommendations(response.data.recommendations || []);
      } catch (error) {
        console.error("Error fetching recommendations:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchRecommendations();
  }, [authUser]);

  return (
    <section className="py-16 bg-slate-50 dark:bg-slate-900/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="rounded-2xl bg-slate-200/70 dark:bg-slate-800 h-[340px] animate-pulse"
              />
            ))}
          </div>
        ) : !authUser ? (
          <div className="p-10 text-center bg-gradient-to-br from-pink-50 via-white to-purple-50 dark:from-slate-800 dark:via-slate-800/90 dark:to-purple-950/40 rounded-3xl border border-pink-100 dark:border-slate-700 shadow-sm max-w-3xl mx-auto">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
              Personalized Recommendations
            </h2>
            <p className="text-slate-600 dark:text-slate-300 mb-6">
              Sign in to discover books tailored to your reading tastes, cart history, and reviews.
            </p>
            <Link
              to="/login"
              className="inline-block px-7 py-3 bg-gradient-to-r from-pink-500 to-purple-600 text-white font-semibold rounded-full hover:opacity-95 transition-opacity shadow-md"
            >
              Sign In to Personalize
            </Link>
          </div>
        ) : recommendations.length === 0 ? (
          <div className="p-10 text-center bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-sm max-w-3xl mx-auto">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-12 w-12 mx-auto mb-4 text-pink-500"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.8}
                d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
              />
            </svg>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
              No Recommendations Yet
            </h2>
            <p className="text-slate-600 dark:text-slate-300 mb-6">
              Browse our catalog so we can learn the genres you enjoy most.
            </p>
            <Link
              to="/course"
              className="inline-block px-7 py-3 bg-gradient-to-r from-pink-500 to-purple-600 text-white font-semibold rounded-full hover:opacity-95 transition-opacity shadow-md"
            >
              Explore Books
            </Link>
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-800/80 rounded-3xl border border-slate-200 dark:border-slate-700 p-6 sm:p-8 shadow-sm">
            <div className="flex items-center justify-between gap-4 mb-8 pb-4 border-b border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-r from-pink-500 to-purple-600 rounded-xl flex items-center justify-center shrink-0">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5 text-white"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 2a1 1 0 011 1v1.323l3.954 1.582 1.599-.8a1 1 0 01.894 1.79l-1.233.616 1.738 5.42a1 1 0 01-.285 1.05A3.989 3.989 0 0115 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.715-5.349L11 6.477V16h2a1 1 0 110 2H7a1 1 0 110-2h2V6.477L6.237 7.582l1.715 5.349a1 1 0 01-.285 1.05A3.989 3.989 0 015 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.738-5.42-1.233-.617a1 1 0 01.894-1.788l1.599.799L9 4.323V3a1 1 0 011-1z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                    Recommended for You
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Hand-picked from your reading activity
                  </p>
                </div>
              </div>
              <Link
                to="/course"
                className="text-sm font-semibold text-pink-600 dark:text-pink-400 hover:underline whitespace-nowrap"
              >
                Browse all →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-6">
              {recommendations.map((book) => (
                <div
                  key={book._id}
                  className="bg-slate-50 dark:bg-slate-900 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 hover:border-pink-400 dark:hover:border-pink-500 shadow-sm hover:shadow-lg transition-all duration-300 flex flex-col group"
                >
                  <div className="relative h-52 overflow-hidden bg-slate-200 dark:bg-slate-800">
                    <img
                      src={book.image}
                      alt={book.name || book.title}
                      onError={handleBookImageError}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <span className="absolute top-3 right-3 bg-white/95 dark:bg-slate-900/90 px-2.5 py-1 rounded-full text-xs font-bold shadow text-pink-600 dark:text-pink-400">
                      {Number(book.price) === 0 ? "Free" : `$${book.price}`}
                    </span>
                  </div>
                  <div className="p-4 flex flex-col flex-1">
                    <h3 className="font-bold text-slate-900 dark:text-white mb-1 line-clamp-1 text-base">
                      {book.name || book.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 line-clamp-1">
                      {book.category || book.title}
                    </p>
                    <Link
                      to={`/buy/${book._id}`}
                      className="mt-auto w-full block text-center px-4 py-2 bg-gradient-to-r from-pink-500 to-purple-600 text-white text-sm font-medium rounded-xl hover:opacity-95 transition-opacity"
                    >
                      View Book
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default Recommendations;
