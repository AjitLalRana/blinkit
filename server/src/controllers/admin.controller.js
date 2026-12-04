import mongoose from "mongoose";
import OrderModel from "../models/order.model.js";
import ProductModel from "../models/product.model.js";
import CategoryModel from "../models/category.model.js";
import SubCategoryModel from "../models/subCategory.model.js";
import UserModel from "../models/user.model.js";
import { uploadAvatarToCloudinary } from "../utils/uploadToCloudinary.js";

const isValidId = (id) => mongoose.Types.ObjectId.isValid(String(id || ""));

const ALLOWED_ORDER_STATUSES = [
  "Processing",
  "Confirmed",
  "Packed",
  "Shipped",
  "Delivered",
  "Cancelled",
];

// ==================== OVERVIEW & ANALYTICS ====================
export const getAdminOverview = async (_req, res) => {
  try {
    const [
      orders,
      totalProducts,
      draftProducts,
      lowStockItems,
      totalUsers,
      totalCategories,
      totalSubCategories,
    ] = await Promise.all([
      OrderModel.find({})
        .populate("userId", "name email")
        .sort({ createdAt: -1 }),
      ProductModel.countDocuments({}),
      ProductModel.countDocuments({ publish: false }),
      ProductModel.find({
        stock: { $ne: null, $lte: 5 },
      })
        .select("name stock price image publish")
        .sort({ stock: 1 })
        .limit(8),
      UserModel.countDocuments({ role: "USER" }),
      CategoryModel.countDocuments({}),
      SubCategoryModel.countDocuments({}),
    ]);

    const statusCounts = {
      Processing: 0,
      Confirmed: 0,
      Packed: 0,
      Shipped: 0,
      Delivered: 0,
      Cancelled: 0,
    };

    let totalRevenue = 0;
    for (const order of orders) {
      const st = order.orderStatus || "Confirmed";
      if (statusCounts[st] !== undefined) {
        statusCounts[st] += 1;
      }
      if (st !== "Cancelled") {
        totalRevenue += Number(order.totalAmt) || 0;
      }
    }

    const pendingOrdersCount =
      statusCounts.Processing + statusCounts.Confirmed + statusCounts.Packed;

    return res.status(200).json({
      success: true,
      data: {
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        totalOrders: orders.length,
        pendingOrdersCount,
        deliveredOrdersCount: statusCounts.Delivered,
        totalProducts,
        draftProducts,
        totalUsers,
        totalCategories,
        totalSubCategories,
        statusCounts,
        lowStockItems,
        recentOrders: orders.slice(0, 6),
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==================== ORDER PROCESSING ====================
export const getAllOrdersAdmin = async (req, res) => {
  try {
    const { status, paymentStatus, search } = req.query;
    const query = {};

    if (status && status !== "All" && ALLOWED_ORDER_STATUSES.includes(status)) {
      query.orderStatus = status;
    }
    if (paymentStatus && paymentStatus !== "All") {
      query.payment_status = paymentStatus;
    }

    let orders = await OrderModel.find(query)
      .populate("userId", "name email mobile")
      .sort({ createdAt: -1 });

    if (search && String(search).trim()) {
      const q = String(search).trim().toLowerCase();
      orders = orders.filter((ord) => {
        const hay = `${ord.orderId || ""} ${ord.paymentId || ""} ${
          ord.userId?.name || ""
        } ${ord.userId?.email || ""} ${
          ord.shippingAddressSnapshot?.fullName || ""
        } ${ord.shippingAddressSnapshot?.city || ""}`.toLowerCase();
        return hay.includes(q);
      });
    }

    return res.status(200).json({ success: true, data: orders });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateOrderStatusAdmin = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { orderStatus, payment_status } = req.body || {};

    if (!isValidId(orderId)) {
      return res.status(400).json({ success: false, message: "Invalid order ID" });
    }
    if (!ALLOWED_ORDER_STATUSES.includes(orderStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status value",
      });
    }

    const order = await OrderModel.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    const prevStatus = order.orderStatus;
    if (prevStatus === "Cancelled" && orderStatus !== "Cancelled") {
      return res.status(400).json({
        success: false,
        message: "Cancelled orders cannot be reopened",
      });
    }

    order.orderStatus = orderStatus;

    if (payment_status && ["pending", "cod_pending", "paid", "failed", "refunded"].includes(payment_status)) {
      order.payment_status = payment_status;
    } else if (orderStatus === "Delivered" && order.payment_status === "cod_pending") {
      order.payment_status = "paid";
    } else if (orderStatus === "Cancelled" && order.payment_status === "paid") {
      order.payment_status = "refunded";
    }

    // Restore stock once when transitioning into Cancelled
    if (orderStatus === "Cancelled" && prevStatus !== "Cancelled") {
      for (const item of order.items || []) {
        await ProductModel.findByIdAndUpdate(item.productId, {
          $inc: { stock: item.quantity },
        });
      }
    }

    await order.save();
    const populated = await order.populate("userId", "name email mobile");

    return res.status(200).json({
      success: true,
      message: `Order marked as ${orderStatus}`,
      data: populated,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==================== PRODUCTS ====================
export const getAllProductsAdmin = async (_req, res) => {
  try {
    const products = await ProductModel.find({})
      .populate("category subCategory")
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: products });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==================== CATEGORIES ====================
export const getCategoriesAdmin = async (_req, res) => {
  try {
    const categories = await CategoryModel.find({}).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: categories });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const createCategoryAdmin = async (req, res) => {
  try {
    const name = String(req.body?.name || "").trim();
    const imageUrlBody = String(req.body?.imageUrl || "").trim();
    if (!name) {
      return res.status(400).json({ success: false, message: "Category name is required" });
    }

    let imageUrl = imageUrlBody;
    let publicId = "";
    if (req.file?.buffer) {
      const uploaded = await uploadAvatarToCloudinary(req.file.buffer);
      imageUrl = uploaded?.secure_url || uploaded?.url || "";
      publicId = uploaded?.public_id || "";
    }

    const created = await CategoryModel.create({
      name,
      image: imageUrl,
      public_id: publicId,
    });

    return res.status(201).json({
      success: true,
      message: "Category created successfully",
      data: created,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateCategoryAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: "Invalid category ID" });
    }

    const updates = {};
    if (req.body?.name !== undefined) {
      const clean = String(req.body.name).trim();
      if (!clean) {
        return res.status(400).json({ success: false, message: "Category name cannot be empty" });
      }
      updates.name = clean;
    }
    if (req.body?.imageUrl !== undefined) {
      updates.image = String(req.body.imageUrl).trim();
    }
    if (req.file?.buffer) {
      const uploaded = await uploadAvatarToCloudinary(req.file.buffer);
      updates.image = uploaded?.secure_url || uploaded?.url || "";
      updates.public_id = uploaded?.public_id || "";
    }

    const updated = await CategoryModel.findByIdAndUpdate(id, { $set: updates }, { new: true });
    if (!updated) {
      return res.status(404).json({ success: false, message: "Category not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Category updated",
      data: updated,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteCategoryAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: "Invalid category ID" });
    }
    const deleted = await CategoryModel.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Category not found" });
    }
    return res.status(200).json({ success: true, message: "Category deleted" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==================== SUB-CATEGORIES ====================
export const getSubCategoriesAdmin = async (_req, res) => {
  try {
    const subCategories = await SubCategoryModel.find({})
      .populate("category", "name")
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: subCategories });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const createSubCategoryAdmin = async (req, res) => {
  try {
    const name = String(req.body?.name || "").trim();
    const categoryId = req.body?.categoryId;
    const imageUrlBody = String(req.body?.imageUrl || "").trim();

    if (!name) {
      return res.status(400).json({ success: false, message: "Sub-category name is required" });
    }

    let imageUrl = imageUrlBody;
    if (req.file?.buffer) {
      const uploaded = await uploadAvatarToCloudinary(req.file.buffer);
      imageUrl = uploaded?.secure_url || uploaded?.url || "";
    }

    const categoryArr = categoryId && isValidId(categoryId) ? [categoryId] : [];
    const created = await SubCategoryModel.create({
      name,
      image: imageUrl,
      category: categoryArr,
    });

    const populated = await created.populate("category", "name");
    return res.status(201).json({
      success: true,
      message: "Sub-category created successfully",
      data: populated,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateSubCategoryAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: "Invalid sub-category ID" });
    }

    const updates = {};
    if (req.body?.name !== undefined) {
      updates.name = String(req.body.name).trim();
    }
    if (req.body?.categoryId !== undefined) {
      updates.category = isValidId(req.body.categoryId) ? [req.body.categoryId] : [];
    }
    if (req.body?.imageUrl !== undefined) {
      updates.image = String(req.body.imageUrl).trim();
    }
    if (req.file?.buffer) {
      const uploaded = await uploadAvatarToCloudinary(req.file.buffer);
      updates.image = uploaded?.secure_url || uploaded?.url || "";
    }

    const updated = await SubCategoryModel.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true }
    ).populate("category", "name");

    if (!updated) {
      return res.status(404).json({ success: false, message: "Sub-category not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Sub-category updated",
      data: updated,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteSubCategoryAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: "Invalid sub-category ID" });
    }
    const deleted = await SubCategoryModel.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Sub-category not found" });
    }
    return res.status(200).json({ success: true, message: "Sub-category deleted" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==================== USERS / CUSTOMERS ====================
export const getAllUsersAdmin = async (_req, res) => {
  try {
    const users = await UserModel.find({})
      .select("-password -refresh_token -forgot_password_otp -forgot_password_expiry -paymentMethods")
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: users });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateUserStatusAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, role } = req.body || {};

    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: "Invalid user ID" });
    }

    if (String(id) === String(req.userId) && status && status !== "Active") {
      return res.status(400).json({
        success: false,
        message: "You cannot suspend your own active admin session",
      });
    }

    const updates = {};
    if (status && ["Active", "Inactive", "Suspended"].includes(status)) {
      updates.status = status;
    }
    if (role && ["USER", "ADMIN"].includes(role) && String(id) !== String(req.userId)) {
      updates.role = role;
    }

    const updated = await UserModel.findByIdAndUpdate(id, { $set: updates }, { new: true }).select(
      "-password -refresh_token -forgot_password_otp -forgot_password_expiry -paymentMethods"
    );

    if (!updated) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    return res.status(200).json({
      success: true,
      message: "User updated",
      data: updated,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
