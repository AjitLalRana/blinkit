import { useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { FiX, FiSliders } from 'react-icons/fi';
import {
  clearProductFilters,
  selectActiveSubCategory,
  selectAllProducts,
  selectIsProductLoading,
  selectSearchQuery,
  selectSortBy,
  setActiveSubCategory,
  setSearchQuery,
  setSortBy,
} from '../store/reducres/productSlice';
import ProductCard from '../components/ProductCard';
import Header from '../components/Header';
import Footer from '../components/Footer';
import {
  DECOR_THEMES,
  getThemeByTab,
  matchesSearchQuery,
  matchesSubCategory,
} from '../config/decorThemes';

const DISPLAY = "'Anton', 'Impact', 'Arial Narrow', sans-serif";

const Products = ({ embedded = false }) => {
  const dispatch = useDispatch();

  const products = useSelector(selectAllProducts);
  const loading = useSelector(selectIsProductLoading);
  const activeSubCategory = useSelector(selectActiveSubCategory);
  const searchQuery = useSelector(selectSearchQuery);
  const sortBy = useSelector(selectSortBy);

  const theme = getThemeByTab(activeSubCategory);

  const isSearching = Boolean(searchQuery.trim());

  const filteredProducts = useMemo(() => {
    const list = Array.isArray(products) ? products : [];
    const filtered = isSearching
      ? list.filter((item) => matchesSearchQuery(item, searchQuery))
      : list.filter((item) => matchesSubCategory(item, activeSubCategory));

    const getEffectivePrice = (item) => {
      const p = Number(item.price) || 0;
      const d = Number(item.discount) || 0;
      return d > 0 ? p - p * (d / 100) : p;
    };

    if (sortBy === 'price-asc') {
      return [...filtered].sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
    }
    if (sortBy === 'price-desc') {
      return [...filtered].sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));
    }
    if (sortBy === 'discount') {
      return [...filtered].sort(
        (a, b) => (Number(b.discount) || 0) - (Number(a.discount) || 0)
      );
    }
    return filtered;
  }, [products, activeSubCategory, searchQuery, sortBy, isSearching]);

  const content = (
    <section
      className="relative overflow-hidden rounded-[24px] sm:rounded-[32px] lg:rounded-[36px] p-4 sm:p-8 lg:p-10 shadow-[0_24px_60px_-18px_rgba(0,0,0,0.2)] transition-all duration-700"
      style={{ background: theme.sectionBg }}
    >
      {/* Top Structured Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b" style={{ borderColor: theme.cardBorder }}>
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em]"
              style={{ background: theme.badgeBg, color: theme.badgeInk }}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ background: theme.dot }}
              />
              {isSearching
                ? 'All Collections · Search'
                : `${theme.brand[0]} ${theme.brand[1]}`}
            </span>
            <span
              className="text-xs font-semibold uppercase tracking-[0.14em]"
              style={{ color: theme.muted }}
            >
              {filteredProducts.length}{' '}
              {filteredProducts.length === 1 ? 'Piece' : 'Pieces'}
            </span>
          </div>

          <h2
            className="text-4xl sm:text-5xl lg:text-6xl uppercase tracking-tight leading-[0.95] transition-colors duration-500"
            style={{ fontFamily: DISPLAY, color: theme.ink }}
          >
            {isSearching ? 'Search Results' : `${theme.tab} Collection`}
          </h2>

          <p
            className="text-xs sm:text-sm font-medium uppercase tracking-[0.08em]"
            style={{ color: theme.muted }}
          >
            {isSearching
              ? `SEARCHING ALL PRODUCTS FOR "${searchQuery.trim().toUpperCase()}"`
              : theme.footer}
          </p>
        </div>

        {/* Search Chip + Sort Control */}
        <div className="flex flex-wrap items-center gap-3">
          {searchQuery.trim() && (
            <button
              type="button"
              onClick={() => dispatch(setSearchQuery(''))}
              className="inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold cursor-pointer transition-opacity hover:opacity-85"
              style={{ background: theme.ctaBg, color: theme.ctaInk }}
            >
              <span>Search: &ldquo;{searchQuery.trim()}&rdquo;</span>
              <FiX size={14} />
            </button>
          )}

          <label
            className="inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold border"
            style={{
              background: theme.cardBg,
              borderColor: theme.cardBorder,
              color: theme.cardInk,
            }}
          >
            <FiSliders size={13} />
            <select
              value={sortBy}
              onChange={(e) => dispatch(setSortBy(e.target.value))}
              aria-label="Sort products"
              className="bg-transparent outline-none cursor-pointer text-xs font-semibold"
              style={{ color: theme.cardInk }}
            >
              <option value="featured" className="text-neutral-900">
                Sort: Featured
              </option>
              <option value="price-asc" className="text-neutral-900">
                Price: Low to High
              </option>
              <option value="price-desc" className="text-neutral-900">
                Price: High to Low
              </option>
              <option value="discount" className="text-neutral-900">
                Biggest Savings
              </option>
            </select>
          </label>
        </div>
      </div>

      {/* Pendulum-Style Subcategory Pill Selector */}
      <div className="mt-5 mb-7 flex items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter by subcategory"
          className="flex w-full sm:w-fit max-w-full gap-1 overflow-x-auto rounded-full p-1.5 transition-colors duration-700 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          style={{ background: theme.tabsBg }}
        >
          {DECOR_THEMES.map((t) => {
            const active = t.tab === theme.tab;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  dispatch(setSearchQuery(''));
                  dispatch(setActiveSubCategory(t.tab));
                }}
                className="flex shrink-0 cursor-pointer items-center gap-2 rounded-full px-3.5 py-1.5 sm:py-2 text-xs sm:text-[13px] font-semibold transition-all duration-300"
                style={
                  active
                    ? { background: '#FFFFFF', color: '#141414' }
                    : { color: theme.tabInk }
                }
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ background: t.dot }}
                />
                {t.tab}
              </button>
            );
          })}
        </div>
      </div>

      {/* Loading State */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6 animate-pulse">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-80 rounded-2xl border"
              style={{ background: theme.cardBg, borderColor: theme.cardBorder }}
            />
          ))}
        </div>
      ) : filteredProducts.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6">
          {filteredProducts.map((product) => (
            <ProductCard key={product._id} product={product} theme={theme} />
          ))}
        </div>
      ) : (
        <div
          className="rounded-2xl border p-8 sm:p-12 text-center space-y-4"
          style={{ background: theme.cardBg, borderColor: theme.cardBorder }}
        >
          <p
            className="text-2xl sm:text-3xl uppercase"
            style={{ fontFamily: DISPLAY, color: theme.cardInk }}
          >
            No Matching Pieces Found
          </p>
          <p className="text-sm max-w-md mx-auto" style={{ color: theme.cardMuted }}>
            Try another subcategory or clear your search query to browse our full
            home decor catalog.
          </p>
          <button
            type="button"
            onClick={() => dispatch(clearProductFilters())}
            className="cursor-pointer rounded-full px-6 py-2.5 text-xs sm:text-sm font-bold uppercase tracking-wider transition-transform active:scale-95"
            style={{ background: theme.ctaBg, color: theme.ctaInk }}
          >
            Show All Pieces
          </button>
        </div>
      )}
    </section>
  );

  if (embedded) {
    return content;
  }

  return (
    <div className="min-h-screen w-full flex flex-col bg-[rgb(var(--background))] text-[rgb(var(--text-primary))]">
      <Header />
      <main className="flex-1 pt-[180px] md:pt-[122px]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8">
          {content}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Products;