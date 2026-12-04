import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import api from '../config/axios.config';
import { selectAllProducts, setActiveSubCategory } from '../store/reducres/productSlice';
import ProductCard from './ProductCard';
import {
  getSimilarProducts,
  getThemeByTab,
  inferProductSubCategory,
} from '../config/decorThemes';

const DISPLAY = "'Anton', 'Impact', 'Arial Narrow', sans-serif";

const SimilarProducts = ({ currentProduct }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const allProducts = useSelector(selectAllProducts);
  const [apiSimilar, setApiSimilar] = useState([]);

  const roomLabel = inferProductSubCategory(currentProduct);
  const theme = getThemeByTab(roomLabel);

  const localSimilar = useMemo(
    () => getSimilarProducts(allProducts || [], currentProduct, 4),
    [allProducts, currentProduct]
  );

  useEffect(() => {
    if (!currentProduct?._id || localSimilar.length > 0) return;
    let active = true;
    api
      .get(`/product/similar/${currentProduct._id}`)
      .then((res) => {
        if (active && res?.data?.success && Array.isArray(res.data.data)) {
          setApiSimilar(res.data.data.slice(0, 4));
        }
      })
      .catch(() => {
        // Ignore fallback API failure when local catalog is empty
      });
    return () => {
      active = false;
    };
  }, [currentProduct?._id, localSimilar.length]);

  const similarItems = localSimilar.length > 0 ? localSimilar : apiSimilar;

  if (!currentProduct || similarItems.length === 0) {
    return null;
  }

  const handleViewAll = () => {
    dispatch(setActiveSubCategory(roomLabel));
    navigate('/products');
  };

  return (
    <section
      className="rounded-[24px] sm:rounded-[32px] max-w-8xl p-5 sm:p-8 lg:p-10 shadow-[0_20px_50px_-18px_rgba(0,0,0,0.18)]"
      style={{ background: theme.sectionBg }}
    >
      <div className="flex flex-wrap items-end justify-between gap-4 mb-7">
        <div>
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-[0.15em] mb-2"
            style={{ background: theme.badgeBg, color: theme.badgeInk }}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ background: theme.dot }}
            />
            {roomLabel} Picks
          </span>
          <h2
            className="text-3xl sm:text-4xl uppercase tracking-tight"
            style={{ fontFamily: DISPLAY, color: theme.ink }}
          >
            Similar Essentials
          </h2>
        </div>

        <button
          type="button"
          onClick={handleViewAll}
          className="cursor-pointer rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider transition-opacity hover:opacity-90"
          style={{ background: theme.ctaBg, color: theme.ctaInk }}
        >
          View All {roomLabel}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
        {similarItems.map((product) => (
          <ProductCard key={product._id} product={product} theme={theme} />
        ))}
      </div>
    </section>
  );
};

export default SimilarProducts;