import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../config/axios.config";
import Header from "./Header";
import Footer from "./Footer";
import SimilarProducts from "./SimilarProducts";
import PaymentGatewayModal from "./PaymentGatewayModal";
import { selectAllProducts, setActiveSubCategory } from "../store/reducres/productSlice";
import { selectWishlist } from "../store/reducres/cartSlice";
import { getThemeByTab, inferProductSubCategory } from "../config/decorThemes";
import { addProductToCart, toggleProductWishlist } from "../utils/accountActions";

const ProductPreview = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const user = useSelector((state) => state?.userReducer?.user);
  const allProducts = useSelector(selectAllProducts) || [];
  const wishlist = useSelector(selectWishlist);

  const stateProduct =
    location?.state?.product?._id === id ? location.state.product : null;
  const storeProduct = allProducts.find((item) => item?._id === id) || null;

  const [fetchedProduct, setFetchedProduct] = useState(null);
  const [loading, setLoading] = useState(!stateProduct && !storeProduct);
  const [selection, setSelection] = useState({ id: null, src: null });
  const [buyNowOpen, setBuyNowOpen] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [id]);

  useEffect(() => {
    if (stateProduct || storeProduct || !id) return;
    let active = true;
    api
      .get(`/product/details/${id}`)
      .then((res) => {
        if (active && res?.data?.success) {
          setFetchedProduct(res.data.data);
        }
      })
      .catch((err) => {
        console.error("Failed to fetch product details:", err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, stateProduct, storeProduct]);

  const product =
    stateProduct ||
    storeProduct ||
    (fetchedProduct?._id === id ? fetchedProduct : null);

  const mainImage =
    selection.id === product?._id && selection.src
      ? selection.src
      : product?.image?.[0] || "";

  const originalPrice = Number(product?.price) || 0;
  const discount = Number(product?.discount) || 0;
  const discountedPrice = discount
    ? originalPrice - originalPrice * (discount / 100)
    : originalPrice;

  const roomLabel = inferProductSubCategory(product);
  const theme = getThemeByTab(roomLabel);

  const isWishlisted = wishlist.some((w) => (w?._id || w) === product?._id);

  const handleAddToCart = async () => {
    const res = await addProductToCart({ dispatch, user, product, quantity: 1 });
    if (res.ok) {
      toast.success(res.message);
    } else {
      toast.error(res.message);
    }
  };

  const handleBuyNow = () => {
    if (!user) {
      toast.info("Sign in to complete checkout");
      navigate("/login");
      return;
    }
    setBuyNowOpen(true);
  };

  const handleToggleWishlist = async () => {
    const res = await toggleProductWishlist({ dispatch, user, product });
    if (res.ok) {
      toast.info(res.message);
    } else {
      toast.error(res.message);
    }
  };

  const handleCategoryClick = () => {
    dispatch(setActiveSubCategory(roomLabel));
    navigate("/products");
  };

  if (loading && !product) {
    return (
      <div className="min-h-screen bg-[rgb(var(--background))] text-[rgb(var(--text-primary))]">
        <Header />
        <div className="max-w-6xl mx-auto pt-[190px] md:pt-[140px] px-4 pb-16">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-pulse">
            <div className="aspect-square rounded-2xl bg-[rgb(var(--muted))]" />
            <div className="space-y-4 py-6">
              <div className="h-5 w-32 rounded bg-[rgb(var(--muted))]" />
              <div className="h-10 w-3/4 rounded bg-[rgb(var(--muted))]" />
              <div className="h-24 w-full rounded bg-[rgb(var(--muted))]" />
            </div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex flex-col bg-[rgb(var(--background))] text-[rgb(var(--text-primary))]">
        <Header />
        <main className="flex-1 flex flex-col items-center justify-center pt-[180px] md:pt-[122px] px-4 py-16 text-center gap-4">
          <h1 className="text-2xl font-bold">Product not found</h1>
          <button
            type="button"
            onClick={() => navigate("/")}
            className="rounded-full px-6 py-2.5 text-sm font-semibold bg-[rgb(var(--primary))] text-white cursor-pointer"
          >
            Back to Home
          </button>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[rgb(var(--background))] text-[rgb(var(--text-primary))]">
      <Header />

      <div className="max-w-6xl mx-auto pt-[190px] md:pt-[140px] px-4 sm:px-6 pb-12 grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Left: Image Gallery */}
        <div>
          <div className="aspect-square overflow-hidden rounded-2xl bg-[rgb(var(--surface))] border border-[rgb(var(--border))] shadow-sm">
            <img
              src={mainImage}
              alt={product?.name}
              className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
            />
          </div>

          {product?.image?.length > 1 && (
            <div className="pt-4 flex gap-3 overflow-x-auto pb-2">
              {product.image.map((img, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => setSelection({ id: product._id, src: img })}
                  className={`flex-shrink-0 w-20 h-20 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                    mainImage === img
                      ? "border-[rgb(var(--primary))] scale-[1.02]"
                      : "border-transparent opacity-75 hover:opacity-100"
                  }`}
                >
                  <img
                    src={img}
                    alt={`${product?.name} thumbnail ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Product Details */}
        <div className="flex flex-col justify-center space-y-6">
          <div>
            <button
              type="button"
              onClick={handleCategoryClick}
              className="inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-bold uppercase tracking-widest cursor-pointer transition-opacity hover:opacity-85"
              style={{ background: theme.badgeBg, color: theme.badgeInk }}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ background: theme.dot }}
              />
              {roomLabel}
            </button>
            <h1 className="text-3xl md:text-4xl font-extrabold mt-3 capitalize text-[rgb(var(--text-primary))]">
              {product?.name}
            </h1>
          </div>

          <p className="text-[rgb(var(--text-secondary))] leading-relaxed">
            {product?.description}
          </p>

          <div className="space-y-1.5">
            <div className="flex items-center gap-4">
              <span className="text-3xl font-extrabold text-[rgb(var(--text-primary))]">
                ₹{discountedPrice.toFixed(2)}
              </span>
              {discount > 0 && (
                <span className="px-2.5 py-1 bg-green-100 text-green-700 text-xs font-bold rounded-full">
                  {discount}% OFF
                </span>
              )}
            </div>
            {discount > 0 && (
              <p className="text-[rgb(var(--text-secondary))] line-through text-base">
                ₹{originalPrice.toFixed(2)}
              </p>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              disabled={product?.stock === 0}
              onClick={handleAddToCart}
              className="flex-1 bg-[rgb(var(--primary))] disabled:opacity-50 text-white px-6 py-4 rounded-xl font-bold hover:bg-[rgb(var(--primary-hover))] transition-colors shadow-lg active:scale-95 cursor-pointer"
            >
              Add to Cart
            </button>
            <button
              type="button"
              disabled={product?.stock === 0}
              onClick={handleBuyNow}
              className="flex-1 bg-[#2A1810] disabled:opacity-50 text-[#F1E4D0] px-6 py-4 rounded-xl font-bold hover:opacity-90 transition-opacity active:scale-95 cursor-pointer"
            >
              Buy Now
            </button>
            <button
              type="button"
              onClick={handleToggleWishlist}
              className={`px-6 py-4 rounded-xl font-bold border transition-all active:scale-95 cursor-pointer ${
                isWishlisted
                  ? "bg-red-500 text-white border-red-500"
                  : "bg-[rgb(var(--accent-soft))] border-[rgb(var(--border))] text-[rgb(var(--text-primary))]"
              }`}
            >
              {isWishlisted ? "Saved" : "Wishlist"}
            </button>
          </div>

          <PaymentGatewayModal
            isOpen={buyNowOpen}
            onClose={() => setBuyNowOpen(false)}
            items={[{ productId: product, quantity: 1 }]}
          />

          <div className="pt-4 border-t border-[rgb(var(--border))]">
            <p
              className={`text-sm font-medium ${
                product?.stock > 0 ? "text-green-600" : "text-red-500"
              }`}
            >
              {product?.stock > 0
                ? `In Stock (${product.stock} available)`
                : "Out of Stock"}
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pb-12">
        <SimilarProducts currentProduct={product} />
      </div>

      <Footer />
    </div>
  );
};

export default ProductPreview;
