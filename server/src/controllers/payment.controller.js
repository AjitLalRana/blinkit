import crypto from "crypto";
import mongoose from "mongoose";
import ProductModel from "../models/product.model.js";
import OrderModel from "../models/order.model.js";
import AddressModel from "../models/address.model.js";
import CartProductModel from "../models/cartProduct.model.js";
import UserModel from "../models/user.model.js";

const PROMO_CODES = {
  WELCOME10: { rate: 0.1, minSubtotal: 0, label: "10% Welcome Discount" },
  DECOR15: { rate: 0.15, minSubtotal: 150, label: "15% Home Refresh Discount" },
};

const isValidId = (id) => mongoose.Types.ObjectId.isValid(String(id || ""));

function getPaymentSecret() {
  return process.env.PAYMENT_SECRET || process.env.JWT_ACCESS_SECRET || "homedecor-dev-secret";
}

function signPayload(payload) {
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", getPaymentSecret()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

function verifyPayload(token) {
  if (!token || typeof token !== "string" || !token.includes(".")) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;

  const expected = crypto
    .createHmac("sha256", getPaymentSecret())
    .update(body)
    .digest("base64url");

  const sigBuf = Buffer.from(sig, "utf8");
  const expBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    return JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return null;
  }
}

function isValidLuhn(cardNumber) {
  const digits = String(cardNumber || "").replace(/\D/g, "");
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let doubleNext = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i]);
    if (doubleNext) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    doubleNext = !doubleNext;
  }
  return sum % 10 === 0;
}

function detectCardBrand(digits) {
  if (/^4/.test(digits)) return "Visa";
  if (/^(5[1-5]|2[2-7])/.test(digits)) return "Mastercard";
  if (/^3[47]/.test(digits)) return "Amex";
  if (/^(60|65|81|82)/.test(digits)) return "RuPay";
  return "Card";
}

function isExpiryValid(monthStr, yearStr) {
  const month = Number(monthStr);
  let year = Number(yearStr);
  if (!Number.isInteger(month) || month < 1 || month > 12) return false;
  if (!Number.isInteger(year)) return false;
  if (year < 100) year += 2000;
  const now = new Date();
  const curYear = now.getFullYear();
  const curMonth = now.getMonth() + 1;
  return year > curYear || (year === curYear && month >= curMonth);
}

function roundMoney(num) {
  return Math.round((Number(num) + Number.EPSILON) * 100) / 100;
}

// ==================== SAVED PAYMENT METHODS ====================
export const getSavedPaymentMethods = async (req, res) => {
  try {
    const user = await UserModel.findById(req.userId).select("paymentMethods");
    const methods = (user?.paymentMethods || []).map((m) => ({
      _id: m._id,
      label: m.label,
      brand: m.brand,
      last4: m.last4,
      expiryMonth: m.expiryMonth,
      expiryYear: m.expiryYear,
      holderName: m.holderName,
      isDefault: m.isDefault,
    }));
    return res.status(200).json({ success: true, data: methods });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const addPaymentMethod = async (req, res) => {
  try {
    const {
      cardNumber,
      expiryMonth,
      expiryYear,
      holderName,
      label = "Personal Card",
      isDefault = false,
    } = req.body || {};

    const digits = String(cardNumber || "").replace(/\D/g, "");
    if (!isValidLuhn(digits)) {
      return res.status(400).json({ success: false, message: "Invalid card number" });
    }
    if (!isExpiryValid(expiryMonth, expiryYear)) {
      return res.status(400).json({ success: false, message: "Card expiry is invalid or expired" });
    }
    const cleanHolder = String(holderName || "").trim();
    if (cleanHolder.length < 2) {
      return res.status(400).json({ success: false, message: "Cardholder name is required" });
    }

    const brand = detectCardBrand(digits);
    const last4 = digits.slice(-4);
    const paddedMonth = String(Number(expiryMonth)).padStart(2, "0");
    const fullYear = String(Number(expiryYear) < 100 ? Number(expiryYear) + 2000 : Number(expiryYear));
    const tokenHash = crypto
      .createHmac("sha256", getPaymentSecret())
      .update(`${req.userId}:${digits}`)
      .digest("hex");

    const user = await UserModel.findById(req.userId).select("paymentMethods");
    const duplicate = user.paymentMethods?.find((m) => m.tokenHash === tokenHash);
    if (duplicate) {
      return res.status(409).json({ success: false, message: "This card is already saved" });
    }

    const makeDefault = Boolean(isDefault) || (user.paymentMethods?.length || 0) === 0;
    if (makeDefault) {
      user.paymentMethods.forEach((m) => {
        m.isDefault = false;
      });
    }

    user.paymentMethods.push({
      label: String(label).trim() || "Personal Card",
      brand,
      last4,
      expiryMonth: paddedMonth,
      expiryYear: fullYear,
      holderName: cleanHolder,
      tokenHash,
      isDefault: makeDefault,
    });

    await user.save();
    const added = user.paymentMethods[user.paymentMethods.length - 1];
    return res.status(201).json({
      success: true,
      message: "Card saved securely",
      data: {
        _id: added._id,
        label: added.label,
        brand: added.brand,
        last4: added.last4,
        expiryMonth: added.expiryMonth,
        expiryYear: added.expiryYear,
        holderName: added.holderName,
        isDefault: added.isDefault,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const deletePaymentMethod = async (req, res) => {
  try {
    const { methodId } = req.params;
    if (!isValidId(methodId)) {
      return res.status(400).json({ success: false, message: "Invalid payment method ID" });
    }

    const updated = await UserModel.findByIdAndUpdate(
      req.userId,
      { $pull: { paymentMethods: { _id: methodId } } },
      { new: true }
    ).select("paymentMethods");

    return res.status(200).json({
      success: true,
      message: "Payment method removed",
      data: (updated?.paymentMethods || []).map((m) => ({
        _id: m._id,
        label: m.label,
        brand: m.brand,
        last4: m.last4,
        expiryMonth: m.expiryMonth,
        expiryYear: m.expiryYear,
        holderName: m.holderName,
        isDefault: m.isDefault,
      })),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==================== SECURE PAYMENT GATEWAY ====================
export const createPaymentSession = async (req, res) => {
  try {
    const { items = [], addressId, couponCode = "" } = req.body || {};
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: "Cart items are required" });
    }
    if (!isValidId(addressId)) {
      return res.status(400).json({ success: false, message: "Valid delivery address is required" });
    }

    const address = await AddressModel.findOne({
      _id: addressId,
      userId: req.userId,
      status: true,
    });
    if (!address) {
      return res.status(404).json({ success: false, message: "Delivery address not found" });
    }

    const normalizedItems = [];
    let subTotalAmt = 0;

    for (const entry of items) {
      if (!isValidId(entry?.productId)) {
        return res.status(400).json({ success: false, message: "Invalid product in checkout" });
      }
      const qty = Math.floor(Number(entry.quantity) || 0);
      if (qty < 1 || qty > 20) {
        return res.status(400).json({ success: false, message: "Invalid item quantity" });
      }

      const product = await ProductModel.findById(entry.productId);
      if (!product || !product.publish) {
        return res.status(404).json({ success: false, message: "One or more products are unavailable" });
      }
      if (product.stock !== null && product.stock !== undefined && product.stock < qty) {
        return res.status(400).json({
          success: false,
          message: `${product.name} only has ${product.stock} left in stock`,
        });
      }

      const basePrice = Number(product.price) || 0;
      const discountPct = Number(product.discount) || 0;
      const unitPrice = roundMoney(
        discountPct > 0 ? basePrice - basePrice * (discountPct / 100) : basePrice
      );
      const lineTotal = roundMoney(unitPrice * qty);
      subTotalAmt = roundMoney(subTotalAmt + lineTotal);

      normalizedItems.push({
        productId: String(product._id),
        name: product.name,
        image: product.image || [],
        unitPrice,
        discount: discountPct,
        quantity: qty,
        lineTotal,
      });
    }

    const code = String(couponCode || "").trim().toUpperCase();
    let promoDiscount = 0;
    let appliedCoupon = "";
    if (code && PROMO_CODES[code]) {
      const rule = PROMO_CODES[code];
      if (subTotalAmt < rule.minSubtotal) {
        return res.status(400).json({
          success: false,
          message: `Code ${code} requires a minimum order of ₹${rule.minSubtotal}`,
        });
      }
      promoDiscount = roundMoney(subTotalAmt * rule.rate);
      appliedCoupon = code;
    } else if (code) {
      return res.status(400).json({ success: false, message: "Invalid promo code" });
    }

    const afterDiscount = Math.max(0, roundMoney(subTotalAmt - promoDiscount));
    const shippingAmt = afterDiscount >= 150 || afterDiscount === 0 ? 0 : 12;
    const taxAmt = roundMoney(afterDiscount * 0.08);
    const totalAmt = roundMoney(afterDiscount + shippingAmt + taxAmt);

    const sessionPayload = {
      sessionId: `PAYSESS-${crypto.randomBytes(6).toString("hex").toUpperCase()}`,
      userId: String(req.userId),
      addressId: String(address._id),
      items: normalizedItems,
      subTotalAmt,
      discountAmt: promoDiscount,
      shippingAmt,
      taxAmt,
      totalAmt,
      couponCode: appliedCoupon,
      exp: Date.now() + 15 * 60 * 1000,
    };

    const sessionToken = signPayload(sessionPayload);

    return res.status(200).json({
      success: true,
      data: {
        sessionToken,
        summary: {
          sessionId: sessionPayload.sessionId,
          items: normalizedItems,
          subTotalAmt,
          discountAmt: promoDiscount,
          shippingAmt,
          taxAmt,
          totalAmt,
          couponCode: appliedCoupon,
          expiresAt: sessionPayload.exp,
        },
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const verifyAndPay = async (req, res) => {
  const decremented = [];
  try {
    const {
      sessionToken,
      paymentMethodType = "card",
      cardDetails,
      savedMethodId,
      upiId,
      saveCard = false,
      idempotencyKey,
    } = req.body || {};

    if (!idempotencyKey || String(idempotencyKey).length < 8) {
      return res.status(400).json({ success: false, message: "Idempotency key is required" });
    }

    const existingOrder = await OrderModel.findOne({
      idempotencyKey: String(idempotencyKey),
      userId: req.userId,
    });
    if (existingOrder) {
      return res.status(200).json({
        success: true,
        message: "Order already processed",
        data: existingOrder,
      });
    }

    const session = verifyPayload(sessionToken);
    if (!session || session.userId !== String(req.userId)) {
      return res.status(401).json({
        success: false,
        message: "Invalid or tampered payment session",
      });
    }
    if (Date.now() > session.exp) {
      return res.status(400).json({
        success: false,
        message: "Checkout session expired. Please retry.",
      });
    }

    const address = await AddressModel.findOne({
      _id: session.addressId,
      userId: req.userId,
      status: true,
    });
    if (!address) {
      return res.status(404).json({ success: false, message: "Delivery address missing" });
    }

    let paymentDetailsMasked = "";
    let paymentStatus = "paid";
    const methodType = String(paymentMethodType).toLowerCase();

    if (methodType === "card") {
      if (savedMethodId) {
        if (!isValidId(savedMethodId)) {
          return res.status(400).json({ success: false, message: "Invalid saved card" });
        }
        const user = await UserModel.findById(req.userId).select("paymentMethods");
        const saved = user?.paymentMethods?.id(savedMethodId);
        if (!saved) {
          return res.status(404).json({ success: false, message: "Saved card not found" });
        }
        const cvv = String(cardDetails?.cvv || "").replace(/\D/g, "");
        if (cvv.length < 3 || cvv.length > 4) {
          return res.status(400).json({ success: false, message: "Enter 3 or 4 digit security CVV" });
        }
        paymentDetailsMasked = `${saved.brand} •••• ${saved.last4}`;
      } else {
        const digits = String(cardDetails?.cardNumber || "").replace(/\D/g, "");
        const cvv = String(cardDetails?.cvv || "").replace(/\D/g, "");
        const holder = String(cardDetails?.holderName || "").trim();
        if (!isValidLuhn(digits)) {
          return res.status(400).json({ success: false, message: "Card number failed validation" });
        }
        if (!isExpiryValid(cardDetails?.expiryMonth, cardDetails?.expiryYear)) {
          return res.status(400).json({ success: false, message: "Card is expired or invalid" });
        }
        if (cvv.length < 3 || cvv.length > 4) {
          return res.status(400).json({ success: false, message: "Invalid CVV code" });
        }
        if (holder.length < 2) {
          return res.status(400).json({ success: false, message: "Cardholder name is required" });
        }
        const brand = detectCardBrand(digits);
        const last4 = digits.slice(-4);
        paymentDetailsMasked = `${brand} •••• ${last4}`;

        if (saveCard) {
          const tokenHash = crypto
            .createHmac("sha256", getPaymentSecret())
            .update(`${req.userId}:${digits}`)
            .digest("hex");
          const user = await UserModel.findById(req.userId).select("paymentMethods");
          const alreadySaved = user?.paymentMethods?.some((m) => m.tokenHash === tokenHash);
          if (user && !alreadySaved) {
            user.paymentMethods.push({
              label: "Checkout Card",
              brand,
              last4,
              expiryMonth: String(Number(cardDetails.expiryMonth)).padStart(2, "0"),
              expiryYear: String(
                Number(cardDetails.expiryYear) < 100
                  ? Number(cardDetails.expiryYear) + 2000
                  : Number(cardDetails.expiryYear)
              ),
              holderName: holder,
              tokenHash,
              isDefault: user.paymentMethods.length === 0,
            });
            await user.save();
          }
        }
      }
    } else if (methodType === "upi") {
      const cleanUpi = String(upiId || "").trim().toLowerCase();
      if (!/^[a-z0-9._-]{2,64}@[a-z]{2,32}$/i.test(cleanUpi)) {
        return res.status(400).json({ success: false, message: "Enter a valid UPI ID (e.g. name@okaxis)" });
      }
      const [handle, bank] = cleanUpi.split("@");
      paymentDetailsMasked = `UPI ${handle.slice(0, 2)}***@${bank}`;
    } else if (methodType === "cod") {
      paymentStatus = "cod_pending";
      paymentDetailsMasked = "Cash on Delivery";
    } else {
      return res.status(400).json({ success: false, message: "Unsupported payment method" });
    }

    // Atomically reserve stock for each item
    for (const item of session.items) {
      const updatedProd = await ProductModel.findOneAndUpdate(
        {
          _id: item.productId,
          publish: true,
          $or: [
            { stock: null },
            { stock: { $gte: item.quantity } },
          ],
        },
        { $inc: { stock: -item.quantity } },
        { new: true }
      );
      if (!updatedProd) {
        // Roll back previously decremented stock
        for (const prev of decremented) {
          await ProductModel.findByIdAndUpdate(prev.productId, {
            $inc: { stock: prev.quantity },
          });
        }
        return res.status(409).json({
          success: false,
          message: `${item.name} is no longer available in requested quantity`,
        });
      }
      decremented.push({ productId: item.productId, quantity: item.quantity });
    }

    const orderId = `HD-${Date.now().toString(36).toUpperCase()}-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;
    const paymentId = `TXN-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
    const paymentSignature = crypto
      .createHmac("sha256", getPaymentSecret())
      .update(`${orderId}:${paymentId}:${session.userId}:${session.totalAmt}`)
      .digest("hex");

    const firstItem = session.items[0];
    const order = await OrderModel.create({
      userId: req.userId,
      orderId,
      productId: firstItem.productId,
      product_details: {
        name:
          session.items.length > 1
            ? `${firstItem.name} + ${session.items.length - 1} more`
            : firstItem.name,
        image: firstItem.image,
      },
      items: session.items,
      paymentId,
      paymentMethod: methodType,
      paymentDetailsMasked,
      paymentSignature,
      idempotencyKey: String(idempotencyKey),
      payment_status: paymentStatus,
      orderStatus: "Confirmed",
      delivery_address: address._id,
      shippingAddressSnapshot: {
        label: address.label,
        fullName: address.fullName,
        address_line: address.address_line,
        city: address.city,
        state: address.state,
        pincode: address.pincode,
        country: address.country,
        mobile: String(address.mobile),
      },
      subTotalAmt: session.subTotalAmt,
      discountAmt: session.discountAmt,
      shippingAmt: session.shippingAmt,
      taxAmt: session.taxAmt,
      couponCode: session.couponCode,
      totalAmt: session.totalAmt,
    });

    const purchasedProductIds = session.items.map((i) => i.productId);
    await CartProductModel.deleteMany({
      userId: req.userId,
      productId: { $in: purchasedProductIds },
    });
    const remainingCart = await CartProductModel.find({ userId: req.userId }).select("_id");
    await UserModel.findByIdAndUpdate(req.userId, {
      $push: { orderHistory: order._id },
      $set: { shopping_cart: remainingCart.map((c) => c._id) },
    });

    return res.status(201).json({
      success: true,
      message:
        methodType === "cod"
          ? "Order confirmed with Cash on Delivery"
          : "Payment verified & order confirmed!",
      data: order,
    });
  } catch (error) {
    for (const prev of decremented) {
      await ProductModel.findByIdAndUpdate(prev.productId, {
        $inc: { stock: prev.quantity },
      }).catch(() => {});
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==================== ORDERS ====================
export const getMyOrders = async (req, res) => {
  try {
    const orders = await OrderModel.find({ userId: req.userId }).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: orders });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const cancelOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const order = await OrderModel.findOne({ _id: orderId, userId: req.userId });

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }
    if (!["Processing", "Confirmed"].includes(order.orderStatus)) {
      return res.status(400).json({
        success: false,
        message: `Order cannot be cancelled once ${order.orderStatus}`,
      });
    }

    order.orderStatus = "Cancelled";
    if (order.payment_status === "paid") {
      order.payment_status = "refunded";
    }
    await order.save();

    for (const item of order.items || []) {
      await ProductModel.findByIdAndUpdate(item.productId, {
        $inc: { stock: item.quantity },
      });
    }

    return res.status(200).json({
      success: true,
      message: "Order cancelled and stock restored",
      data: order,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
