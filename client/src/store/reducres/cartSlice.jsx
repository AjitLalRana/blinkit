import { createSlice } from "@reduxjs/toolkit";

const GUEST_CART_KEY = "homedecor_guest_cart";
const GUEST_WISHLIST_KEY = "homedecor_guest_wishlist";

const readStoredArray = (key) => {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeStoredArray = (key, data) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // ignore storage quota issues
  }
};

const initialState = {
  cart: readStoredArray(GUEST_CART_KEY),
  wishlist: readStoredArray(GUEST_WISHLIST_KEY),
  addresses: [],
  paymentMethods: [],
};

const cartSlice = createSlice({
  name: "Cart",
  initialState,
  reducers: {
    loadCart: (state, action) => {
      state.cart = Array.isArray(action.payload) ? action.payload : [];
    },
    addCartItemLocal: (state, action) => {
      const { product, quantity = 1 } = action.payload || {};
      if (!product?._id) return;
      const existing = state.cart.find(
        (item) => (item.productId?._id || item.productId) === product._id
      );
      if (existing) {
        existing.quantity = Math.min(20, (existing.quantity || 1) + quantity);
      } else {
        state.cart.unshift({
          _id: `local-${product._id}`,
          productId: product,
          quantity,
        });
      }
      writeStoredArray(GUEST_CART_KEY, state.cart);
    },
    updateCartQtyLocal: (state, action) => {
      const { cartItemId, quantity } = action.payload || {};
      if (quantity <= 0) {
        state.cart = state.cart.filter((item) => item._id !== cartItemId);
      } else {
        const target = state.cart.find((item) => item._id === cartItemId);
        if (target) target.quantity = Math.min(20, quantity);
      }
      writeStoredArray(GUEST_CART_KEY, state.cart);
    },
    removeCartItemLocal: (state, action) => {
      state.cart = state.cart.filter((item) => item._id !== action.payload);
      writeStoredArray(GUEST_CART_KEY, state.cart);
    },
    clearCartLocal: (state) => {
      state.cart = [];
      writeStoredArray(GUEST_CART_KEY, []);
    },
    loadWishlist: (state, action) => {
      state.wishlist = Array.isArray(action.payload) ? action.payload : [];
    },
    toggleWishlistLocal: (state, action) => {
      const product = action.payload;
      if (!product?._id) return;
      const exists = state.wishlist.some((p) => p._id === product._id);
      state.wishlist = exists
        ? state.wishlist.filter((p) => p._id !== product._id)
        : [product, ...state.wishlist];
      writeStoredArray(GUEST_WISHLIST_KEY, state.wishlist);
    },
    loadAddresses: (state, action) => {
      state.addresses = Array.isArray(action.payload) ? action.payload : [];
    },
    loadPaymentMethods: (state, action) => {
      state.paymentMethods = Array.isArray(action.payload) ? action.payload : [];
    },
    resetAccountCollections: (state) => {
      state.cart = readStoredArray(GUEST_CART_KEY);
      state.wishlist = readStoredArray(GUEST_WISHLIST_KEY);
      state.addresses = [];
      state.paymentMethods = [];
    },
  },
});

export default cartSlice.reducer;

export const {
  loadCart,
  addCartItemLocal,
  updateCartQtyLocal,
  removeCartItemLocal,
  clearCartLocal,
  loadWishlist,
  toggleWishlistLocal,
  loadAddresses,
  loadPaymentMethods,
  resetAccountCollections,
} = cartSlice.actions;

export const selectCartItems = (state) => state?.cartReducer?.cart || [];
export const selectCartCount = (state) =>
  (state?.cartReducer?.cart || []).reduce((acc, item) => acc + (item.quantity || 1), 0);
export const selectWishlist = (state) => state?.cartReducer?.wishlist || [];
export const selectAddresses = (state) => state?.cartReducer?.addresses || [];
export const selectPaymentMethods = (state) => state?.cartReducer?.paymentMethods || [];