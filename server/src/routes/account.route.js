import { Router } from "express";
import authMiddleware from "../middleware/auth.middleware.js";
import {
  addAddress,
  addToCart,
  deleteAddress,
  getAddresses,
  getCart,
  getWishlist,
  removeFromCart,
  toggleWishlist,
  updateAddress,
  updateCartQty,
} from "../controllers/account.controller.js";

const router = Router();

router.use(authMiddleware);

// Cart
router.get("/cart", getCart);
router.post("/cart/add", addToCart);
router.patch("/cart/update", updateCartQty);
router.delete("/cart/remove/:cartItemId", removeFromCart);

// Wishlist
router.get("/wishlist", getWishlist);
router.post("/wishlist/toggle", toggleWishlist);

// Addresses
router.get("/address", getAddresses);
router.post("/address/add", addAddress);
router.patch("/address/update/:id", updateAddress);
router.delete("/address/delete/:id", deleteAddress);

export default router;
