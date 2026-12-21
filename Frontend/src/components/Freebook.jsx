import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import Slider from "react-slick";
import apiClient from "../api/client";
import Cards from "./Cards";

function Freebook() {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const getBook = async () => {
      try {
        setLoading(true);
        setError(false);
        const res = await apiClient.get("/book");
        const data = (res.data || []).filter((item) => item.category === "Free");
        setBooks(data);
      } catch (err) {
        console.error("Error fetching free books:", err);
        setError(true);
      } finally {
        setLoading(false);
      }
    };
    getBook();
  }, []);

  const settings = {
    dots: true,
    infinite: books.length > 3,
    speed: 500,
    slidesToShow: Math.min(3, Math.max(1, books.length)),
    slidesToScroll: 1,
    initialSlide: 0,
    responsive: [
      {
        breakpoint: 1024,
        settings: {
          slidesToShow: Math.min(2, Math.max(1, books.length)),
          slidesToScroll: 1,
          dots: true,
        },
      },
      {
        breakpoint: 640,
        settings: {
          slidesToShow: 1,
          slidesToScroll: 1,
        },
      },
    ],
  };

  return (
    <section className="py-16 bg-white dark:bg-slate-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span className="inline-block text-xs font-semibold uppercase tracking-wider text-pink-600 dark:text-pink-400 bg-pink-50 dark:bg-pink-500/10 px-3 py-1 rounded-full mb-3">
              Start for Free
            </span>
            <h2 className="text-3xl font-bold text-slate-900 dark:text-white">
              Free Books &amp; Guides
            </h2>
            <p className="text-slate-600 dark:text-slate-400 mt-2 max-w-xl">
              Explore foundational programming and learning titles available at zero cost — jump right in and start building your reading habit.
            </p>
          </div>
          <Link
            to="/course"
            className="text-sm font-semibold text-pink-600 dark:text-pink-400 hover:text-pink-700 dark:hover:text-pink-300 transition-colors whitespace-nowrap"
          >
            View all books →
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="rounded-2xl bg-slate-100 dark:bg-slate-800 h-[420px] animate-pulse border border-slate-200 dark:border-slate-700"
              />
            ))}
          </div>
        ) : error ? (
          <div className="p-8 text-center rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <p className="text-slate-600 dark:text-slate-300">
              Unable to load free books right now. Please try again later.
            </p>
          </div>
        ) : books.length === 0 ? (
          <div className="p-8 text-center rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <p className="text-slate-600 dark:text-slate-300">
              No free books available yet. Check back soon!
            </p>
          </div>
        ) : (
          <div className="pb-8">
            <Slider {...settings}>
              {books.map((item) => (
                <div key={item._id || item.id} className="px-3 py-2">
                  <Cards item={item} />
                </div>
              ))}
            </Slider>
          </div>
        )}
      </div>
    </section>
  );
}

export default Freebook;
