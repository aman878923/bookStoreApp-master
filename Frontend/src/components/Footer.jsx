import React from "react";
import { Link } from "react-router-dom";
import { FaTwitter, FaInstagram, FaGithub } from "react-icons/fa";

function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-parchment/60 dark:bg-[#100E0C] border-t border-line dark:border-line-dark text-stone-600 dark:text-stone-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5 space-y-4">
            <Link
              to="/"
              className="font-display text-2xl font-semibold tracking-tight text-ink dark:text-[#F4EFE8] inline-block"
            >
              bookWonder<span className="text-clay-500 dark:text-clay-400">.</span>
            </Link>
            <p className="text-sm max-w-sm leading-relaxed">
              An independent online bookshop for literary fiction, enduring classics, and essential print editions—paired with tailored recommendations and a live reading assistant.
            </p>
          </div>

          <div className="md:col-span-3 md:col-start-7">
            <h3 className="text-[11px] font-semibold text-ink dark:text-[#F4EFE8] uppercase tracking-[0.16em] mb-4">
              Explore
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/" className="hover:text-clay-600 dark:hover:text-clay-400 transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/course" className="hover:text-clay-600 dark:hover:text-clay-400 transition-colors">
                  Catalog
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-clay-600 dark:hover:text-clay-400 transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-clay-600 dark:hover:text-clay-400 transition-colors">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-[11px] font-semibold text-ink dark:text-[#F4EFE8] uppercase tracking-[0.16em] mb-4">
              Account
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/cart" className="hover:text-clay-600 dark:hover:text-clay-400 transition-colors">
                  Shopping Bag
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-clay-600 dark:hover:text-clay-400 transition-colors">
                  Orders &amp; Wishlist
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-clay-600 dark:hover:text-clay-400 transition-colors">
                  Sign In
                </Link>
              </li>
              <li>
                <Link to="/signup" className="hover:text-clay-600 dark:hover:text-clay-400 transition-colors">
                  Create Account
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-line dark:border-line-dark flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <p>© {year} bookWonder. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <a
              href="https://twitter.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Twitter"
              className="hover:text-clay-600 dark:hover:text-clay-400 transition-colors"
            >
              <FaTwitter className="w-4 h-4" />
            </a>
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="hover:text-clay-600 dark:hover:text-clay-400 transition-colors"
            >
              <FaInstagram className="w-4 h-4" />
            </a>
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub"
              className="hover:text-clay-600 dark:hover:text-clay-400 transition-colors"
            >
              <FaGithub className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
