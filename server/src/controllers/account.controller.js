import mongoose from "mongoose";
import CartProductModel from "../models/cartProduct.model.js";
import ProductModel from "../models/product.model.js";
import UserModel from "../models/user.model.js";
import AddressModel from "../models/address.model.js";

const isValidId = (id) => mongoose.Types.ObjectId.isValid(String(id || ""));

// ==================== CART ====================
export const getCart = async (req, res) => {
  try {
    const items = await CartProductModel.find({ userId: req.userId })
      .populate("productId")
      .sort({ createdAt: -1 });
    const validItems = items.filter((item) => item.productId);
    return res.status(200).json({ success: true, data: validItems });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const addToCart = async (req, res) => {
  try {
    const { productId, quantity = 1 } = req.body || {};
    const qty = Math.max(1, Math.min(20, Math.floor(Number(quantity) || 1)));

    if (!isValidId(productId)) {
      return res.status(400).json({ success: false, message: "Invalid product ID" });
    }

    const product = await ProductModel.findById(productId);
    if (!product || !product.publish) {
      return res.status(404).json({ success: false, message: "Product not available" });
    }

    const existing = await CartProductModel.findOne({
      userId: req.userId,
      productId,
    });

    const targetQty = existing ? existing.quantity + qty : qty;
    if (product.stock !== null && product.stock !== undefined && targetQty > product.stock) {
      return res.status(400).json({
        success: false,
        message: `Only ${product.stock} left in stock`,
      });
    }

    let item;
    if (existing) {
      existing.quantity = targetQty;
      item = await existing.save();
    } else {
      item = await CartProductModel.create({
        userId: req.userId,
        productId,
        quantity: qty,
      });
      await UserModel.findByIdAndUpdate(req.userId, {
        $addToSet: { shopping_cart: item._id },
      });
    }

    const populated = await item.populate("productId");
    return res.status(200).json({
      success: true,
      message: "Added to cart",
      data: populated,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateCartQty = async (req, res) => {
  try {
    const { cartItemId, quantity } = req.body || {};
    const qty = Math.floor(Number(quantity));

    if (!isValidId(cartItemId)) {
      return res.status(400).json({ success: false, message: "Invalid cart item ID" });
    }

    const cartItem = await CartProductModel.findOne({
      _id: cartItemId,
      userId: req.userId,
    }).populate("productId");

    if (!cartItem) {
      return res.status(404).json({ success: false, message: "Cart item not found" });
    }

    if (qty <= 0) {
      await CartProductModel.deleteOne({ _id: cartItemId, userId: req.userId });
      await UserModel.findByIdAndUpdate(req.userId, {
        $pull: { shopping_cart: cartItemId },
      });
      return res.status(200).json({ success: true, removed: true, cartItemId });
    }

    const maxStock = cartItem.productId?.stock;
    if (maxStock !== null && maxStock !== undefined && qty > maxStock) {
      return res.status(400).json({
        success: false,
        message: `Only ${maxStock} available in stock`,
      });
    }

    cartItem.quantity = Math.min(20, qty);
    await cartItem.save();
    return res.status(200).json({ success: true, data: cartItem });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const removeFromCart = async (req, res) => {
  try {
    const { cartItemId } = req.params;
    if (!isValidId(cartItemId)) {
      return res.status(400).json({ success: false, message: "Invalid cart item ID" });
    }

    const deleted = await CartProductModel.findOneAndDelete({
      _id: cartItemId,
      userId: req.userId,
    });

    if (!deleted) {
      return res.status(404).json({ success: false, message: "Cart item not found" });
    }

    await UserModel.findByIdAndUpdate(req.userId, {
      $pull: { shopping_cart: cartItemId },
    });

    return res.status(200).json({ success: true, message: "Removed from cart" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==================== WISHLIST ====================
export const getWishlist = async (req, res) => {
  try {
    const user = await UserModel.findById(req.userId).populate("wishlist");
    const items = (user?.wishlist || []).filter((p) => p && p.publish !== false);
    return res.status(200).json({ success: true, data: items });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const toggleWishlist = async (req, res) => {
  try {
    const { productId } = req.body || {};
    if (!isValidId(productId)) {
      return res.status(400).json({ success: false, message: "Invalid product ID" });
    }

    const product = await ProductModel.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    const user = await UserModel.findById(req.userId).select("wishlist");
    const exists = user.wishlist?.some((id) => String(id) === String(productId));

    const updated = await UserModel.findByIdAndUpdate(
      req.userId,
      exists
        ? { $pull: { wishlist: productId } }
        : { $addToSet: { wishlist: productId } },
      { new: true }
    ).populate("wishlist");

    return res.status(200).json({
      success: true,
      added: !exists,
      message: exists ? "Removed from wishlist" : "Saved to wishlist",
      data: updated.wishlist || [],
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==================== ADDRESSES ====================
export const getAddresses = async (req, res) => {
  try {
    const addresses = await AddressModel.find({
      userId: req.userId,
      status: true,
    }).sort({ isDefault: -1, createdAt: -1 });
    return res.status(200).json({ success: true, data: addresses });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const addAddress = async (req, res) => {
  try {
    const {
      label = "Home",
      fullName = "",
      address_line,
      city,
      state,
      pincode,
      country = "India",
      mobile,
      isDefault = false,
    } = req.body || {};

    if (!address_line?.trim() || !city?.trim() || !state?.trim() || !pincode?.trim() || !mobile?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Address line, city, state, postal code, and mobile are required",
      });
    }

    const phoneDigits = String(mobile).replace(/\D/g, "");
    if (phoneDigits.length < 7 || phoneDigits.length > 15) {
      return res.status(400).json({ success: false, message: "Invalid mobile number" });
    }

    const existingCount = await AddressModel.countDocuments({
      userId: req.userId,
      status: true,
    });
    const shouldBeDefault = Boolean(isDefault) || existingCount === 0;

    if (shouldBeDefault) {
      await AddressModel.updateMany({ userId: req.userId }, { isDefault: false });
    }

    const address = await AddressModel.create({
      userId: req.userId,
      label,
      fullName: String(fullName).trim(),
      address_line: String(address_line).trim(),
      city: String(city).trim(),
      state: String(state).trim(),
      pincode: String(pincode).trim(),
      country: String(country).trim(),
      mobile: phoneDigits,
      isDefault: shouldBeDefault,
    });

    await UserModel.findByIdAndUpdate(req.userId, {
      $addToSet: { address_details: address._id },
    });

    return res.status(201).json({
      success: true,
      message: "Address added successfully",
      data: address,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateAddress = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: "Invalid address ID" });
    }

    const existing = await AddressModel.findOne({ _id: id, userId: req.userId, status: true });
    if (!existing) {
      return res.status(404).json({ success: false, message: "Address not found" });
    }

    const allowed = ["label", "fullName", "address_line", "city", "state", "pincode", "country", "mobile", "isDefault"];
    const updates = {};
    for (const key of allowed) {
      if (req.body?.[key] !== undefined) {
        updates[key] = typeof req.body[key] === "string" ? req.body[key].trim() : req.body[key];
      }
    }

    if (updates.mobile) {
      const digits = String(updates.mobile).replace(/\D/g, "");
      if (digits.length < 7 || digits.length > 15) {
        return res.status(400).json({ success: false, message: "Invalid mobile number" });
      }
      updates.mobile = digits;
    }

    if (updates.isDefault) {
      await AddressModel.updateMany({ userId: req.userId }, { isDefault: false });
    }

    const updated = await AddressModel.findOneAndUpdate(
      { _id: id, userId: req.userId },
      { $set: updates },
      { new: true }
    );

    return res.status(200).json({
      success: true,
      message: "Address updated",
      data: updated,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteAddress = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: "Invalid address ID" });
    }

    const deleted = await AddressModel.findOneAndDelete({
      _id: id,
      userId: req.userId,
    });

    if (!deleted) {
      return res.status(404).json({ success: false, message: "Address not found" });
    }

    await UserModel.findByIdAndUpdate(req.userId, {
      $pull: { address_details: id },
    });

    return res.status(200).json({ success: true, message: "Address removed" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
