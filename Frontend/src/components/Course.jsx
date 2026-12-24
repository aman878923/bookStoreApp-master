import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FaFilter, FaSearch, FaTimes } from "react-icons/fa";
import Cards from "./Cards";
import apiClient from "../api/client";

const PAGE_SIZE = 12;

const PRICE_RANGES = [
  { value: "all", label: "All Prices", min: undefined, max: undefined },
  { value: "under-12", label: "Under $12", min: undefined, max: 12 },
  { value: "12-20", label: "$12 – $20", min: 12, max: 20 },
  { value: "21+", label: "$21+", min: 21, max: undefined },
];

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

function Course() {
  const [searchParams, setSearchParams] = useSearchParams();

  const selectedCategory = searchParams.get("category") || "all";
  const priceRange = searchParams.get("price") || "all";
  const inStockOnly = searchParams.get("inStock") === "true";
  const sortBy = searchParams.get("sort") || "featured";
  const urlQuery = searchParams.get("q") || "";
  const page = Math.max(1, Number(searchParams.get("page") || 1));

  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState(["all"]);
  const [localQuery, setLocalQuery] = useState(urlQuery);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  const updateParams = (updates, { resetPage = true } = {}) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (value === undefined || value === null || value === "" || value === "all" || value === false) {
        next.delete(key);
      } else {
        next.set(key, String(value));
      }
    });
    if (resetPage) next.delete("page");
    setSearchParams(next);
  };

  // Sync local search input with external URL changes
  useEffect(() => {
    setLocalQuery(urlQuery);
  }, [urlQuery]);

  // Debounce local search input into URL param
  useEffect(() => {
    const timer = setTimeout(() => {
      if (localQuery.trim() !== urlQuery.trim()) {
        updateParams({ q: localQuery.trim() });
      }
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [localQuery]);

  // Load distinct categories once
  useEffect(() => {
    const loadCategories = async () => {
      try {
        const { data } = await apiClient.get("/book/categories");
        if (Array.isArray(data?.categories)) {
          setCategories(["all", ...data.categories]);
        }
      } catch (error) {
        console.error("Error fetching categories:", error);
      }
    };
    loadCategories();
  }, []);

  // Fetch filtered, sorted, paginated books from server
  useEffect(() => {
    let cancelled = false;
    const fetchBooks = async () => {
      try {
        setIsLoading(true);
        const rangeObj = PRICE_RANGES.find((r) => r.value === priceRange) || PRICE_RANGES[0];
        const params = {
          page,
          limit: PAGE_SIZE,
          sort: sortBy,
        };
        if (urlQuery.trim()) params.q = urlQuery.trim();
        if (selectedCategory !== "all") params.category = selectedCategory;
        if (rangeObj.min !== undefined) params.minPrice = rangeObj.min;
        if (rangeObj.max !== undefined) params.maxPrice = rangeObj.max;
        if (inStockOnly) params.inStock = "true";

        const res = await apiClient.get("/book", { params });
        if (cancelled) return;
        const items = Array.isArray(res.data) ? res.data : [];
        const headerTotal = Number(res.headers?.["x-total-count"]);
        const headerPages = Number(res.headers?.["x-total-pages"]);
        setBooks(items);
        setTotalCount(Number.isFinite(headerTotal) ? headerTotal : items.length);
        setTotalPages(Number.isFinite(headerPages) && headerPages >= 1 ? headerPages : 1);
      } catch (error) {
        if (!cancelled) {
          console.error("Error fetching books:", error);
          setBooks([]);
          setTotalCount(0);
          setTotalPages(1);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    fetchBooks();
    return () => {
      cancelled = true;
    };
  }, [urlQuery, selectedCategory, priceRange, inStockOnly, sortBy, page]);

  const hasActiveFilters =
    selectedCategory !== "all" ||
    priceRange !== "all" ||
    inStockOnly ||
    sortBy !== "featured" ||
    urlQuery.trim().length > 0;

  const resetFilters = () => {
    setLocalQuery("");
    setSearchParams(new URLSearchParams());
  };

  const goToPage = (nextPage) => {
    updateParams({ page: nextPage <= 1 ? null : nextPage }, { resetPage: false });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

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
              placeholder="Search by title, author, ISBN, or category..."
              aria-label="Filter catalog"
              className="input-editorial !pl-11 !rounded-full"
            />
          </div>

          <div className="flex gap-3">
            <select
              value={sortBy}
              onChange={(e) =>
                updateParams({ sort: e.target.value === "featured" ? null : e.target.value })
              }
              aria-label="Sort books"
              className="input-editorial !w-auto !rounded-full !pr-8 cursor-pointer"
            >
              <option value="featured">Sort: Featured</option>
              <option value="newest">Newest Arrivals</option>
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
                    onClick={() => updateParams({ category })}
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
                  {PRICE_RANGES.map((range) => (
                    <FilterChip
                      key={range.value}
                      active={priceRange === range.value}
                      onClick={() => updateParams({ price: range.value })}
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
                  onChange={(e) => updateParams({ inStock: e.target.checked })}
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
                {books.length}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-ink dark:text-[#F4EFE8]">
                {totalCount}
              </span>{" "}
              {totalCount === 1 ? "book" : "books"}
              {totalPages > 1 ? ` · Page ${page} of ${totalPages}` : ""}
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
        ) : books.length === 0 ? (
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
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {books.map((item) => (
                <Cards key={item._id} item={item} />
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
    </div>
  );
}

export default Course;
