import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import Slider from "react-slick";
import apiClient from "../api/client";
import Cards from "./Cards";

function FeaturedBooks() {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const getBooks = async () => {
      try {
        setLoading(true);
        setError(false);
        const res = await apiClient.get("/book?limit=8");
        const data = Array.isArray(res.data) ? res.data : [];
        setBooks(data);
      } catch (err) {
        console.error("Error fetching featured books:", err);
        setError(true);
      } finally {
        setLoading(false);
      }
    };
    getBooks();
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
    <section className="py-20 bg-paper dark:bg-espresso">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div>
            <p className="eyebrow mb-2.5">Curated Shelf</p>
            <h2 className="font-display text-3xl sm:text-4xl font-medium text-ink dark:text-[#F4EFE8]">
              Featured Editions
            </h2>
            <p className="text-stone-600 dark:text-stone-400 mt-2.5 max-w-xl text-sm sm:text-base leading-relaxed">
              Enduring novels, modern classics, and essential technical handbooks shipped straight to your door.
            </p>
          </div>
          <Link to="/course" className="editorial-link whitespace-nowrap w-fit">
            View all books →
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="rounded-2xl bg-parchment/80 dark:bg-umber h-[440px] animate-pulse border border-line dark:border-line-dark"
              />
            ))}
          </div>
        ) : error ? (
          <div className="surface-card p-10 text-center">
            <p className="text-stone-600 dark:text-stone-400 text-sm">
              Unable to load featured books right now. Please try again later.
            </p>
          </div>
        ) : books.length === 0 ? (
          <div className="surface-card p-10 text-center">
            <p className="text-stone-600 dark:text-stone-400 text-sm">
              No books available yet. Check back soon.
            </p>
          </div>
        ) : (
          <div className="pb-10 px-2">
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

export default FeaturedBooks;
