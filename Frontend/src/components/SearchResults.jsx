import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { FaSearch } from "react-icons/fa";
import apiClient from "../api/client";
import Cards from "./Cards";
import Footer from "./Footer";
import MoodSearch from "./MoodSearch";

const PAGE_SIZE = 12;

function SearchResults() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = (searchParams.get("q") || "").trim();
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const moodMode = searchParams.get("mode") === "mood";

  const [results, setResults] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!query || moodMode) {
      setResults([]);
      setTotalCount(0);
      setTotalPages(1);
      setLoading(false);
      setError("");
      return;
    }

    let cancelled = false;
    const fetchResults = async () => {
      try {
        setLoading(true);
        setError("");
        const response = await apiClient.get("/book/search", {
          params: { q: query, page, limit: PAGE_SIZE },
        });
        if (cancelled) return;
        const items = Array.isArray(response.data) ? response.data : [];
        const headerTotal = Number(response.headers?.["x-total-count"]);
        const headerPages = Number(response.headers?.["x-total-pages"]);
        setResults(items);
        setTotalCount(Number.isFinite(headerTotal) ? headerTotal : items.length);
        setTotalPages(Number.isFinite(headerPages) && headerPages >= 1 ? headerPages : 1);
      } catch (err) {
        if (cancelled) return;
        console.error("Search fetch error:", err);
        setResults([]);
        setTotalCount(0);
        setTotalPages(1);
        setError(err.response?.data?.message || "Unable to search books right now.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchResults();
    return () => {
      cancelled = true;
    };
  }, [query, page, moodMode]);

  const goToPage = (nextPage) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("page", String(nextPage));
    setSearchParams(nextParams);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen flex flex-col bg-paper dark:bg-espresso">
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-20">
        <div className="mb-10 pb-6 border-b border-line dark:border-line-dark">
          <Link
            to="/course"
            className="text-sm font-medium text-clay-600 dark:text-clay-400 hover:underline inline-block mb-3"
          >
            ← Back to Catalog
          </Link>
          <h1 className="font-display text-3xl sm:text-4xl font-medium text-ink dark:text-[#F4EFE8]">
            {moodMode ? "Mood search" : query ? `Search results for “${query}”` : "Search the catalog"}
          </h1>
          <Link className="underline text-sm" to={moodMode ? "/search" : "/search?mode=mood"}>
            {moodMode ? "Regular search" : "Ask in your own words"}
          </Link>
          {!moodMode && !loading && query && (
            <p className="text-sm text-stone-600 dark:text-stone-400 mt-1.5 tabular-nums">
              {totalCount} {totalCount === 1 ? "book" : "books"} found
              {totalPages > 1 ? ` · Page ${page} of ${totalPages}` : ""}
            </p>
          )}
        </div>

        {moodMode ? <MoodSearch /> : loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-[430px] rounded-2xl bg-parchment/80 dark:bg-umber animate-pulse border border-line dark:border-line-dark"
              />
            ))}
          </div>
        ) : error ? (
          <div className="surface-card p-10 text-center max-w-xl mx-auto space-y-4">
            <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            <Link to="/course" className="btn-primary">
              Browse Catalog
            </Link>
          </div>
        ) : !query || results.length === 0 ? (
          <div className="surface-card p-12 text-center max-w-xl mx-auto">
            <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-parchment dark:bg-umber-soft flex items-center justify-center text-clay-500 dark:text-clay-400">
              <FaSearch className="w-5 h-5" />
            </div>
            <h2 className="font-display text-2xl font-medium text-ink dark:text-[#F4EFE8] mb-2">
              {query ? "No books matched your search" : "Enter a title, author, or ISBN"}
            </h2>
            <p className="text-sm text-stone-600 dark:text-stone-400 mb-6">
              {query
                ? "Try a shorter keyword or browse the full collection by category."
                : "Use the search bar above to find books across our catalog."}
            </p>
            <Link to="/course" className="btn-primary">
              Browse All Books
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {results.map((book) => (
                <Cards key={book._id} item={book} />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="mt-12 flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => goToPage(page - 1)}
                  className="btn-secondary !py-2 !px-5 !text-xs"
                >
                  Previous
                </button>
                <span className="text-xs font-medium text-stone-600 dark:text-stone-400 tabular-nums">
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => goToPage(page + 1)}
                  className="btn-secondary !py-2 !px-5 !text-xs"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
      <Footer />
    </div>
  );
}

export default SearchResults;
