import { useState } from "react";
import { Link } from "react-router-dom";
import apiClient from "../api/client";
import { useAuth } from "../context/AuthProvider";
import Cards from "./Cards";

export default function MoodSearch() {
  const { authUser } = useAuth();
  const [query, setQuery] = useState("");
  const [result, setResult] = useState(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const search = async (event) => {
    event.preventDefault();
    if (pending || !query.trim()) return;
    setPending(true);
    setError("");
    setResult(null);
    try {
      const { data } = await apiClient.post("/book/discover", { query: query.trim() }, { timeout: 16000 });
      setResult(data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Mood search is unavailable. Please try again.");
    } finally {
      setPending(false);
    }
  };

  if (!authUser) return <Link className="underline" to="/login" state={{ from: "/search" }}>Sign in to use mood search</Link>;

  return (
    <section className="space-y-5">
      <form className="flex flex-wrap items-end gap-3" onSubmit={search}>
        <label className="grow">
          Describe what you want to read
          <input className="input-editorial mt-1 w-full" placeholder="Short sci-fi under $20" value={query}
            onChange={(event) => setQuery(event.target.value)} maxLength={300} required disabled={pending} />
        </label>
        <button type="submit" className="btn-primary" disabled={pending || !query.trim()}>
          {pending ? "Searching…" : "Find books"}
        </button>
      </form>
      {error && <div role="alert"><p>{error}</p><Link className="underline" to={`/search?q=${encodeURIComponent(query.trim())}`}>Try regular search</Link></div>}
      {result && (
        <>
          <p role="status">
            {[
              result.criteria.category,
              result.criteria.maxPrice !== null && `Up to $${result.criteria.maxPrice.toFixed(2)}`,
              result.criteria.maxPages !== null && `Up to ${result.criteria.maxPages} pages`,
            ].filter(Boolean).join(" · ") || "Any category, price, or length"}
          </p>
          {result.criteria.keywords.length > 0 && <p className="text-sm">Keywords used for matching: {result.criteria.keywords.join(", ")}. Mood and plot details depend on the catalog descriptions.</p>}
          {result.books.length === 0 && <p>No books matched. Try a broader category or a higher budget.</p>}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {result.books.map((book) => <Cards key={book._id} item={book} />)}
          </div>
        </>
      )}
    </section>
  );
}
