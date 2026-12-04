import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { FiHeart, FiShoppingCart, FiTrash2 } from "react-icons/fi";
import { toast } from "react-toastify";
import { selectWishlist } from "../store/reducres/cartSlice";
import { inferProductSubCategory } from "../config/decorThemes";
import { addProductToCart, toggleProductWishlist } from "../utils/accountActions";

const DISPLAY = "'Anton', 'Impact', 'Arial Narrow', sans-serif";

const Wishlist = () => {
  const dispatch = useDispatch();
  const user = useSelector((state) => state?.userReducer?.user);
  const wishlist = useSelector(selectWishlist);

  const handleMoveToCart = async (product) => {
    const addRes = await addProductToCart({ dispatch, user, product, quantity: 1 });
    if (addRes.ok) {
      await toggleProductWishlist({ dispatch, user, product });
      toast.success("Moved to your cart");
    } else {
      toast.error(addRes.message);
    }
  };

  const handleRemove = async (product) => {
    const res = await toggleProductWishlist({ dispatch, user, product });
    if (res.ok) toast.info("Removed from wishlist");
  };

  if (wishlist.length === 0) {
    return (
      <div className="py-14 text-center space-y-4">
        <div className="mx-auto h-16 w-16 rounded-2xl bg-[rgb(var(--accent-soft))] text-[rgb(var(--primary))] flex items-center justify-center">
          <FiHeart size={28} />
        </div>
        <h2 className="text-3xl uppercase" style={{ fontFamily: DISPLAY }}>
          Your Wishlist Is Empty
        </h2>
        <p className="text-sm text-[rgb(var(--text-secondary))] max-w-md mx-auto">
          Tap the heart icon on any piece while browsing to curate your favorite
          home decor picks here.
        </p>
        <Link
          to="/products"
          className="inline-block rounded-full bg-[rgb(var(--primary))] px-6 py-3 text-sm font-bold text-white"
        >
          Browse Home Decor
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-[rgb(var(--border))] pb-4">
        <p className="text-xs font-bold uppercase tracking-widest text-[rgb(var(--primary))]">
          Saved Pieces
        </p>
        <h2 className="text-3xl uppercase mt-1" style={{ fontFamily: DISPLAY }}>
          Wishlist ({wishlist.length})
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {wishlist.map((product) => {
          const base = Number(product.price) || 0;
          const disc = Number(product.discount) || 0;
          const eff = disc > 0 ? base - base * (disc / 100) : base;

          return (
            <div
              key={product._id}
              className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))] overflow-hidden flex flex-col"
            >
              <Link
                to={`/product/${product._id}`}
                state={{ product }}
                className="aspect-square bg-[rgb(var(--surface))] overflow-hidden"
              >
                <img
                  src={product.image?.[0] || ""}
                  alt={product.name}
                  className="h-full w-full object-cover hover:scale-105 transition-transform duration-300"
                />
              </Link>

              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[rgb(var(--primary))]">
                    {inferProductSubCategory(product)}
                  </span>
                  <h3 className="text-base font-bold capitalize truncate mt-0.5">
                    {product.name}
                  </h3>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-base font-extrabold">₹{eff.toFixed(2)}</span>
                    {disc > 0 && (
                      <span className="text-xs line-through text-[rgb(var(--text-secondary))]">
                        ₹{base.toFixed(2)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleMoveToCart(product)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[rgb(var(--primary))] py-2.5 text-xs font-bold text-white cursor-pointer"
                  >
                    <FiShoppingCart size={14} /> Move to Cart
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(product)}
                    aria-label="Remove from wishlist"
                    className="p-2.5 rounded-xl border border-[rgb(var(--border))] text-[rgb(var(--danger))] hover:bg-red-500/10 cursor-pointer"
                  >
                    <FiTrash2 size={15} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Wishlist;
