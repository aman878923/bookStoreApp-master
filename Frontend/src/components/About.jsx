import React from "react";
import { Link } from "react-router-dom";
import Footer from "./Footer";

const STATS = [
  { value: "10K+", label: "Books Curated" },
  { value: "50K+", label: "Active Readers" },
  { value: "99%", label: "Satisfaction" },
  { value: "100+", label: "Countries Reached" },
];

const PILLARS = [
  {
    number: "01",
    title: "Curated Selection",
    description:
      "Every shelf balances enduring literary classics with practical, zero-cost learning guides chosen for lasting value.",
  },
  {
    number: "02",
    title: "Thoughtful Discovery",
    description:
      "Wishlist saves, reviews, and our catalog-aware AI assistant help you find your next book without noisy algorithms.",
  },
  {
    number: "03",
    title: "Simple Ordering",
    description:
      "A clear, honest checkout flow paired with real-time order updates from confirmation through delivery.",
  },
];

const TEAM = [
  { name: "John Doe", role: "Founder & Editor", initials: "JD" },
  { name: "Jane Smith", role: "Head of Operations", initials: "JS" },
  { name: "Mike Johnson", role: "Chief Curator", initials: "MJ" },
];

function About() {
  return (
    <div className="min-h-screen flex flex-col bg-paper dark:bg-espresso">
      <div className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-20 space-y-20">
        {/* Intro */}
        <div className="max-w-3xl">
          <p className="eyebrow mb-3">About bookWonder</p>
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-medium text-ink dark:text-[#F4EFE8] leading-[1.08] mb-6">
            Built for readers who still love a quiet bookshop.
          </h1>
          <p className="text-stone-600 dark:text-stone-400 text-lg leading-relaxed">
            bookWonder brings together curated fiction, dystopian classics, and open technical guides in a calm, modern storefront—designed to let books take center stage.
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 py-10 border-y border-line dark:border-line-dark">
          {STATS.map((stat) => (
            <div key={stat.label}>
              <p className="font-display text-4xl font-medium text-ink dark:text-[#F4EFE8] tabular-nums">
                {stat.value}
              </p>
              <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
                {stat.label}
              </p>
            </div>
          ))}
        </div>

        {/* Pillars */}
        <div className="grid md:grid-cols-3 gap-10">
          {PILLARS.map((pillar) => (
            <div key={pillar.number} className="space-y-3">
              <span className="font-display text-sm font-medium text-clay-500 dark:text-clay-400">
                {pillar.number}
              </span>
              <h2 className="font-display text-2xl font-medium text-ink dark:text-[#F4EFE8]">
                {pillar.title}
              </h2>
              <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                {pillar.description}
              </p>
            </div>
          ))}
        </div>

        {/* Team */}
        <div className="pt-4">
          <div className="mb-10">
            <p className="eyebrow mb-2">The People</p>
            <h2 className="font-display text-3xl sm:text-4xl font-medium text-ink dark:text-[#F4EFE8]">
              Meet our curators
            </h2>
          </div>
          <div className="grid sm:grid-cols-3 gap-6">
            {TEAM.map((member) => (
              <div key={member.name} className="surface-card p-8 text-center">
                <div className="w-20 h-20 mx-auto mb-5 rounded-full bg-parchment dark:bg-umber-soft border border-line dark:border-[#38322C] flex items-center justify-center font-display text-2xl font-medium text-clay-600 dark:text-clay-400">
                  {member.initials}
                </div>
                <h3 className="font-display text-xl font-medium text-ink dark:text-[#F4EFE8]">
                  {member.name}
                </h3>
                <p className="text-sm text-stone-500 dark:text-stone-400 mt-1">
                  {member.role}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="bg-parchment/80 dark:bg-umber rounded-2xl border border-line dark:border-line-dark p-10 sm:p-14 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <h2 className="font-display text-3xl font-medium text-ink dark:text-[#F4EFE8] mb-2">
              Questions about a title or order?
            </h2>
            <p className="text-stone-600 dark:text-stone-400 text-sm sm:text-base">
              We&apos;d be glad to help you track an order or recommend your next favorite read.
            </p>
          </div>
          <Link to="/contact" className="btn-accent !px-8 shrink-0">
            Get in Touch
          </Link>
        </div>
      </div>
      <Footer />
    </div>
  );
}

export default About;
