import React from "react";
import { Link, useLocation } from "react-router-dom";
import { FaSearch } from "react-icons/fa";
import Cards from "./Cards";
import Footer from "./Footer";

function SearchResults() {
  const location = useLocation();
  const { results = [], searchTerm = "" } = location.state || {};

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-900">
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-16">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <Link
              to="/course"
              className="text-sm font-medium text-pink-600 dark:text-pink-400 hover:underline inline-block mb-2"
            >
              ← Back to Books
            </Link>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
              Search Results{searchTerm ? ` for “${searchTerm}”` : ""}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              {results.length} {results.length === 1 ? "book" : "books"} found
            </p>
          </div>
        </div>

        {!results || results.length === 0 ? (
          <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-12 text-center shadow-sm">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-pink-50 dark:bg-pink-500/10 flex items-center justify-center text-pink-500">
              <FaSearch className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
              No books matched your search
            </h2>
            <p className="text-slate-600 dark:text-slate-400 mb-6">
              Try a shorter keyword or browse our full collection by category.
            </p>
            <Link
              to="/course"
              className="inline-block px-7 py-3 bg-gradient-to-r from-pink-500 to-purple-600 text-white rounded-full text-sm font-semibold hover:opacity-95 transition-opacity"
            >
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
