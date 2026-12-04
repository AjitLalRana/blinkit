import { useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { FiLock, FiMinus, FiPlus, FiShoppingBag, FiTag, FiTrash2 } from "react-icons/fi";
import { toast } from "react-toastify";
import api from "../config/axios.config";
import {
  loadCart,
  removeCartItemLocal,
  selectCartItems,
  updateCartQtyLocal,
} from "../store/reducres/cartSlice";
import { inferProductSubCategory } from "../config/decorThemes";
import PaymentGatewayModal from "../components/PaymentGatewayModal";

const DISPLAY = "'Anton', 'Impact', 'Arial Narrow', sans-serif";

const Cart = () => {
  const dispatch = useDispatch();
  const user = useSelector((state) => state?.userReducer?.user);
  const cartItems = useSelector(selectCartItems);

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const summary = useMemo(() => {
    let subtotal = 0;
    let savings = 0;

    for (const item of cartItems) {
      const prod = item.productId || {};
      const qty = item.quantity || 1;
      const base = Number(prod.price) || 0;
      const disc = Number(prod.discount) || 0;
      const eff = disc > 0 ? base - base * (disc / 100) : base;
      subtotal += eff * qty;
      savings += (base - eff) * qty;
    }

    let promoDiscount = 0;
    if (appliedCoupon === "WELCOME10") {
      promoDiscount = subtotal * 0.1;
    } else if (appliedCoupon === "DECOR15" && subtotal >= 150) {
      promoDiscount = subtotal * 0.15;
    }

    const afterPromo = Math.max(0, subtotal - promoDiscount);
    const shipping = afterPromo >= 150 || afterPromo === 0 ? 0 : 12;
    const tax = afterPromo * 0.08;
    const total = afterPromo + shipping + tax;

    return { subtotal, savings, promoDiscount, shipping, tax, total };
  }, [cartItems, appliedCoupon]);

  const handleQty = async (item, nextQty) => {
    if (!user) {
      dispatch(updateCartQtyLocal({ cartItemId: item._id, quantity: nextQty }));
      return;
    }

    try {
      await api.patch("/account/cart/update", {
        cartItemId: item._id,
        quantity: nextQty,
      });
      const res = await api.get("/account/cart");
      if (res?.data?.success) dispatch(loadCart(res.data.data));
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not update quantity");
    }
  };

  const handleRemove = async (item) => {
    if (!user) {
      dispatch(removeCartItemLocal(item._id));
      return;
    }

    try {
      await api.delete(`/account/cart/remove/${item._id}`);
      const res = await api.get("/account/cart");
      if (res?.data?.success) dispatch(loadCart(res.data.data));
      toast.info("Removed from cart");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not remove item");
    }
  };

  const handleApplyCoupon = (e) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (code === "WELCOME10") {
      setAppliedCoupon(code);
      toast.success("WELCOME10 applied (10% off)");
    } else if (code === "DECOR15") {
      if (summary.subtotal < 150) {
        toast.error("DECOR15 requires a ₹150+ subtotal");
        return;
      }
      setAppliedCoupon(code);
      toast.success("DECOR15 applied (15% off)");
    } else {
      toast.error("Try WELCOME10 or DECOR15");
    }
  };

  if (cartItems.length === 0) {
    return (
      <div className="py-14 text-center space-y-4">
        <div className="mx-auto h-16 w-16 rounded-2xl bg-[rgb(var(--accent-soft))] text-[rgb(var(--primary))] flex items-center justify-center">
          <FiShoppingBag size={28} />
        </div>
        <h2 className="text-3xl uppercase" style={{ fontFamily: DISPLAY }}>
          Your Cart Is Empty
        </h2>
        <p className="text-sm text-[rgb(var(--text-secondary))] max-w-md mx-auto">
          Explore our curated Living Room, Bedroom, Decor, and Kitchen collections
          to furnish your space.
        </p>
        <Link
          to="/products"
          className="inline-block rounded-full bg-[rgb(var(--primary))] px-6 py-3 text-sm font-bold text-white"
        >
          Explore Collections
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[rgb(var(--border))] pb-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[rgb(var(--primary))]">
            Shopping Bag
          </p>
          <h2 className="text-3xl uppercase mt-1" style={{ fontFamily: DISPLAY }}>
            Your Curated Cart
          </h2>
        </div>
        <span className="text-xs font-semibold text-[rgb(var(--text-secondary))]">
          Free shipping on orders over ₹150
        </span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Items */}
        <div className="xl:col-span-2 space-y-4">
          {cartItems.map((item) => {
            const prod = item.productId || {};
            const base = Number(prod.price) || 0;
            const disc = Number(prod.discount) || 0;
            const eff = disc > 0 ? base - base * (disc / 100) : base;
            const qty = item.quantity || 1;

            return (
              <div
                key={item._id}
                className="flex flex-col sm:flex-row items-start sm:items-center gap-4 rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))] p-4"
              >
                <Link
                  to={`/product/${prod._id}`}
                  state={{ product: prod }}
                  className="h-24 w-24 rounded-xl overflow-hidden bg-[rgb(var(--surface))] shrink-0"
                >
                  <img
                    src={prod.image?.[0] || ""}
                    alt={prod.name}
                    className="h-full w-full object-cover"
                  />
                </Link>

                <div className="flex-1 min-w-0 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[rgb(var(--primary))]">
                    {inferProductSubCategory(prod)}
                  </span>
                  <Link
                    to={`/product/${prod._id}`}
                    state={{ product: prod }}
                    className="block text-base font-bold capitalize truncate hover:underline"
                  >
                    {prod.name}
                  </Link>
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-extrabold">₹{eff.toFixed(2)}</span>
                    {disc > 0 && (
                      <span className="text-xs line-through text-[rgb(var(--text-secondary))]">
                        ₹{base.toFixed(2)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 self-end sm:self-center">
                  <div className="flex items-center rounded-full border border-[rgb(var(--border))] bg-[rgb(var(--surface))]">
                    <button
                      type="button"
                      onClick={() => handleQty(item, qty - 1)}
                      aria-label="Decrease quantity"
                      className="p-2 hover:text-[rgb(var(--primary))] cursor-pointer"
                    >
                      <FiMinus size={14} />
                    </button>
                    <span className="px-3 text-sm font-bold">{qty}</span>
                    <button
                      type="button"
                      onClick={() => handleQty(item, qty + 1)}
                      aria-label="Increase quantity"
                      className="p-2 hover:text-[rgb(var(--primary))] cursor-pointer"
                    >
                      <FiPlus size={14} />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemove(item)}
                    aria-label="Remove item"
                    className="p-2 text-[rgb(var(--danger))] hover:bg-red-500/10 rounded-full cursor-pointer"
                  >
                    <FiTrash2 size={16} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Summary */}
        <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))] p-5 space-y-5 h-fit">
          <h3 className="text-lg font-bold">Order Summary</h3>

          <form onSubmit={handleApplyCoupon} className="flex gap-2">
            <div className="relative flex-1">
              <FiTag
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[rgb(var(--text-secondary))]"
              />
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="WELCOME10 or DECOR15"
                className="w-full rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] pl-9 pr-3 py-2 text-xs outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-[#2A1810] text-[#F1E4D0] px-4 py-2 text-xs font-bold cursor-pointer"
            >
              Apply
            </button>
          </form>

          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between text-[rgb(var(--text-secondary))]">
              <span>Subtotal</span>
              <span>₹{summary.subtotal.toFixed(2)}</span>
            </div>
            {summary.savings > 0 && (
              <div className="flex justify-between text-green-600 font-medium">
                <span>Product Savings</span>
                <span>-₹{summary.savings.toFixed(2)}</span>
              </div>
            )}
            {summary.promoDiscount > 0 && (
              <div className="flex justify-between text-green-600 font-medium">
                <span>Promo ({appliedCoupon})</span>
                <span>-₹{summary.promoDiscount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-[rgb(var(--text-secondary))]">
              <span>Shipping</span>
              <span>{summary.shipping === 0 ? "Free" : `₹${summary.shipping.toFixed(2)}`}</span>
            </div>
            <div className="flex justify-between text-[rgb(var(--text-secondary))]">
              <span>Estimated Tax (8%)</span>
              <span>₹{summary.tax.toFixed(2)}</span>
            </div>
            <div className="flex justify-between pt-3 border-t border-[rgb(var(--border))] text-lg font-extrabold">
              <span>Total</span>
              <span className="text-[rgb(var(--primary))]">₹{summary.total.toFixed(2)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCheckoutOpen(true)}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-[rgb(var(--primary))] hover:bg-[rgb(var(--primary-hover))] py-3.5 text-sm font-bold text-white shadow-lg cursor-pointer transition-colors"
          >
            <FiLock size={15} />
            Proceed to Secure Checkout
          </button>
        </div>
      </div>

      <PaymentGatewayModal
        isOpen={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        items={cartItems}
        couponCode={appliedCoupon}
      />
    </div>
  );
};

export default Cart;
