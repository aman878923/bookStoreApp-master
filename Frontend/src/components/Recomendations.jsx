import { useState, useEffect } from "react";
import apiClient from "../api/client";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthProvider";
import Cards from "./Cards";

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
    <section className="py-20 bg-paper dark:bg-espresso">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="rounded-2xl bg-parchment/80 dark:bg-umber h-[420px] animate-pulse border border-line dark:border-line-dark"
              />
            ))}
          </div>
        ) : !authUser ? (
          <div className="surface-card p-10 sm:p-14 text-center max-w-3xl mx-auto">
            <p className="eyebrow mb-3">Tailored to Your Shelf</p>
            <h2 className="font-display text-3xl font-medium text-ink dark:text-[#F4EFE8] mb-3">
              Personalized Recommendations
            </h2>
            <p className="text-stone-600 dark:text-stone-400 mb-7 max-w-lg mx-auto text-sm sm:text-base leading-relaxed">
              Sign in to receive thoughtful picks shaped by the books you save, review, and read.
            </p>
            <Link to="/login" className="btn-primary !px-8">
              Sign in to personalize
            </Link>
          </div>
        ) : recommendations.length === 0 ? (
          <div className="surface-card p-10 sm:p-14 text-center max-w-3xl mx-auto">
            <p className="eyebrow mb-3">Getting to Know Your Taste</p>
            <h2 className="font-display text-3xl font-medium text-ink dark:text-[#F4EFE8] mb-3">
              No Recommendations Yet
            </h2>
            <p className="text-stone-600 dark:text-stone-400 mb-7 max-w-lg mx-auto text-sm sm:text-base leading-relaxed">
              Browse the catalog or save a few favorites to your wishlist so we can curate titles for you.
            </p>
            <Link to="/course" className="btn-primary !px-8">
              Explore Catalog
            </Link>
          </div>
        ) : (
          <div>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="eyebrow mb-2.5">Curated For You</p>
                <h2 className="font-display text-3xl sm:text-4xl font-medium text-ink dark:text-[#F4EFE8]">
                  Recommended Reading
                </h2>
                <p className="text-stone-600 dark:text-stone-400 mt-2 text-sm sm:text-base">
                  Selected from your browsing history, wishlist, and reviews.
                </p>
              </div>
              <Link to="/course" className="editorial-link whitespace-nowrap w-fit">
                Browse full catalog →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {recommendations.slice(0, 8).map((book) => (
                <Cards key={book._id} item={book} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default Recommendations;
