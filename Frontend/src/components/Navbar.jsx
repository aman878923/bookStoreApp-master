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
  FaShoppingCart,
} from "react-icons/fa";

const SearchBar = ({ searchTerm, onSearch, onSubmit }) => (
  <form onSubmit={onSubmit} className="relative flex items-center" role="search">
    <input
      type="search"
      aria-label="Search books"
      className="w-full bg-slate-100/90 dark:bg-slate-800/90 border border-transparent focus:border-pink-400 rounded-full py-2.5 pl-4 pr-11 text-sm text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-pink-500/30 transition-all"
      placeholder="Search books..."
      value={searchTerm}
      onChange={onSearch}
      autoComplete="off"
    />
    <button
      type="submit"
      aria-label="Submit search"
      className="absolute right-3 p-1 text-slate-400 hover:text-pink-500 transition-colors"
    >
      <FaSearch className="w-4 h-4" />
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

  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
  };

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
    const handleScroll = () => setSticky(window.scrollY > 10);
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
    { to: "/course", label: "Books" },
    { to: "/about", label: "About" },
    { to: "/contact", label: "Contact" },
    ...(authUser ? [{ to: "/dashboard", label: "Dashboard" }] : []),
    ...(authUser?.role === "admin" ? [{ to: "/admin", label: "Admin" }] : []),
  ];

  const desktopLinkClass = ({ isActive }) =>
    `relative py-1 text-sm font-medium transition-colors duration-200 ${
      isActive
        ? "text-pink-600 dark:text-pink-400 after:content-[''] after:absolute after:left-0 after:right-0 after:-bottom-1 after:h-0.5 after:rounded-full after:bg-gradient-to-r after:from-pink-500 after:to-purple-500"
        : "text-slate-700 dark:text-slate-200 hover:text-pink-500 dark:hover:text-pink-400"
    }`;

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 border-b ${
        sticky
          ? "bg-white/90 dark:bg-slate-900/90 backdrop-blur-lg shadow-sm border-slate-200/80 dark:border-slate-800"
          : "bg-white/95 dark:bg-slate-900/95 border-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20 gap-4">
          {/* Logo and Mobile Menu Toggle */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label={isMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={isMenuOpen}
              onClick={() => setIsMenuOpen((prev) => !prev)}
              className="inline-flex items-center justify-center p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:text-pink-500 hover:bg-slate-100 dark:hover:bg-slate-800 md:hidden transition-colors"
            >
              {isMenuOpen ? <FaTimes className="h-5 w-5" /> : <FaBars className="h-5 w-5" />}
            </button>
            <Link to="/" className="flex items-center gap-2 shrink-0">
              <span className="font-display text-2xl sm:text-3xl font-bold bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 text-transparent bg-clip-text hover:opacity-85 transition-opacity">
                bookWonder
              </span>
            </Link>
          </div>

          {/* Desktop Search + Nav */}
          <div className="hidden md:flex items-center gap-6 lg:gap-8 flex-1 justify-end">
            <div className="w-56 lg:w-72">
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

            <div className="flex items-center gap-2.5">
              {authUser && (
                <Link
                  to="/cart"
                  aria-label={`Shopping cart with ${cartCount} items`}
                  className="relative p-2.5 rounded-full text-slate-700 dark:text-slate-200 hover:text-pink-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <FaShoppingCart className="h-4 w-4" />
                  {cartCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full bg-gradient-to-r from-pink-500 to-purple-600 text-white text-[10px] font-bold shadow">
                      {cartCount > 99 ? "99+" : cartCount}
                    </span>
                  )}
                </Link>
              )}

              <button
                type="button"
                aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                onClick={toggleTheme}
                className="p-2.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                {theme === "dark" ? (
                  <FaSun className="h-4 w-4 text-yellow-400" />
                ) : (
                  <FaMoon className="h-4 w-4 text-slate-600" />
                )}
              </button>

              {authUser ? (
                <Logout />
              ) : (
                <button
                  type="button"
                  onClick={() => document.getElementById("my_modal_3")?.showModal()}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-pink-500 to-purple-600 text-white text-sm font-semibold hover:opacity-95 transition-all shadow-md hover:shadow-pink-500/25"
                >
                  <FaUser className="h-3.5 w-3.5" />
                  <span>Login</span>
                </button>
              )}
            </div>
          </div>

          {/* Mobile quick cart + theme */}
          <div className="flex items-center gap-1 md:hidden">
            {authUser && (
              <Link
                to="/cart"
                aria-label={`Shopping cart with ${cartCount} items`}
                className="relative p-2.5 rounded-full text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <FaShoppingCart className="h-4 w-4" />
                {cartCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full bg-pink-500 text-white text-[10px] font-bold">
                    {cartCount > 99 ? "99+" : cartCount}
                  </span>
                )}
              </Link>
            )}
            <button
              type="button"
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              onClick={toggleTheme}
              className="p-2.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {theme === "dark" ? (
                <FaSun className="h-4 w-4 text-yellow-400" />
              ) : (
                <FaMoon className="h-4 w-4 text-slate-600" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <div
        className={`md:hidden border-t border-slate-200 dark:border-slate-800 transition-all duration-300 ease-in-out ${
          isMenuOpen ? "max-h-[480px] opacity-100" : "max-h-0 opacity-0 overflow-hidden border-t-0"
        }`}
      >
        <div className="px-4 pt-3 pb-5 space-y-3 bg-white dark:bg-slate-900 shadow-lg">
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
                      ? "bg-pink-50 text-pink-600 dark:bg-pink-500/15 dark:text-pink-400"
                      : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end">
            {authUser ? (
              <Logout />
            ) : (
              <button
                type="button"
                onClick={() => {
                  setIsMenuOpen(false);
                  document.getElementById("my_modal_3")?.showModal();
                }}
                className="w-full flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-pink-500 to-purple-600 text-white text-sm font-semibold shadow-md"
              >
                <FaUser className="h-3.5 w-3.5" />
                <span>Login</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
