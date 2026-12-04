import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  FiCheckCircle,
  FiCreditCard,
  FiLock,
  FiMapPin,
  FiPlus,
  FiShield,
  FiSmartphone,
  FiTruck,
  FiX,
} from "react-icons/fi";
import { toast } from "react-toastify";
import api from "../config/axios.config";
import {
  loadAddresses,
  loadCart,
  loadPaymentMethods,
  selectAddresses,
  selectPaymentMethods,
} from "../store/reducres/cartSlice";
import { prependOrder } from "../store/reducres/orderSlice";

const DISPLAY = "'Anton', 'Impact', 'Arial Narrow', sans-serif";

function formatCardNumber(val) {
  const digits = val.replace(/\D/g, "").slice(0, 19);
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
}

function luhnCheck(num) {
  const digits = num.replace(/\D/g, "");
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let dbl = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i]);
    if (dbl) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}

const PaymentGatewayModal = ({
  isOpen,
  onClose,
  items = [],
  couponCode = "",
  onSuccess,
}) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const addresses = useSelector(selectAddresses);
  const savedCards = useSelector(selectPaymentMethods);

  const [step, setStep] = useState("address"); // address | payment | processing | receipt
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [newAddress, setNewAddress] = useState({
    label: "Home",
    fullName: "",
    address_line: "",
    city: "",
    state: "",
    pincode: "",
    country: "India",
    mobile: "",
  });

  const [sessionData, setSessionData] = useState(null);
  const [sessionToken, setSessionToken] = useState("");
  const [loadingSession, setLoadingSession] = useState(false);

  const [paymentMethodType, setPaymentMethodType] = useState("card");
  const [selectedSavedId, setSelectedSavedId] = useState("");
  const [cardForm, setCardForm] = useState({
    cardNumber: "",
    holderName: "",
    expiryMonth: "",
    expiryYear: "",
    cvv: "",
    saveCard: true,
  });
  const [upiId, setUpiId] = useState("");
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [completedOrder, setCompletedOrder] = useState(null);

  const idempotencyKey = useMemo(() => {
    if (!isOpen) return "";
    return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    setStep("address");
    setCompletedOrder(null);
    setSessionData(null);
    setSessionToken("");

    api
      .get("/account/address")
      .then((res) => {
        if (res?.data?.success) {
          dispatch(loadAddresses(res.data.data));
          const def = res.data.data.find((a) => a.isDefault) || res.data.data[0];
          if (def?._id) setSelectedAddressId(def._id);
        }
      })
      .catch(() => {});

    api
      .get("/payment/methods")
      .then((res) => {
        if (res?.data?.success) {
          dispatch(loadPaymentMethods(res.data.data));
          const defCard = res.data.data.find((c) => c.isDefault) || res.data.data[0];
          if (defCard?._id) setSelectedSavedId(defCard._id);
        }
      })
      .catch(() => {});
  }, [isOpen, dispatch]);

  if (!isOpen) return null;

  const handleSaveNewAddress = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post("/account/address/add", newAddress);
      if (res?.data?.success) {
        const updated = [res.data.data, ...addresses];
        dispatch(loadAddresses(updated));
        setSelectedAddressId(res.data.data._id);
        setShowAddAddress(false);
        setNewAddress({
          label: "Home",
          fullName: "",
          address_line: "",
          city: "",
          state: "",
          pincode: "",
          country: "India",
          mobile: "",
        });
        toast.success("Address saved");
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to save address");
    }
  };

  const handleProceedToPayment = async () => {
    if (!selectedAddressId) {
      toast.error("Please select or add a delivery address");
      return;
    }

    setLoadingSession(true);
    try {
      const payloadItems = items.map((i) => ({
        productId: i.productId?._id || i.productId,
        quantity: i.quantity || 1,
      }));
      const res = await api.post("/payment/create-session", {
        items: payloadItems,
        addressId: selectedAddressId,
        couponCode,
      });

      if (res?.data?.success) {
        setSessionToken(res.data.data.sessionToken);
        setSessionData(res.data.data.summary);
        setStep("payment");
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to start checkout session");
    } finally {
      setLoadingSession(false);
    }
  };

  const handleConfirmPayment = async (e) => {
    e.preventDefault();
    if (!sessionToken) return;

    if (paymentMethodType === "card") {
      if (!selectedSavedId) {
        if (!luhnCheck(cardForm.cardNumber)) {
          toast.error("Please enter a valid card number");
          return;
        }
        if (!cardForm.holderName.trim()) {
          toast.error("Cardholder name is required");
          return;
        }
      }
      if (!/^\d{3,4}$/.test(cardForm.cvv.trim())) {
        toast.error("Enter a valid 3 or 4 digit CVV");
        return;
      }
    } else if (paymentMethodType === "upi") {
      if (!/^[a-z0-9._-]{2,64}@[a-z]{2,32}$/i.test(upiId.trim())) {
        toast.error("Enter a valid UPI ID (e.g. alex@okaxis)");
        return;
      }
    }

    setSubmittingPayment(true);
    setStep("processing");
    try {
      const res = await api.post("/payment/verify-and-pay", {
        sessionToken,
        paymentMethodType,
        savedMethodId: paymentMethodType === "card" ? selectedSavedId || undefined : undefined,
        cardDetails:
          paymentMethodType === "card"
            ? {
                cardNumber: cardForm.cardNumber.replace(/\s/g, ""),
                holderName: cardForm.holderName,
                expiryMonth: cardForm.expiryMonth,
                expiryYear: cardForm.expiryYear,
                cvv: cardForm.cvv,
              }
            : undefined,
        upiId: paymentMethodType === "upi" ? upiId.trim() : undefined,
        saveCard: paymentMethodType === "card" && !selectedSavedId && cardForm.saveCard,
        idempotencyKey,
      });

      if (res?.data?.success) {
        setCompletedOrder(res.data.data);
        dispatch(prependOrder(res.data.data));
        const cartRes = await api.get("/account/cart").catch(() => null);
        if (cartRes?.data?.success) {
          dispatch(loadCart(cartRes.data.data));
        }
        setStep("receipt");
        toast.success(res.data.message || "Payment verified!");
        onSuccess?.(res.data.data);
      }
    } catch (err) {
      setStep("payment");
      toast.error(err?.response?.data?.message || "Payment verification failed");
    } finally {
      setSubmittingPayment(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto">
      <div className="relative w-full max-w-2xl rounded-[28px] border border-[rgb(var(--border))] bg-[rgb(var(--surface))] text-[rgb(var(--text-primary))] shadow-2xl overflow-hidden my-auto">
        {/* Top Gateway Bar */}
        <div
          className="px-6 py-5 flex items-center justify-between border-b border-[rgb(var(--border))]"
          style={{
            background:
              "radial-gradient(120% 85% at 50% 38%, #F4E9D9 0%, #EBDCC7 65%, #E3D1B9 100%)",
            color: "#2A1810",
          }}
        >
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#2A1810] text-[#F1E4D0] flex items-center justify-center">
              <FiLock size={18} />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#7D5B37]">
                HomeDecor Secure Gateway
              </p>
              <h2 className="text-2xl uppercase tracking-tight" style={{ fontFamily: DISPLAY }}>
                {step === "address" && "1. Delivery Address"}
                {step === "payment" && "2. Verified Payment"}
                {step === "processing" && "Authorizing Transaction"}
                {step === "receipt" && "Order Confirmed"}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close payment gateway"
            className="p-2 rounded-full hover:bg-black/10 transition-colors cursor-pointer"
          >
            <FiX size={20} />
          </button>
        </div>

        <div className="p-6 max-h-[75vh] overflow-y-auto space-y-6">
          {/* Security Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[rgb(var(--muted))] px-4 py-2.5 text-xs text-[rgb(var(--text-secondary))]">
            <span className="flex items-center gap-1.5 font-medium">
              <FiShield className="text-[rgb(var(--primary))]" />
              HMAC-SHA256 Signed Checkout · Server-Verified Pricing
            </span>
            <span className="font-semibold text-[rgb(var(--primary))]">
              Zero Raw Card Storage
            </span>
          </div>

          {/* STEP 1: ADDRESS */}
          {step === "address" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold uppercase tracking-wider text-[rgb(var(--text-secondary))]">
                  Select Shipping Address
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddAddress((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[rgb(var(--primary))] hover:underline cursor-pointer"
                >
                  <FiPlus size={14} /> {showAddAddress ? "Cancel" : "Add New Address"}
                </button>
              </div>

              {showAddAddress && (
                <form
                  onSubmit={handleSaveNewAddress}
                  className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))] p-4"
                >
                  <input
                    required
                    placeholder="Full Name"
                    value={newAddress.fullName}
                    onChange={(e) => setNewAddress({ ...newAddress, fullName: e.target.value })}
                    className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] px-3 py-2 text-sm outline-none"
                  />
                  <input
                    required
                    placeholder="Mobile Number"
                    value={newAddress.mobile}
                    onChange={(e) => setNewAddress({ ...newAddress, mobile: e.target.value })}
                    className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] px-3 py-2 text-sm outline-none"
                  />
                  <input
                    required
                    placeholder="Street / Apartment / Landmark"
                    value={newAddress.address_line}
                    onChange={(e) => setNewAddress({ ...newAddress, address_line: e.target.value })}
                    className="sm:col-span-2 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] px-3 py-2 text-sm outline-none"
                  />
                  <input
                    required
                    placeholder="City"
                    value={newAddress.city}
                    onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                    className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] px-3 py-2 text-sm outline-none"
                  />
                  <input
                    required
                    placeholder="State"
                    value={newAddress.state}
                    onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                    className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] px-3 py-2 text-sm outline-none"
                  />
                  <input
                    required
                    placeholder="Postal / PIN Code"
                    value={newAddress.pincode}
                    onChange={(e) => setNewAddress({ ...newAddress, pincode: e.target.value })}
                    className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] px-3 py-2 text-sm outline-none"
                  />
                  <select
                    value={newAddress.label}
                    onChange={(e) => setNewAddress({ ...newAddress, label: e.target.value })}
                    className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] px-3 py-2 text-sm outline-none"
                  >
                    <option value="Home">Home</option>
                    <option value="Work">Work</option>
                    <option value="Studio">Studio</option>
                  </select>
                  <button
                    type="submit"
                    className="sm:col-span-2 rounded-xl bg-[rgb(var(--primary))] py-2.5 text-sm font-bold text-white cursor-pointer"
                  >
                    Save & Use Address
                  </button>
                </form>
              )}

              {addresses.length === 0 && !showAddAddress ? (
                <div className="rounded-2xl border border-dashed border-[rgb(var(--border))] p-6 text-center space-y-2">
                  <FiMapPin className="mx-auto text-[rgb(var(--primary))]" size={24} />
                  <p className="text-sm text-[rgb(var(--text-secondary))]">
                    No saved delivery addresses yet. Add one above to continue.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {addresses.map((addr) => {
                    const active = selectedAddressId === addr._id;
                    return (
                      <button
                        key={addr._id}
                        type="button"
                        onClick={() => setSelectedAddressId(addr._id)}
                        className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
                          active
                            ? "border-[rgb(var(--primary))] bg-[rgb(var(--accent-soft))]"
                            : "border-[rgb(var(--border))] hover:border-[rgb(var(--primary))]"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-bold uppercase tracking-wider text-[rgb(var(--primary))]">
                            {addr.label || "Home"}
                          </span>
                          {addr.isDefault && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[rgb(var(--surface))]">
                              Default
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-semibold">{addr.fullName || "Recipient"}</p>
                        <p className="text-xs text-[rgb(var(--text-secondary))] mt-0.5">
                          {addr.address_line}, {addr.city}, {addr.state} {addr.pincode}
                        </p>
                        <p className="text-xs text-[rgb(var(--text-secondary))] mt-1">
                          Tel: {addr.mobile}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                disabled={loadingSession || !selectedAddressId}
                onClick={handleProceedToPayment}
                className="w-full rounded-xl bg-[rgb(var(--primary))] hover:bg-[rgb(var(--primary-hover))] disabled:opacity-50 py-3.5 text-sm font-bold text-white cursor-pointer transition-colors"
              >
                {loadingSession ? "Creating Signed Session..." : "Continue to Payment"}
              </button>
            </div>
          )}

          {/* STEP 2: PAYMENT */}
          {step === "payment" && sessionData && (
            <form onSubmit={handleConfirmPayment} className="space-y-5">
              {/* Server Computed Breakdown */}
              <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))] p-4 space-y-2 text-sm">
                <div className="flex justify-between text-[rgb(var(--text-secondary))]">
                  <span>Items ({sessionData.items.reduce((a, b) => a + b.quantity, 0)})</span>
                  <span>₹{sessionData.subTotalAmt.toFixed(2)}</span>
                </div>
                {sessionData.discountAmt > 0 && (
                  <div className="flex justify-between text-green-600 font-medium">
                    <span>Promo ({sessionData.couponCode})</span>
                    <span>-₹{sessionData.discountAmt.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[rgb(var(--text-secondary))]">
                  <span>Shipping</span>
                  <span>{sessionData.shippingAmt === 0 ? "Free" : `₹${sessionData.shippingAmt.toFixed(2)}`}</span>
                </div>
                <div className="flex justify-between text-[rgb(var(--text-secondary))]">
                  <span>Estimated Tax (8%)</span>
                  <span>₹{sessionData.taxAmt.toFixed(2)}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-[rgb(var(--border))] text-base font-extrabold">
                  <span>Total Payable</span>
                  <span className="text-[rgb(var(--primary))]">₹{sessionData.totalAmt.toFixed(2)}</span>
                </div>
              </div>

              {/* Payment Method Tabs */}
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "card", label: "Card", icon: FiCreditCard },
                  { id: "upi", label: "UPI", icon: FiSmartphone },
                  { id: "cod", label: "Cash on Delivery", icon: FiTruck },
                ].map((m) => {
                  const Icon = m.icon;
                  const active = paymentMethodType === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPaymentMethodType(m.id)}
                      className={`flex flex-col sm:flex-row items-center justify-center gap-2 rounded-xl border py-3 px-2 text-xs font-bold cursor-pointer transition-all ${
                        active
                          ? "border-[rgb(var(--primary))] bg-[rgb(var(--accent-soft))] text-[rgb(var(--primary))]"
                          : "border-[rgb(var(--border))] text-[rgb(var(--text-secondary))]"
                      }`}
                    >
                      <Icon size={16} />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Card Form */}
              {paymentMethodType === "card" && (
                <div className="space-y-4">
                  {savedCards.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-[rgb(var(--text-secondary))]">
                        Saved Cards
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {savedCards.map((c) => (
                          <button
                            key={c._id}
                            type="button"
                            onClick={() => setSelectedSavedId(c._id)}
                            className={`text-left rounded-xl border p-3 text-xs cursor-pointer ${
                              selectedSavedId === c._id
                                ? "border-[rgb(var(--primary))] bg-[rgb(var(--accent-soft))]"
                                : "border-[rgb(var(--border))]"
                            }`}
                          >
                            <p className="font-bold">
                              {c.brand} •••• {c.last4}
                            </p>
                            <p className="text-[rgb(var(--text-secondary))]">
                              Exp {c.expiryMonth}/{c.expiryYear}
                            </p>
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => setSelectedSavedId("")}
                          className={`rounded-xl border p-3 text-xs font-bold cursor-pointer ${
                            selectedSavedId === ""
                              ? "border-[rgb(var(--primary))] bg-[rgb(var(--accent-soft))]"
                              : "border-[rgb(var(--border))]"
                          }`}
                        >
                          + Use New Card
                        </button>
                      </div>
                    </div>
                  )}

                  {!selectedSavedId ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        required
                        placeholder="Card Number (Luhn validated)"
                        value={cardForm.cardNumber}
                        onChange={(e) =>
                          setCardForm({
                            ...cardForm,
                            cardNumber: formatCardNumber(e.target.value),
                          })
                        }
                        className="sm:col-span-2 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))] px-3.5 py-2.5 text-sm outline-none"
                      />
                      <input
                        required
                        placeholder="Cardholder Name"
                        value={cardForm.holderName}
                        onChange={(e) =>
                          setCardForm({ ...cardForm, holderName: e.target.value })
                        }
                        className="sm:col-span-2 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))] px-3.5 py-2.5 text-sm outline-none"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          required
                          placeholder="MM"
                          maxLength={2}
                          value={cardForm.expiryMonth}
                          onChange={(e) =>
                            setCardForm({
                              ...cardForm,
                              expiryMonth: e.target.value.replace(/\D/g, ""),
                            })
                          }
                          className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))] px-3.5 py-2.5 text-sm outline-none"
                        />
                        <input
                          required
                          placeholder="YYYY"
                          maxLength={4}
                          value={cardForm.expiryYear}
                          onChange={(e) =>
                            setCardForm({
                              ...cardForm,
                              expiryYear: e.target.value.replace(/\D/g, ""),
                            })
                          }
                          className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))] px-3.5 py-2.5 text-sm outline-none"
                        />
                      </div>
                      <input
                        required
                        type="password"
                        placeholder="CVV"
                        maxLength={4}
                        value={cardForm.cvv}
                        onChange={(e) =>
                          setCardForm({
                            ...cardForm,
                            cvv: e.target.value.replace(/\D/g, ""),
                          })
                        }
                        className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))] px-3.5 py-2.5 text-sm outline-none"
                      />
                      <label className="sm:col-span-2 flex items-center gap-2 text-xs text-[rgb(var(--text-secondary))] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={cardForm.saveCard}
                          onChange={(e) =>
                            setCardForm({ ...cardForm, saveCard: e.target.checked })
                          }
                          className="accent-[rgb(var(--primary))]"
                        />
                        Save masked card reference securely for faster checkout
                      </label>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-[rgb(var(--text-secondary))] mb-1.5">
                        Enter CVV for selected card
                      </label>
                      <input
                        required
                        type="password"
                        placeholder="CVV"
                        maxLength={4}
                        value={cardForm.cvv}
                        onChange={(e) =>
                          setCardForm({
                            ...cardForm,
                            cvv: e.target.value.replace(/\D/g, ""),
                          })
                        }
                        className="w-36 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))] px-3.5 py-2.5 text-sm outline-none"
                      />
                    </div>
                  )}
                </div>
              )}

              {paymentMethodType === "upi" && (
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[rgb(var(--text-secondary))] mb-1.5">
                    UPI Virtual Payment Address
                  </label>
                  <input
                    required
                    placeholder="yourname@okaxis"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    className="w-full rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))] px-3.5 py-2.5 text-sm outline-none"
                  />
                </div>
              )}

              {paymentMethodType === "cod" && (
                <p className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))] p-4 text-xs text-[rgb(var(--text-secondary))]">
                  Pay securely via cash or UPI upon delivery. Order will be confirmed immediately.
                </p>
              )}

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep("address")}
                  className="px-5 py-3 rounded-xl border border-[rgb(var(--border))] text-sm font-semibold cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={submittingPayment}
                  className="flex-1 rounded-xl bg-[rgb(var(--primary))] hover:bg-[rgb(var(--primary-hover))] py-3 text-sm font-bold text-white cursor-pointer"
                >
                  {paymentMethodType === "cod"
                    ? `Place Order · ₹${sessionData.totalAmt.toFixed(2)}`
                    : `Pay Securely · ₹${sessionData.totalAmt.toFixed(2)}`}
                </button>
              </div>
            </form>
          )}

          {/* STEP 3: PROCESSING */}
          {step === "processing" && (
            <div className="py-12 flex flex-col items-center justify-center text-center gap-4">
              <div className="w-12 h-12 border-4 border-[rgb(var(--primary))] border-t-transparent rounded-full animate-spin" />
              <p className="text-base font-bold">Verifying signature & reserving inventory...</p>
              <p className="text-xs text-[rgb(var(--text-secondary))]">
                Please do not close this window.
              </p>
            </div>
          )}

          {/* STEP 4: RECEIPT */}
          {step === "receipt" && completedOrder && (
            <div className="space-y-5 text-center py-4">
              <FiCheckCircle className="mx-auto text-green-500" size={52} />
              <div>
                <h3 className="text-2xl uppercase" style={{ fontFamily: DISPLAY }}>
                  Thank You for Your Order
                </h3>
                <p className="text-sm text-[rgb(var(--text-secondary))] mt-1">
                  Order <span className="font-bold">{completedOrder.orderId}</span> is confirmed.
                </p>
              </div>
              <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))] p-4 text-left text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-[rgb(var(--text-secondary))]">Transaction ID</span>
                  <span className="font-mono font-bold">{completedOrder.paymentId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[rgb(var(--text-secondary))]">Payment Method</span>
                  <span className="font-semibold">{completedOrder.paymentDetailsMasked}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[rgb(var(--text-secondary))]">Total</span>
                  <span className="font-bold text-[rgb(var(--primary))]">
                    ₹{Number(completedOrder.totalAmt || 0).toFixed(2)}
                  </span>
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate("/account/orders");
                  }}
                  className="flex-1 rounded-xl bg-[rgb(var(--primary))] py-3 text-sm font-bold text-white cursor-pointer"
                >
                  Track in My Orders
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-3 rounded-xl border border-[rgb(var(--border))] text-sm font-semibold cursor-pointer"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PaymentGatewayModal;
