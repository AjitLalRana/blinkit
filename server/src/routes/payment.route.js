import { Router } from "express";
import authMiddleware from "../middleware/auth.middleware.js";
import { createRateLimiter } from "../middleware/security.middleware.js";
import {
  addPaymentMethod,
  cancelOrder,
  createPaymentSession,
  deletePaymentMethod,
  getMyOrders,
  getSavedPaymentMethods,
  verifyAndPay,
} from "../controllers/payment.controller.js";

const router = Router();

const paymentLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 30,
  message: "Too many payment attempts. Please wait a few minutes.",
});

router.use(authMiddleware);

// Saved Payment Methods
router.get("/payment/methods", getSavedPaymentMethods);
router.post("/payment/methods", paymentLimiter, addPaymentMethod);
router.delete("/payment/methods/:methodId", deletePaymentMethod);

// Checkout Gateway
router.post("/payment/create-session", paymentLimiter, createPaymentSession);
router.post("/payment/verify-and-pay", paymentLimiter, verifyAndPay);

// Orders
router.get("/order/my-orders", getMyOrders);
router.patch("/order/cancel/:orderId", cancelOrder);

export default router;
