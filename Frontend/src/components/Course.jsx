import React, { useEffect, useMemo, useState } from "react";
import { FaFilter, FaSearch, FaTimes } from "react-icons/fa";
import Cards from "./Cards";
import apiClient from "../api/client";

const FilterChip = ({ active, onClick, children }) => (
  <button
    type="button"
    onClick={onClick}
    className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-colors border ${
      active
        ? "bg-ink text-paper border-ink dark:bg-[#F4EFE8] dark:text-espresso dark:border-[#F4EFE8]"
        : "bg-transparent text-stone-600 dark:text-stone-300 border-line dark:border-[#38322C] hover:border-ink dark:hover:border-stone-400"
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
  const [inStockOnly, setInStockOnly] = useState(false);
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
          item.author?.toLowerCase().includes(query) ||
          item.isbn?.toLowerCase().includes(query) ||
          item.title?.toLowerCase().includes(query) ||
          item.category?.toLowerCase().includes(query)
      );
    }

    if (selectedCategory !== "all") {
      result = result.filter((item) => item.category === selectedCategory);
    }

    if (inStockOnly) {
      result = result.filter(
        (item) => item.stock === undefined || item.stock === null || Number(item.stock) > 0
      );
    }

    if (priceRange !== "all") {
      switch (priceRange) {
        case "under-12":
          result = result.filter((item) => Number(item.price) <= 12);
          break;
        case "12-20":
          result = result.filter((item) => item.price > 12 && item.price <= 20);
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
  }, [books, localQuery, selectedCategory, priceRange, inStockOnly, sortBy]);

  const hasActiveFilters =
    selectedCategory !== "all" ||
    priceRange !== "all" ||
    inStockOnly ||
    sortBy !== "featured" ||
    localQuery.trim().length > 0;

  const resetFilters = () => {
    setSelectedCategory("all");
    setPriceRange("all");
    setInStockOnly(false);
    setSortBy("featured");
    setLocalQuery("");
  };

  const priceRanges = [
    { value: "all", label: "All Prices" },
    { value: "under-12", label: "Under $12" },
    { value: "12-20", label: "$12 – $20" },
    { value: "21+", label: "$21+" },
  ];

  return (
    <div className="min-h-screen bg-paper dark:bg-espresso pt-28 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <p className="eyebrow mb-2.5">The Print Collection</p>
          <h1 className="font-display text-4xl sm:text-5xl font-medium text-ink dark:text-[#F4EFE8] leading-tight">
            Browse the catalog
          </h1>
          <p className="text-stone-600 dark:text-stone-400 text-base mt-3 leading-relaxed">
            Literary fiction, enduring classics, science fiction, and technical handbooks—filter by genre, price, availability, or rating.
          </p>
        </div>

        {/* Search + Sort Bar */}
        <div className="flex flex-col md:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <FaSearch className="w-3.5 h-3.5 text-stone-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={localQuery}
              onChange={(e) => setLocalQuery(e.target.value)}
              placeholder="Filter by title, author, ISBN, or category..."
              aria-label="Filter catalog"
              className="input-editorial !pl-11 !rounded-full"
            />
          </div>

          <div className="flex gap-3">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort books"
              className="input-editorial !w-auto !rounded-full !pr-8 cursor-pointer"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>

            <button
              type="button"
              onClick={() => setShowFilters((prev) => !prev)}
              className="md:hidden btn-secondary !py-2.5 !px-4"
            >
              {showFilters ? <FaTimes className="w-3.5 h-3.5" /> : <FaFilter className="w-3.5 h-3.5" />}
              <span>Filters</span>
            </button>
          </div>
        </div>

        {/* Filters Panel */}
        <div className={`${showFilters ? "block" : "hidden"} md:block mb-10`}>
          <div className="py-5 border-y border-line dark:border-line-dark flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-stone-500 dark:text-stone-400 mb-3">
                Category
              </h2>
              <div className="flex flex-wrap gap-2">
                {categories.map((category) => (
                  <FilterChip
                    key={category}
                    active={selectedCategory === category}
                    onClick={() => setSelectedCategory(category)}
                  >
                    {category === "all" ? "All Categories" : category}
                  </FilterChip>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-end gap-6">
              <div>
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-stone-500 dark:text-stone-400 mb-3">
                  Price
                </h2>
                <div className="flex flex-wrap gap-2">
                  {priceRanges.map((range) => (
                    <FilterChip
                      key={range.value}
                      active={priceRange === range.value}
                      onClick={() => setPriceRange(range.value)}
                    >
                      {range.label}
                    </FilterChip>
                  ))}
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-stone-600 dark:text-stone-300 cursor-pointer pb-1.5">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                  className="checkbox checkbox-xs rounded border-stone-400 checked:bg-clay-500 checked:border-clay-500"
                />
                <span>In stock only</span>
              </label>
            </div>
          </div>
        </div>

        {/* Results Meta */}
        {!isLoading && (
          <div className="flex items-center justify-between gap-4 mb-6">
            <p className="text-sm text-stone-600 dark:text-stone-400 tabular-nums">
              Showing{" "}
              <span className="font-semibold text-ink dark:text-[#F4EFE8]">
                {filteredBooks.length}
              </span>{" "}
              {filteredBooks.length === 1 ? "book" : "books"}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-sm font-medium text-clay-600 dark:text-clay-400 hover:underline"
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
                className="h-[430px] rounded-2xl bg-parchment/80 dark:bg-umber animate-pulse border border-line dark:border-line-dark"
              />
            ))}
          </div>
        ) : filteredBooks.length === 0 ? (
          <div className="surface-card text-center py-16 px-6">
            <h2 className="font-display text-2xl font-medium text-ink dark:text-[#F4EFE8] mb-2">
              No matching books found
            </h2>
            <p className="text-stone-600 dark:text-stone-400 text-sm mb-6">
              Try adjusting your search or clearing the active filters.
            </p>
            <button type="button" onClick={resetFilters} className="btn-primary">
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
