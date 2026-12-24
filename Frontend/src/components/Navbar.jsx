import { useEffect, useState } from "react";
import Logout from "./Logout";
import { useAuth } from "../context/AuthProvider";
import apiClient from "../api/client";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  FaSearch,
  FaBars,
  FaTimes,
  FaSun,
  FaMoon,
  FaUser,
  FaShoppingBag,
} from "react-icons/fa";

const SearchBar = ({ searchTerm, onSearch, onSubmit }) => (
  <form onSubmit={onSubmit} className="relative flex items-center" role="search">
    <input
      type="search"
      aria-label="Search books"
      className="w-full bg-parchment/80 dark:bg-umber border border-transparent focus:border-line dark:focus:border-[#3D362F] focus:bg-white dark:focus:bg-espresso rounded-full py-2 pl-4 pr-10 text-sm text-ink dark:text-[#F4EFE8] placeholder-stone-500 dark:placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-clay-500/15 transition-all"
      placeholder="Search titles or genres..."
      value={searchTerm}
      onChange={onSearch}
      autoComplete="off"
    />
    <button
      type="submit"
      aria-label="Submit search"
      className="absolute right-3 p-1 text-stone-500 hover:text-clay-500 dark:text-stone-400 dark:hover:text-clay-400 transition-colors"
    >
      <FaSearch className="w-3.5 h-3.5" />
    </button>
  </form>
);

function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { authUser, cartItems, theme, toggleTheme } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [sticky, setSticky] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const cartCount = (cartItems || []).reduce(
    (sum, item) => sum + (item?.bookId ? Number(item.quantity || 0) : 0),
    0
  );

  const handleSearch = (e) => setSearchTerm(e.target.value);

  const handleSearchSubmit = async (e) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    if (!trimmed) return;
    setIsMenuOpen(false);
    try {
      const response = await apiClient.get(
        `/book/search?q=${encodeURIComponent(trimmed)}`
      );
      navigate("/search", { state: { results: response.data, searchTerm: trimmed } });
    } catch (error) {
      console.error("Search error:", error);
      navigate("/search", { state: { results: [], searchTerm: trimmed } });
    }
  };

  useEffect(() => {
    const handleScroll = () => setSticky(window.scrollY > 12);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    setIsMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") setIsMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const navItems = [
    { to: "/", label: "Home", end: true },
    { to: "/course", label: "Catalog" },
    { to: "/about", label: "About" },
    { to: "/contact", label: "Contact" },
    ...(authUser ? [{ to: "/dashboard", label: "Account" }] : []),
    ...(authUser?.role === "admin" ? [{ to: "/admin", label: "Admin" }] : []),
  ];

  const desktopLinkClass = ({ isActive }) =>
    `relative py-1 text-sm transition-colors duration-200 ${
      isActive
        ? "font-semibold text-ink dark:text-[#F4EFE8] after:content-[''] after:absolute after:left-0 after:right-0 after:-bottom-1 after:h-[1.5px] after:bg-clay-500 dark:after:bg-clay-400"
        : "font-medium text-stone-600 dark:text-stone-400 hover:text-ink dark:hover:text-[#F4EFE8]"
    }`;

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 border-b ${
        sticky
          ? "bg-paper/92 dark:bg-espresso/92 backdrop-blur-md border-line dark:border-line-dark"
          : "bg-paper/85 dark:bg-espresso/85 backdrop-blur-sm border-transparent"
      }`}
    >
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" aria-label="Primary">
        <div className="flex items-center justify-between h-[72px] gap-4">
          {/* Logo and Mobile Menu Toggle */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label={isMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={isMenuOpen}
              onClick={() => setIsMenuOpen((prev) => !prev)}
              className="inline-flex items-center justify-center p-2 rounded-lg text-stone-600 dark:text-stone-300 hover:bg-parchment dark:hover:bg-umber md:hidden transition-colors"
            >
              {isMenuOpen ? <FaTimes className="h-4 w-4" /> : <FaBars className="h-4 w-4" />}
            </button>
            <Link
              to="/"
              className="font-display text-2xl font-semibold tracking-tight text-ink dark:text-[#F4EFE8] shrink-0"
            >
              bookWonder<span className="text-clay-500 dark:text-clay-400">.</span>
            </Link>
          </div>

          {/* Desktop Search + Nav */}
          <div className="hidden md:flex items-center gap-6 lg:gap-8 flex-1 justify-end">
            <div className="w-52 lg:w-64">
              <SearchBar
                searchTerm={searchTerm}
                onSearch={handleSearch}
                onSubmit={handleSearchSubmit}
              />
            </div>

            <div className="flex items-center gap-5 lg:gap-6">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={desktopLinkClass}
                >
                  {item.label}
                </NavLink>
              ))}
            </div>

            <div className="flex items-center gap-2 pl-2 border-l border-line dark:border-line-dark">
              {authUser && (
                <Link
                  to="/cart"
                  aria-label={`Shopping bag with ${cartCount} items`}
                  className="relative p-2.5 rounded-full text-stone-700 dark:text-stone-200 hover:bg-parchment dark:hover:bg-umber transition-colors"
                >
                  <FaShoppingBag className="h-4 w-4" />
                  {cartCount > 0 && (
                    <span className="absolute top-0.5 right-0.5 min-w-[17px] h-[17px] px-1 flex items-center justify-center rounded-full bg-clay-500 dark:bg-clay-400 text-white dark:text-espresso text-[10px] font-bold tabular-nums">
                      {cartCount > 99 ? "99+" : cartCount}
                    </span>
                  )}
                </Link>
              )}

              <button
                type="button"
                aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                onClick={toggleTheme}
                className="p-2.5 rounded-full text-stone-700 dark:text-stone-200 hover:bg-parchment dark:hover:bg-umber transition-colors"
              >
                {theme === "dark" ? (
                  <FaSun className="h-4 w-4 text-clay-400" />
                ) : (
                  <FaMoon className="h-4 w-4" />
                )}
              </button>

              {authUser ? (
                <Logout />
              ) : (
                <button
                  type="button"
                  onClick={() => document.getElementById("my_modal_3")?.showModal()}
                  className="btn-primary !py-2 !px-5 !text-xs ml-1"
                >
                  <FaUser className="h-3 w-3" />
                  <span>Sign in</span>
                </button>
              )}
            </div>
          </div>

          {/* Mobile quick cart + theme */}
          <div className="flex items-center gap-1 md:hidden">
            {authUser && (
              <Link
                to="/cart"
                aria-label={`Shopping bag with ${cartCount} items`}
                className="relative p-2.5 rounded-full text-stone-700 dark:text-stone-200 hover:bg-parchment dark:hover:bg-umber transition-colors"
              >
                <FaShoppingBag className="h-4 w-4" />
                {cartCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 min-w-[17px] h-[17px] px-1 flex items-center justify-center rounded-full bg-clay-500 text-white text-[10px] font-bold tabular-nums">
                    {cartCount > 99 ? "99+" : cartCount}
                  </span>
                )}
              </Link>
            )}
            <button
              type="button"
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              onClick={toggleTheme}
              className="p-2.5 rounded-full text-stone-700 dark:text-stone-200 hover:bg-parchment dark:hover:bg-umber transition-colors"
            >
              {theme === "dark" ? (
                <FaSun className="h-4 w-4 text-clay-400" />
              ) : (
                <FaMoon className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Navigation Drawer */}
      <div
        className={`md:hidden border-t border-line dark:border-line-dark transition-all duration-300 ease-in-out ${
          isMenuOpen ? "max-h-[480px] opacity-100" : "max-h-0 opacity-0 overflow-hidden border-t-0"
        }`}
      >
        <div className="px-4 pt-3 pb-5 space-y-3 bg-paper dark:bg-espresso shadow-lift">
          <SearchBar
            searchTerm={searchTerm}
            onSearch={handleSearch}
            onSubmit={handleSearchSubmit}
          />
          <div className="space-y-1 pt-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setIsMenuOpen(false)}
                className={({ isActive }) =>
                  `block px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-parchment text-clay-600 dark:bg-umber dark:text-clay-400"
                      : "text-stone-700 dark:text-stone-300 hover:bg-parchment/60 dark:hover:bg-umber/60"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>
          <div className="pt-3 border-t border-line dark:border-line-dark flex justify-end">
            {authUser ? (
              <Logout />
            ) : (
              <button
                type="button"
                onClick={() => {
                  setIsMenuOpen(false);
                  document.getElementById("my_modal_3")?.showModal();
                }}
                className="btn-primary w-full"
              >
                <FaUser className="h-3.5 w-3.5" />
                <span>Sign in</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
