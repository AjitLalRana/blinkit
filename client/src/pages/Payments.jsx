import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { FiCreditCard, FiLock, FiPlus, FiShield, FiTrash2 } from "react-icons/fi";
import { toast } from "react-toastify";
import api from "../config/axios.config";
import {
  loadPaymentMethods,
  selectPaymentMethods,
} from "../store/reducres/cartSlice";
import { selectOrders } from "../store/reducres/orderSlice";

const DISPLAY = "'Anton', 'Impact', 'Arial Narrow', sans-serif";

function formatCardInput(val) {
  return val
    .replace(/\D/g, "")
    .slice(0, 19)
    .replace(/(\d{4})(?=\d)/g, "$1 ");
}

const Payments = () => {
  const dispatch = useDispatch();
  const methods = useSelector(selectPaymentMethods);
  const orders = useSelector(selectOrders);

  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    label: "Personal Card",
    holderName: "",
    cardNumber: "",
    expiryMonth: "",
    expiryYear: "",
    isDefault: true,
  });

  const handleSaveCard = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post("/payment/methods", {
        ...form,
        cardNumber: form.cardNumber.replace(/\s/g, ""),
      });
      if (res?.data?.success) {
        const listRes = await api.get("/payment/methods");
        if (listRes?.data?.success) dispatch(loadPaymentMethods(listRes.data.data));
        toast.success("Card tokenized & saved securely");
        setShowAdd(false);
        setForm({
          label: "Personal Card",
          holderName: "",
          cardNumber: "",
          expiryMonth: "",
          expiryYear: "",
          isDefault: true,
        });
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not save card");
    }
  };

  const handleDeleteCard = async (methodId) => {
    try {
      const res = await api.delete(`/payment/methods/${methodId}`);
      if (res?.data?.success) {
        dispatch(loadPaymentMethods(res.data.data));
        toast.info("Card removed");
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not remove card");
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[rgb(var(--border))] pb-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[rgb(var(--primary))]">
            Wallet & Ledger
          </p>
          <h2 className="text-3xl uppercase mt-1" style={{ fontFamily: DISPLAY }}>
            Payments & Security
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-2 rounded-full bg-[rgb(var(--primary))] px-5 py-2.5 text-xs font-bold text-white cursor-pointer"
        >
          <FiPlus size={15} /> {showAdd ? "Cancel" : "Add Payment Card"}
        </button>
      </div>

      {/* Security Banner */}
      <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--accent-soft))] p-4 flex items-start gap-3">
        <FiShield className="text-[rgb(var(--primary))] shrink-0 mt-0.5" size={20} />
        <div className="text-xs space-y-1">
          <p className="font-bold text-[rgb(var(--text-primary))]">
            Tokenized Card Vault (Zero Raw Card Storage)
          </p>
          <p className="text-[rgb(var(--text-secondary))]">
            Cards are validated with Luhn verification and hashed via HMAC-SHA256.
            Only the card brand, expiry, and last 4 digits are kept on file.
          </p>
        </div>
      </div>

      {showAdd && (
        <form
          onSubmit={handleSaveCard}
          className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))] p-5"
        >
          <input
            required
            placeholder="Card Number"
            value={form.cardNumber}
            onChange={(e) =>
              setForm({ ...form, cardNumber: formatCardInput(e.target.value) })
            }
            className="sm:col-span-2 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] px-3.5 py-2.5 text-sm outline-none"
          />
          <input
            required
            placeholder="Cardholder Name"
            value={form.holderName}
            onChange={(e) => setForm({ ...form, holderName: e.target.value })}
            className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] px-3.5 py-2.5 text-sm outline-none"
          />
          <input
            placeholder="Label (e.g. Home Card)"
            value={form.label}
            onChange={(e) => setForm({ ...form, label: e.target.value })}
            className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] px-3.5 py-2.5 text-sm outline-none"
          />
          <input
            required
            placeholder="Expiry Month (MM)"
            maxLength={2}
            value={form.expiryMonth}
            onChange={(e) =>
              setForm({ ...form, expiryMonth: e.target.value.replace(/\D/g, "") })
            }
            className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] px-3.5 py-2.5 text-sm outline-none"
          />
          <input
            required
            placeholder="Expiry Year (YYYY)"
            maxLength={4}
            value={form.expiryYear}
            onChange={(e) =>
              setForm({ ...form, expiryYear: e.target.value.replace(/\D/g, "") })
            }
            className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] px-3.5 py-2.5 text-sm outline-none"
          />
          <button
            type="submit"
            className="sm:col-span-2 inline-flex items-center justify-center gap-2 rounded-xl bg-[rgb(var(--primary))] py-3 text-sm font-bold text-white cursor-pointer"
          >
            <FiLock size={14} /> Save Card Securely
          </button>
        </form>
      )}

      {/* Saved Cards */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-widest text-[rgb(var(--text-secondary))]">
          Saved Cards
        </h3>

        {methods.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[rgb(var(--border))] p-8 text-center text-sm text-[rgb(var(--text-secondary))]">
            No saved cards yet. Add a card above or save one during checkout.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {methods.map((card) => (
              <div
                key={card._id}
                className="rounded-2xl p-5 text-[#F4EEE6] flex flex-col justify-between gap-6 shadow-md"
                style={{
                  background:
                    "radial-gradient(120% 80% at 80% 20%, #3A342E 0%, #1C1917 70%, #0D0D0D 100%)",
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-widest text-[#C4A77D]">
                    {card.label || card.brand}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDeleteCard(card._id)}
                    aria-label="Delete saved card"
                    className="p-1.5 rounded-full hover:bg-white/10 text-red-300 cursor-pointer"
                  >
                    <FiTrash2 size={14} />
                  </button>
                </div>

                <div className="flex items-center gap-2 text-lg font-mono tracking-widest">
                  <FiCreditCard size={18} className="text-[#C4A77D]" />
                  <span>•••• •••• •••• {card.last4}</span>
                </div>

                <div className="flex items-center justify-between text-xs text-white/75">
                  <span>{card.holderName}</span>
                  <span>
                    {card.brand} · Exp {card.expiryMonth}/{card.expiryYear}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Transaction History */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-widest text-[rgb(var(--text-secondary))]">
          Recent Transactions
        </h3>

        {orders.length === 0 ? (
          <p className="text-sm text-[rgb(var(--text-secondary))]">
            No completed payment transactions yet.
          </p>
        ) : (
          <div className="rounded-2xl border border-[rgb(var(--border))] overflow-hidden">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[rgb(var(--muted))] text-[rgb(var(--text-secondary))] text-xs uppercase">
                <tr>
                  <th className="px-4 py-3">Transaction</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgb(var(--border))]">
                {orders.map((ord) => (
                  <tr key={ord._id}>
                    <td className="px-4 py-3">
                      <p className="font-mono font-bold text-xs">{ord.paymentId || ord.orderId}</p>
                      <p className="text-[11px] text-[rgb(var(--text-secondary))]">
                        {new Date(ord.createdAt).toLocaleDateString()}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {ord.paymentDetailsMasked || ord.paymentMethod?.toUpperCase()}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-[rgb(var(--accent-soft))] px-2.5 py-0.5 text-[11px] font-bold uppercase text-[rgb(var(--primary))]">
                        {ord.payment_status?.replace("_", " ")}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-bold">
                      ₹{Number(ord.totalAmt || 0).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Payments;
