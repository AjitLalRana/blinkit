import { FiShoppingCart, FiEye, FiHeart } from 'react-icons/fi';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { inferProductSubCategory } from '../config/decorThemes';
import { selectWishlist } from '../store/reducres/cartSlice';
import { addProductToCart, toggleProductWishlist } from '../utils/accountActions';

const ProductCard = ({ product, theme }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((state) => state?.userReducer?.user);
  const wishlist = useSelector(selectWishlist);

  const { _id, name, image, price = 0, discount = 0, stock, description } = product || {};

  const discountedPrice = discount ? price - price * (discount / 100) : price;
  const fullName = name
    ?.split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
  const subCatLabel = inferProductSubCategory(product);
  const isWishlisted = wishlist.some((w) => (w?._id || w) === _id);

  const handlePreview = () => {
    navigate(`/product/${_id}`, { state: { product } });
  };

  const handleQuickCart = async (e) => {
    e.stopPropagation();
    const res = await addProductToCart({ dispatch, user, product, quantity: 1 });
    if (res.ok) {
      toast.success(`${fullName || 'Item'} added to cart`);
    } else {
      toast.error(res.message);
    }
  };

  const handleWishlist = async (e) => {
    e.stopPropagation();
    const res = await toggleProductWishlist({ dispatch, user, product });
    if (res.ok) {
      toast.info(res.message);
    } else {
      toast.error(res.message);
    }
  };

  const cardBg = theme?.cardBg || 'rgb(var(--surface))';
  const cardBorder = theme?.cardBorder || 'rgb(var(--border))';
  const cardInk = theme?.cardInk || 'rgb(var(--text-primary))';
  const cardMuted = theme?.cardMuted || 'rgb(var(--text-secondary))';
  const accentBg = theme?.ctaBg || 'rgb(var(--primary))';
  const accentInk = theme?.ctaInk || '#FFFFFF';

  return (
    <article
      onClick={handlePreview}
      className="group flex flex-col rounded-2xl overflow-hidden border transition-all duration-300 hover:-translate-y-1 hover:shadow-xl cursor-pointer"
      style={{
        background: cardBg,
        borderColor: cardBorder,
      }}
    >
      {/* Image Container */}
      <div className="relative aspect-square overflow-hidden bg-neutral-200/40">
        <img
          src={image?.[0] || ''}
          alt={fullName || 'Home decor product'}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />

        {discount > 0 && (
          <span
            className="absolute top-3 left-3 text-[11px] font-bold px-2.5 py-1 rounded-full shadow-sm"
            style={{ background: accentBg, color: accentInk }}
          >
            -{discount}%
          </span>
        )}

        <span
          className="absolute top-3 right-3 text-[10px] uppercase tracking-[0.12em] font-semibold px-2.5 py-1 rounded-full backdrop-blur-md"
          style={{
            background: 'rgba(17, 17, 17, 0.65)',
            color: '#FFFFFF',
          }}
        >
          {subCatLabel}
        </span>

        {/* Quick Actions Overlay */}
        <div className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={handleQuickCart}
            aria-label={`Add ${fullName} to cart`}
            className="p-2.5 bg-white rounded-full text-gray-900 hover:scale-110 transition-transform shadow-md cursor-pointer"
          >
            <FiShoppingCart size={16} />
          </button>
          <button
            type="button"
            onClick={handleWishlist}
            aria-label={`Save ${fullName} to wishlist`}
            className={`p-2.5 rounded-full hover:scale-110 transition-transform shadow-md cursor-pointer ${
              isWishlisted ? 'bg-red-500 text-white' : 'bg-white text-gray-900'
            }`}
          >
            <FiHeart size={16} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handlePreview();
            }}
            aria-label={`Preview ${fullName}`}
            className="p-2.5 bg-white rounded-full text-gray-900 hover:scale-110 transition-transform shadow-md cursor-pointer"
          >
            <FiEye size={16} />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col justify-between p-4 gap-3">
        <div>
          <h3
            className="text-sm sm:text-base font-bold truncate mb-1"
            style={{ color: cardInk }}
          >
            {fullName}
          </h3>
          <p
            className="text-xs leading-relaxed line-clamp-2"
            style={{ color: cardMuted }}
          >
            {description || 'Curated home decor piece crafted for timeless warmth.'}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t" style={{ borderColor: cardBorder }}>
          <div className="flex items-baseline gap-2">
            <span className="text-base sm:text-lg font-extrabold" style={{ color: cardInk }}>
              ₹{Number(discountedPrice || 0).toFixed(2)}
            </span>
            {discount > 0 && (
              <span className="text-xs line-through opacity-65" style={{ color: cardMuted }}>
                ₹{Number(price || 0).toFixed(2)}
              </span>
            )}
          </div>

          {stock !== null && stock !== undefined && (
            <span
              className="text-[10px] font-bold uppercase tracking-wider"
              style={{
                color:
                  stock === 0
                    ? '#EF4444'
                    : stock < 10
                      ? '#F59E0B'
                      : cardMuted,
              }}
            >
              {stock === 0 ? 'Sold out' : stock < 10 ? `${stock} left` : 'In stock'}
            </span>
          )}
        </div>
      </div>
    </article>
  );
};

export default ProductCard;