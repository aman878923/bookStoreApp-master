import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { FaFilter, FaSearch, FaTimes } from "react-icons/fa";
import Cards from "./Cards";
import apiClient from "../api/client";

const FilterButton = ({ active, onClick, children }) => (
  <button
    type="button"
    onClick={onClick}
    className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 border ${
      active
        ? "bg-gradient-to-r from-pink-500 to-purple-600 text-white border-transparent shadow-md"
        : "bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-pink-400 hover:text-pink-600 dark:hover:text-pink-400"
    }`}
  >
    {children}
  </button>
);

const getAverageRating = (book) => {
  if (!Array.isArray(book.reviews) || book.reviews.length === 0) return 0;
  return (
    book.reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) /
    book.reviews.length
  );
};

function Course() {
  const [books, setBooks] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [priceRange, setPriceRange] = useState("all");
  const [sortBy, setSortBy] = useState("featured");
  const [localQuery, setLocalQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    const getBook = async () => {
      try {
        setIsLoading(true);
        const res = await apiClient.get("/book");
        setBooks(Array.isArray(res.data) ? res.data : []);
      } catch (error) {
        console.error("Error fetching books:", error);
      } finally {
        setIsLoading(false);
      }
    };
    getBook();
  }, []);

  const categories = useMemo(() => {
    const dynamic = Array.from(
      new Set(books.map((item) => item.category).filter(Boolean))
    );
    return ["all", ...dynamic];
  }, [books]);

  const filteredBooks = useMemo(() => {
    let result = [...books];

    const query = localQuery.trim().toLowerCase();
    if (query) {
      result = result.filter(
        (item) =>
          item.name?.toLowerCase().includes(query) ||
          item.title?.toLowerCase().includes(query) ||
          item.category?.toLowerCase().includes(query)
      );
    }

    if (selectedCategory !== "all") {
      result = result.filter((item) => item.category === selectedCategory);
    }

    if (priceRange !== "all") {
      switch (priceRange) {
        case "free":
          result = result.filter((item) => Number(item.price) === 0);
          break;
        case "0-10":
          result = result.filter((item) => item.price > 0 && item.price <= 10);
          break;
        case "11-20":
          result = result.filter((item) => item.price > 10 && item.price <= 20);
          break;
        case "21+":
          result = result.filter((item) => item.price > 20);
          break;
        default:
          break;
      }
    }

    switch (sortBy) {
      case "price_asc":
        result.sort((a, b) => Number(a.price) - Number(b.price));
        break;
      case "price_desc":
        result.sort((a, b) => Number(b.price) - Number(a.price));
        break;
      case "rating":
        result.sort((a, b) => getAverageRating(b) - getAverageRating(a));
        break;
      default:
        break;
    }

    return result;
  }, [books, localQuery, selectedCategory, priceRange, sortBy]);

  const hasActiveFilters =
    selectedCategory !== "all" ||
    priceRange !== "all" ||
    sortBy !== "featured" ||
    localQuery.trim().length > 0;

  const resetFilters = () => {
    setSelectedCategory("all");
    setPriceRange("all");
    setSortBy("featured");
    setLocalQuery("");
  };

  const priceRanges = [
    { value: "all", label: "All Prices" },
    { value: "free", label: "Free" },
    { value: "0-10", label: "$1 - $10" },
    { value: "11-20", label: "$11 - $20" },
    { value: "21+", label: "$21+" },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 pt-28 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center max-w-3xl mx-auto mb-10"
        >
          <h1 className="font-display text-4xl sm:text-5xl font-bold mb-4 bg-clip-text text-transparent bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500">
            Discover Your Next Favorite Book
          </h1>
          <p className="text-slate-600 dark:text-slate-300 text-base sm:text-lg leading-relaxed">
            Browse curated fiction, timeless classics, and free learning guides across every category.
          </p>
        </motion.div>

        {/* Search + Sort Bar */}
        <div className="flex flex-col md:flex-row gap-3 mb-5">
          <div className="relative flex-1">
            <FaSearch className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={localQuery}
              onChange={(e) => setLocalQuery(e.target.value)}
              placeholder="Filter by title, description, or category..."
              aria-label="Filter catalog"
              className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-pink-500/40"
            />
          </div>

          <div className="flex gap-3">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort books"
              className="px-4 py-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-pink-500/40"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>

            <button
              type="button"
              onClick={() => setShowFilters((prev) => !prev)}
              className="md:hidden inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-white"
            >
              {showFilters ? <FaTimes /> : <FaFilter />}
              <span>Filters</span>
            </button>
          </div>
        </div>

        {/* Filters Panel */}
        <div className={`${showFilters ? "block" : "hidden"} md:block mb-8`}>
          <div className="bg-white dark:bg-slate-800 p-6 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-700 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center gap-6">
              <div className="flex-1">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
                  Category
                </h2>
                <div className="flex flex-wrap gap-2">
                  {categories.map((category) => (
                    <FilterButton
                      key={category}
                      active={selectedCategory === category}
                      onClick={() => setSelectedCategory(category)}
                    >
                      {category === "all" ? "All Categories" : category}
                    </FilterButton>
                  ))}
                </div>
              </div>

              <div className="flex-1">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
                  Price Range
                </h2>
                <div className="flex flex-wrap gap-2">
                  {priceRanges.map((range) => (
                    <FilterButton
                      key={range.value}
                      active={priceRange === range.value}
                      onClick={() => setPriceRange(range.value)}
                    >
                      {range.label}
                    </FilterButton>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Results Meta */}
        {!isLoading && (
          <div className="flex items-center justify-between gap-4 mb-6">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Showing <span className="font-semibold text-slate-900 dark:text-white">{filteredBooks.length}</span>{" "}
              {filteredBooks.length === 1 ? "book" : "books"}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-sm font-medium text-pink-600 dark:text-pink-400 hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>
        )}

        {/* Results Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => (
              <div
                key={idx}
                className="h-[420px] rounded-2xl bg-slate-200/70 dark:bg-slate-800 animate-pulse"
              />
            ))}
          </div>
        ) : filteredBooks.length === 0 ? (
          <div className="text-center py-16 bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
              No matching books found
            </h2>
            <p className="text-slate-600 dark:text-slate-400 mb-6">
              Try adjusting your search or clearing active filters.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-6 py-2.5 bg-gradient-to-r from-pink-500 to-purple-600 text-white rounded-full text-sm font-semibold hover:opacity-95"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredBooks.map((item) => (
              <Cards key={item._id} item={item} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Course;
