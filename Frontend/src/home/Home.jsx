import React, { useState } from "react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import Banner from "../components/Banner";
import FeaturedBooks from "../components/FeaturedBooks";
import Footer from "../components/Footer";
import Recommendations from "../components/Recomendations";
import apiClient from "../api/client";

const EDITORIAL_STATS = [
  { value: "10,000+", label: "Curated titles across fiction & tech" },
  { value: "50,000+", label: "Readers discovering their next book" },
  { value: "100,000+", label: "Chapters read and reviewed" },
];

const EditorialStats = () => (
  <section className="py-16 bg-paper dark:bg-espresso border-b border-line dark:border-line-dark">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-0 md:divide-x divide-line dark:divide-line-dark">
        {EDITORIAL_STATS.map((stat, idx) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45, delay: idx * 0.06 }}
            className="md:px-10 first:md:pl-0 last:md:pr-0 text-center md:text-left"
          >
            <p className="font-display text-4xl font-medium text-ink dark:text-[#F4EFE8] tabular-nums">
              {stat.value}
            </p>
            <p className="text-sm text-stone-600 dark:text-stone-400 mt-1.5">
              {stat.label}
            </p>
          </motion.div>
        ))}
      </div>
    </div>
  </section>
);

const NewsletterSection = () => {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      toast.error("Please enter a valid email address");
      return;
    }

    try {
      setSubmitting(true);
      await apiClient.post("/contact/welcome-email", { email: trimmed });
      toast.success("Subscribed! Check your inbox for our welcome note.");
      setEmail("");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to subscribe");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="py-20 bg-parchment/75 dark:bg-umber border-y border-line dark:border-line-dark">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <p className="eyebrow mb-3">The Sunday Reading List</p>
        <h2 className="font-display text-3xl sm:text-4xl font-medium text-ink dark:text-[#F4EFE8] mb-4">
          New releases &amp; quiet recommendations.
        </h2>
        <p className="text-stone-600 dark:text-stone-400 text-base mb-8 max-w-xl mx-auto leading-relaxed">
          Receive occasional dispatches featuring curated print releases, reading notes, and seasonal offers—never clutter.
        </p>
        <form
          onSubmit={handleSubscribe}
          className="flex flex-col sm:flex-row gap-3 max-w-lg mx-auto"
        >
          <input
            type="email"
            aria-label="Newsletter email address"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input-editorial !rounded-full flex-1 !py-3 !px-5"
            required
          />
          <button
            type="submit"
            disabled={submitting}
            className="btn-primary !px-8 !py-3 shrink-0"
          >
            {submitting ? "Subscribing..." : "Subscribe"}
          </button>
        </form>
      </div>
    </section>
  );
};

function Home() {
  return (
    <div className="min-h-screen bg-paper dark:bg-espresso">
      <Banner />
      <EditorialStats />
      <FeaturedBooks />
      <NewsletterSection />
      <Recommendations />
      <Footer />
    </div>
  );
}

export default Home;
