import React from "react";
import { Link, useLocation } from "react-router-dom";
import { FaSearch } from "react-icons/fa";
import Cards from "./Cards";
import Footer from "./Footer";

function SearchResults() {
  const location = useLocation();
  const { results = [], searchTerm = "" } = location.state || {};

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
            Search Results{searchTerm ? ` for “${searchTerm}”` : ""}
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400 mt-1.5 tabular-nums">
            {results.length} {results.length === 1 ? "book" : "books"} found
          </p>
        </div>

        {!results || results.length === 0 ? (
          <div className="surface-card p-12 text-center max-w-xl mx-auto">
            <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-parchment dark:bg-umber-soft flex items-center justify-center text-clay-500 dark:text-clay-400">
              <FaSearch className="w-5 h-5" />
            </div>
            <h2 className="font-display text-2xl font-medium text-ink dark:text-[#F4EFE8] mb-2">
              No books matched your search
            </h2>
            <p className="text-sm text-stone-600 dark:text-stone-400 mb-6">
              Try a shorter keyword or browse the full collection by category.
            </p>
            <Link to="/course" className="btn-primary">
              Browse All Books
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {results.map((book) => (
              <Cards key={book._id} item={book} />
            ))}
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
}

export default SearchResults;
