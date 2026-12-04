import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { FiFileText, FiPackage, FiX, FiXCircle } from "react-icons/fi";
import { toast } from "react-toastify";
import api from "../config/axios.config";
import { selectOrders, updateOrderInStore } from "../store/reducres/orderSlice";

const DISPLAY = "'Anton', 'Impact', 'Arial Narrow', sans-serif";
const STEPS = ["Processing", "Confirmed", "Packed", "Shipped", "Delivered"];

const Orders = () => {
  const dispatch = useDispatch();
  const orders = useSelector(selectOrders);
  const [invoiceOrder, setInvoiceOrder] = useState(null);
  const [cancellingId, setCancellingId] = useState("");

  const handleCancelOrder = async (order) => {
    setCancellingId(order._id);
    try {
      const res = await api.patch(`/order/cancel/${order._id}`);
      if (res?.data?.success) {
        dispatch(updateOrderInStore(res.data.data));
        toast.success("Order cancelled & stock restored");
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "Unable to cancel order");
    } finally {
      setCancellingId("");
    }
  };

  if (orders.length === 0) {
    return (
      <div className="py-14 text-center space-y-4">
        <div className="mx-auto h-16 w-16 rounded-2xl bg-[rgb(var(--accent-soft))] text-[rgb(var(--primary))] flex items-center justify-center">
          <FiPackage size={28} />
        </div>
        <h2 className="text-3xl uppercase" style={{ fontFamily: DISPLAY }}>
          No Orders Yet
        </h2>
        <p className="text-sm text-[rgb(var(--text-secondary))] max-w-md mx-auto">
          Once you complete a checkout, your order tracking, payment verification,
          and receipts will appear right here.
        </p>
        <Link
          to="/products"
          className="inline-block rounded-full bg-[rgb(var(--primary))] px-6 py-3 text-sm font-bold text-white"
        >
          Start Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-[rgb(var(--border))] pb-4">
        <p className="text-xs font-bold uppercase tracking-widest text-[rgb(var(--primary))]">
          Purchase History
        </p>
        <h2 className="text-3xl uppercase mt-1" style={{ fontFamily: DISPLAY }}>
          My Orders ({orders.length})
        </h2>
      </div>

      <div className="space-y-5">
        {orders.map((order) => {
          const isCancelled = order.orderStatus === "Cancelled";
          const currentStepIdx = Math.max(0, STEPS.indexOf(order.orderStatus || "Confirmed"));
          const itemsList = order.items?.length
            ? order.items
            : [
                {
                  name: order.product_details?.name || "HomeDecor Item",
                  image: order.product_details?.image || [],
                  quantity: 1,
                  lineTotal: order.totalAmt,
                },
              ];

          return (
            <div
              key={order._id}
              className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))] p-5 space-y-4"
            >
              {/* Top Meta */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgb(var(--border))] pb-3">
                <div>
                  <p className="text-sm font-extrabold">{order.orderId}</p>
                  <p className="text-xs text-[rgb(var(--text-secondary))]">
                    Placed {new Date(order.createdAt).toLocaleDateString()} ·{" "}
                    {order.paymentDetailsMasked || order.paymentMethod?.toUpperCase()}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase ${
                      order.payment_status === "paid"
                        ? "bg-green-100 text-green-700"
                        : order.payment_status === "refunded"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-blue-100 text-blue-700"
                    }`}
                  >
                    {order.payment_status?.replace("_", " ")}
                  </span>
                  <span
                    className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase ${
                      isCancelled
                        ? "bg-red-100 text-red-700"
                        : "bg-[rgb(var(--accent-soft))] text-[rgb(var(--primary))]"
                    }`}
                  >
                    {order.orderStatus || "Confirmed"}
                  </span>
                </div>
              </div>

              {/* Status Tracker */}
              {!isCancelled && (
                <div className="grid grid-cols-5 gap-1.5 pt-1">
                  {STEPS.map((st, idx) => (
                    <div key={st} className="space-y-1">
                      <div
                        className={`h-1.5 rounded-full ${
                          idx <= currentStepIdx
                            ? "bg-[rgb(var(--primary))]"
                            : "bg-[rgb(var(--border))]"
                        }`}
                      />
                      <p className="text-[10px] font-semibold text-[rgb(var(--text-secondary))] truncate">
                        {st}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {/* Order Items */}
              <div className="space-y-2.5">
                {itemsList.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-3">
                    <img
                      src={item.image?.[0] || ""}
                      alt={item.name}
                      className="h-14 w-14 rounded-xl object-cover bg-[rgb(var(--surface))] shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold capitalize truncate">{item.name}</p>
                      <p className="text-xs text-[rgb(var(--text-secondary))]">
                        Qty: {item.quantity || 1}
                      </p>
                    </div>
                    <span className="text-sm font-bold">
                      ₹{Number(item.lineTotal || 0).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Footer Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[rgb(var(--border))]">
                <p className="text-base font-extrabold">
                  Total:{" "}
                  <span className="text-[rgb(var(--primary))]">
                    ₹{Number(order.totalAmt || 0).toFixed(2)}
                  </span>
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setInvoiceOrder(order)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] px-3.5 py-2 text-xs font-bold cursor-pointer hover:border-[rgb(var(--primary))]"
                  >
                    <FiFileText size={14} /> Invoice
                  </button>

                  {["Processing", "Confirmed"].includes(order.orderStatus) && (
                    <button
                      type="button"
                      disabled={cancellingId === order._id}
                      onClick={() => handleCancelOrder(order)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-red-500/10 text-[rgb(var(--danger))] px-3.5 py-2 text-xs font-bold cursor-pointer hover:bg-red-500/20"
                    >
                      <FiXCircle size={14} />
                      {cancellingId === order._id ? "Cancelling..." : "Cancel Order"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Invoice Modal */}
      {invoiceOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[rgb(var(--border))] pb-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[rgb(var(--primary))]">
                  Tax Invoice & Receipt
                </p>
                <h3 className="text-xl font-extrabold">{invoiceOrder.orderId}</h3>
              </div>
              <button
                type="button"
                onClick={() => setInvoiceOrder(null)}
                className="p-1.5 rounded-full hover:bg-[rgb(var(--muted))] cursor-pointer"
              >
                <FiX size={18} />
              </button>
            </div>

            <div className="text-xs space-y-1 text-[rgb(var(--text-secondary))]">
              <p>
                <strong className="text-[rgb(var(--text-primary))]">Transaction:</strong>{" "}
                {invoiceOrder.paymentId || "N/A"}
              </p>
              <p>
                <strong className="text-[rgb(var(--text-primary))]">Payment:</strong>{" "}
                {invoiceOrder.paymentDetailsMasked}
              </p>
              {invoiceOrder.shippingAddressSnapshot?.address_line && (
                <p>
                  <strong className="text-[rgb(var(--text-primary))]">Deliver To:</strong>{" "}
                  {invoiceOrder.shippingAddressSnapshot.fullName} —{" "}
                  {invoiceOrder.shippingAddressSnapshot.address_line},{" "}
                  {invoiceOrder.shippingAddressSnapshot.city},{" "}
                  {invoiceOrder.shippingAddressSnapshot.state}{" "}
                  {invoiceOrder.shippingAddressSnapshot.pincode}
                </p>
              )}
            </div>

            <div className="rounded-xl bg-[rgb(var(--muted))] p-4 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>₹{Number(invoiceOrder.subTotalAmt || 0).toFixed(2)}</span>
              </div>
              {invoiceOrder.discountAmt > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>Promo ({invoiceOrder.couponCode})</span>
                  <span>-₹{Number(invoiceOrder.discountAmt).toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Shipping</span>
                <span>₹{Number(invoiceOrder.shippingAmt || 0).toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Tax</span>
                <span>₹{Number(invoiceOrder.taxAmt || 0).toFixed(2)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[rgb(var(--border))] text-sm font-extrabold">
                <span>Total Paid</span>
                <span>₹{Number(invoiceOrder.totalAmt || 0).toFixed(2)}</span>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-xl bg-[rgb(var(--primary))] px-5 py-2.5 text-xs font-bold text-white cursor-pointer"
              >
                Print Receipt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Orders;
