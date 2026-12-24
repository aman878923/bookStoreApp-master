import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { FaArrowRight } from "react-icons/fa";
import apiClient from "../api/client";

function Banner() {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleGetStarted = async (e) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      toast.error("Please enter your email");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      toast.error("Please enter a valid email address");
      return;
    }

    setIsLoading(true);
    try {
      await apiClient.post("/contact/welcome-email", { email: trimmed });
      navigate("/signup", { state: { email: trimmed } });
      toast.success("Welcome note sent! Check your inbox.");
    } catch (error) {
      console.error("Error:", error);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="relative bg-paper dark:bg-espresso pt-28 pb-20 lg:pt-36 lg:pb-28 border-b border-line dark:border-line-dark">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Editorial Copy */}
          <div className="lg:col-span-6 space-y-7">
            <p className="eyebrow">Independent Online Bookshop</p>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.75rem] font-medium text-ink dark:text-[#F4EFE8] leading-[1.08] tracking-[-0.025em]">
              Stories worth keeping on your shelf.
            </h1>

            <p className="text-stone-600 dark:text-stone-400 text-base sm:text-lg leading-relaxed max-w-xl">
              Discover literary fiction, enduring classics, and essential technical handbooks—thoughtfully shipped with personalized picks and a live reading assistant.
            </p>

            <form onSubmit={handleGetStarted} className="max-w-md space-y-3 pt-1">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="email"
                  aria-label="Email address"
                  placeholder="Enter your email to begin"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-editorial !rounded-full flex-1 !py-3 !px-5"
                />
                <button
                  type="submit"
                  disabled={isLoading}
                  className="btn-accent !px-7 !py-3 shrink-0"
                >
                  {isLoading ? "Sending..." : "Get Started"}
                </button>
              </div>
            </form>

            <div className="flex flex-wrap items-center gap-6 pt-2">
              <Link
                to="/course"
                className="inline-flex items-center gap-2 editorial-link"
              >
                <span>Browse the full catalog</span>
                <FaArrowRight className="w-3 h-3" />
              </Link>
              <Link
                to="/about"
                className="text-sm font-medium text-stone-500 dark:text-stone-400 hover:text-ink dark:hover:text-[#F4EFE8] transition-colors"
              >
                Our story
              </Link>
            </div>
          </div>

          {/* Editorial Hero Photograph */}
          <div className="lg:col-span-6">
            <div className="relative rounded-2xl overflow-hidden border border-line dark:border-line-dark shadow-lift dark:shadow-dark-lift bg-parchment dark:bg-umber">
              <img
                src="/hero-books.jpg"
                alt="Curated stack of linen-bound books beside an espresso cup in warm morning light"
                className="w-full h-auto aspect-[4/3] object-cover"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Banner;