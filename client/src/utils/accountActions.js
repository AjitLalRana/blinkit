import api from "../config/axios.config";
import {
  addCartItemLocal,
  loadCart,
  loadWishlist,
  resetAccountCollections,
  toggleWishlistLocal,
} from "../store/reducres/cartSlice";
import { loadOrders } from "../store/reducres/orderSlice";
import { logoutUser } from "../store/reducres/userSlice";

export async function addProductToCart({ dispatch, user, product, quantity = 1 }) {
  if (!product?._id) return { ok: false, message: "Invalid product" };

  if (!user) {
    dispatch(addCartItemLocal({ product, quantity }));
    return { ok: true, message: "Added to bag" };
  }

  try {
    const res = await api.post("/account/cart/add", {
      productId: product._id,
      quantity,
    });
    if (res?.data?.success) {
      const cartRes = await api.get("/account/cart");
      if (cartRes?.data?.success) {
        dispatch(loadCart(cartRes.data.data));
      }
      return { ok: true, message: res.data.message || "Added to bag" };
    }
    return { ok: false, message: res?.data?.message || "Failed to add item" };
  } catch (err) {
    return {
      ok: false,
      message: err?.response?.data?.message || "Could not add item to bag",
    };
  }
}

export async function toggleProductWishlist({ dispatch, user, product }) {
  if (!product?._id) return { ok: false, message: "Invalid product" };

  if (!user) {
    dispatch(toggleWishlistLocal(product));
    return { ok: true, message: "Updated wishlist" };
  }

  try {
    const res = await api.post("/account/wishlist/toggle", {
      productId: product._id,
    });
    if (res?.data?.success) {
      dispatch(loadWishlist(res.data.data || []));
      return {
        ok: true,
        added: res.data.added,
        message: res.data.message,
      };
    }
    return { ok: false, message: "Failed to update wishlist" };
  } catch (err) {
    return {
      ok: false,
      message: err?.response?.data?.message || "Could not update wishlist",
    };
  }
}

export async function performSecureLogout(dispatch) {
  try {
    await api.post("/user/logout");
  } catch {
    // Clear client state even if session already expired
  }
  dispatch(logoutUser());
  dispatch(resetAccountCollections());
  dispatch(loadOrders([]));
}
