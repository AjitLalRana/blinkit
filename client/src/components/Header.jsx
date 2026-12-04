import { useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FiSearch, FiUser, FiShoppingCart, FiHeart, FiX } from "react-icons/fi";
import logo from "../assets/logo.png";
import SubCategory from "./SubCategory";
import {
  selectAllProducts,
  selectSearchQuery,
  setSearchQuery,
} from "../store/reducres/productSlice";
import { selectCartCount, selectWishlist } from "../store/reducres/cartSlice";
import { inferProductSubCategory, matchesSearchQuery } from "../config/decorThemes";

const Header = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const { user } = useSelector((state) => state.userReducer);
  const allProducts = useSelector(selectAllProducts);
  const searchQuery = useSelector(selectSearchQuery);
  const cartItemsCount = useSelector(selectCartCount);
  const wishlistCount = useSelector(selectWishlist).length;

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const blurTimerRef = useRef(null);

  const allMatches = useMemo(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed || !Array.isArray(allProducts)) return [];
    return allProducts.filter((p) => matchesSearchQuery(p, trimmed));
  }, [allProducts, searchQuery]);

  const searchSuggestions = useMemo(() => allMatches.slice(0, 5), [allMatches]);

  const handleSearchChange = (value) => {
    dispatch(setSearchQuery(value));
    setDropdownOpen(Boolean(value.trim()));
  };

  const handleClearSearch = () => {
    dispatch(setSearchQuery(""));
    setDropdownOpen(false);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setDropdownOpen(false);
    if (location.pathname === "/") {
      document
        .getElementById("home-products")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else if (location.pathname !== "/products") {
      navigate("/products");
    }
  };

  const handleSelectSuggestion = (product) => {
    setDropdownOpen(false);
    navigate(`/product/${product._id}`, { state: { product } });
  };

  const handleFocus = () => {
    if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
    if (searchQuery.trim()) setDropdownOpen(true);
  };

  const handleBlur = () => {
    blurTimerRef.current = setTimeout(() => setDropdownOpen(false), 160);
  };

  const renderSuggestions = () => {
    if (!dropdownOpen || !searchQuery.trim()) return null;
    return (
      <div className="absolute left-0 right-0 top-full mt-2 z-50 rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] shadow-xl overflow-hidden">
        {searchSuggestions.length > 0 ? (
          <>
            <ul className="divide-y divide-[rgb(var(--border))]">
              {searchSuggestions.map((item) => {
                const discounted = item.discount
                  ? item.price - item.price * (item.discount / 100)
                  : item.price;
                return (
                  <li key={item._id}>
                    <button
                      type="button"
                      onMouseDown={() => handleSelectSuggestion(item)}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-[rgb(var(--muted))] transition-colors cursor-pointer"
                    >
                      <img
                        src={item.image?.[0] || ""}
                        alt={item.name}
                        className="h-10 w-10 rounded-lg object-cover bg-[rgb(var(--muted))] shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[rgb(var(--text-primary))] truncate capitalize">
                          {item.name}
                        </p>
                        <p className="text-[11px] uppercase tracking-wider text-[rgb(var(--text-secondary))]">
                          {inferProductSubCategory(item)}
                        </p>
                      </div>
                      <span className="text-sm font-bold text-[rgb(var(--primary))] shrink-0">
                        ₹{Number(discounted || 0).toFixed(2)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <button
              type="button"
              onMouseDown={handleSearchSubmit}
              className="w-full py-2.5 text-xs font-bold uppercase tracking-widest text-center bg-[rgb(var(--muted))] text-[rgb(var(--primary))] hover:opacity-85 transition-opacity cursor-pointer"
            >
              View all {allMatches.length} {allMatches.length === 1 ? "result" : "results"} across all collections
            </button>
          </>
        ) : (
          <p className="px-4 py-3 text-sm text-[rgb(var(--text-secondary))]">
            No pieces found for &ldquo;{searchQuery.trim()}&rdquo;
          </p>
        )}
      </div>
    );
  };

  // Common styles for the icon buttons
  const iconButtonClass =
    "p-2 rounded-full hover:bg-[rgb(var(--accent-soft))] text-[rgb(var(--text-primary))] transition-all duration-300 relative";

  return (
    <header className="fixed top-0 z-50 w-full bg-[rgb(var(--surface))/0.88] backdrop-blur-md border-b border-[rgb(var(--border))] transition-colors duration-300">
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-2 sm:gap-8">
        {/* 1. Logo Section */}
        <div className="flex-shrink-0 flex items-center gap-2">
          <Link to="/" className="flex items-center gap-2 group">
            <img
              src={logo}
              alt="Logo"
              className="h-20 sm:h-35 w-auto object-contain"
            />
          </Link>
        </div>

        {/* 2. Search Bar Section - Desktop */}
        <form
          onSubmit={handleSearchSubmit}
          className="hidden md:flex flex-1 relative group"
        >
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            onFocus={handleFocus}
            onBlur={handleBlur}
            onKeyDown={(e) => {
              if (e.key === "Escape") setDropdownOpen(false);
            }}
            placeholder="Vases, lamps, linen, oak tables..."
            aria-label="Search home decor products"
            className="w-full bg-[rgb(var(--muted))] border border-[rgb(var(--border))] rounded-full py-2.5 pl-5 pr-20 text-sm text-[rgb(var(--text-primary))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--primary))/0.2] focus:border-[rgb(var(--primary))] transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={handleClearSearch}
              aria-label="Clear search"
              className="absolute right-11 top-1/2 -translate-y-1/2 p-1 text-[rgb(var(--text-secondary))] hover:text-[rgb(var(--text-primary))] cursor-pointer"
            >
              <FiX size={15} />
            </button>
          )}
          <button
            type="submit"
            aria-label="Search"
            className="absolute right-4 top-1/2 -translate-y-1/2 text-[rgb(var(--text-secondary))] hover:text-[rgb(var(--primary))] transition-colors cursor-pointer"
          >
            <FiSearch size={16} />
          </button>
          {renderSuggestions()}
        </form>

        {/* 3. Actions: Wishlist, Cart, Account */}
        <div className="flex items-center gap-1.5 sm:gap-2 md:gap-4">
          <Link
            to={user ? "/account/wishlist" : "/login"}
            aria-label="Wishlist"
            className={`${iconButtonClass} flex items-center`}
          >
            <FiHeart size={20} />
            {wishlistCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-[rgb(var(--primary))] text-[rgb(var(--surface))] text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                {wishlistCount}
              </span>
            )}
          </Link>

          <div className="relative group">
            <Link to="/account/cart" className={`${iconButtonClass} flex items-center`}>
              <FiShoppingCart size={22} />
              <span className="absolute -top-1 -right-1 bg-[rgb(var(--primary))] text-[rgb(var(--surface))] text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                {cartItemsCount}
              </span>
            </Link>
          </div>

          <div className="relative group">
            {!user ? (
              <Link
                to="/login"
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-[rgb(var(--text-primary))] hover:text-[rgb(var(--primary))] transition-colors"
              >
                <FiUser size={20} />
                <span className="hidden sm:inline">Sign In</span>
              </Link>
            ) : (
              <Link
                to="/account"
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-[rgb(var(--text-primary))] cursor-pointer group-hover:text-[rgb(var(--primary))] transition-colors"
              >
                <FiUser size={20} />
                <span className="hidden sm:inline">Account</span>
              </Link>
            )}
          </div>
        </div>
      </nav>

      {/* 2. Search Bar Section - Mobile */}
      <form
        onSubmit={handleSearchSubmit}
        className="md:hidden flex flex-1 relative group px-4 sm:px-6 lg:px-8 mb-4"
      >
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => handleSearchChange(e.target.value)}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onKeyDown={(e) => {
            if (e.key === "Escape") setDropdownOpen(false);
          }}
          placeholder="Search all collections: vases, lamps, linen..."
          aria-label="Search home decor products"
          className="w-full bg-[rgb(var(--muted))] border border-[rgb(var(--border))] rounded-full py-2.5 pl-5 pr-20 text-sm text-[rgb(var(--text-primary))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--primary))/0.2] focus:border-[rgb(var(--primary))] transition-all"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={handleClearSearch}
            aria-label="Clear search"
            className="absolute right-14 top-1/2 -translate-y-1/2 p-1 text-[rgb(var(--text-secondary))] hover:text-[rgb(var(--text-primary))] cursor-pointer"
          >
            <FiX size={15} />
          </button>
        )}
        <button
          type="submit"
          aria-label="Search"
          className="absolute right-4 top-1/2 px-4 -translate-y-1/2 text-[rgb(var(--text-secondary))] hover:text-[rgb(var(--primary))] transition-colors cursor-pointer"
        >
          <FiSearch size={16} />
        </button>
        {renderSuggestions()}
      </form>

      {/* Secondary Nav (SubCategories) */}
      <SubCategory />
    </header>
  );
};

export default Header;
