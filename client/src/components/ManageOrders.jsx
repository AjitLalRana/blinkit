import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Eye,
  Package,
  Search,
  Truck,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "react-toastify";
import api from "../config/axios.config";

const DISPLAY = "'Anton', 'Impact', 'Arial Narrow', sans-serif";
const STATUS_FILTERS = [
  "All",
  "Processing",
  "Confirmed",
  "Packed",
  "Shipped",
  "Delivered",
  "Cancelled",
];

const NEXT_STAGE = {
  Processing: { next: "Confirmed", label: "Confirm Order" },
  Confirmed: { next: "Packed", label: "Mark Packed" },
  Packed: { next: "Shipped", label: "Mark Shipped" },
  Shipped: { next: "Delivered", label: "Mark Delivered" },
};

const ManageOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [updatingId, setUpdatingId] = useState("");

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/admin/orders", {
        params: {
          status: statusFilter,
          search: search.trim() || undefined,
        },
      });
      if (res?.data?.success) {
        setOrders(res.data.data);
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to load orders");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    const timer = setTimeout(fetchOrders, 200);
    return () => clearTimeout(timer);
  }, [fetchOrders]);

  const handleStatusChange = async (orderId, nextStatus) => {
    setUpdatingId(orderId);
    try {
      const res = await api.patch(`/admin/orders/${orderId}/status`, {
        orderStatus: nextStatus,
      });
      if (res?.data?.success) {
        const updated = res.data.data;
        setOrders((prev) => prev.map((o) => (o._id === updated._id ? updated : o)));
        if (selectedOrder?._id === updated._id) {
          setSelectedOrder(updated);
        }
        toast.success(res.data.message);
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "Status update failed");
    } finally {
      setUpdatingId("");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[rgb(var(--primary))]">
            Fulfillment Queue
          </p>
          <h2 className="text-3xl uppercase mt-1" style={{ fontFamily: DISPLAY }}>
            Order Processing
          </h2>
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[rgb(var(--text-secondary))]"
            size={16}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order ID, txn, customer..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] text-sm outline-none focus:ring-2 focus:ring-[rgb(var(--primary))/0.2]"
          />
        </div>
      </div>

      {/* Status Filter Pills */}
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {STATUS_FILTERS.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
              statusFilter === st
                ? "bg-[rgb(var(--primary))] text-white"
                : "bg-[rgb(var(--surface))] border border-[rgb(var(--border))] text-[rgb(var(--text-secondary))]"
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {/* Orders Table */}
      <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-10 text-center text-sm text-[rgb(var(--text-secondary))]">
            Loading order queue...
          </div>
        ) : orders.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Package className="mx-auto text-[rgb(var(--primary))]" size={28} />
            <p className="text-sm font-semibold">No orders match this filter</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[rgb(var(--muted))] text-[rgb(var(--text-secondary))] text-xs uppercase tracking-wider border-b border-[rgb(var(--border))]">
                <tr>
                  <th className="px-5 py-3.5">Order & Date</th>
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Payment</th>
                  <th className="px-5 py-3.5">Total</th>
                  <th className="px-5 py-3.5">Fulfillment Stage</th>
                  <th className="px-5 py-3.5 text-right">Process</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgb(var(--border))]">
                {orders.map((ord) => {
                  const stageAction = NEXT_STAGE[ord.orderStatus];
                  const isCancelled = ord.orderStatus === "Cancelled";
                  return (
                    <tr
                      key={ord._id}
                      className="hover:bg-[rgb(var(--background))] transition-colors"
                    >
                      <td className="px-5 py-4">
                        <p className="font-mono font-bold text-xs">{ord.orderId}</p>
                        <p className="text-[11px] text-[rgb(var(--text-secondary))]">
                          {new Date(ord.createdAt).toLocaleString()}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-semibold">
                          {ord.userId?.name || ord.shippingAddressSnapshot?.fullName || "Customer"}
                        </p>
                        <p className="text-[11px] text-[rgb(var(--text-secondary))]">
                          {ord.userId?.email || ord.shippingAddressSnapshot?.city}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-xs font-medium">{ord.paymentDetailsMasked}</p>
                        <span
                          className={`inline-block mt-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            ord.payment_status === "paid"
                              ? "bg-green-100 text-green-700"
                              : ord.payment_status === "refunded"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-blue-100 text-blue-700"
                          }`}
                        >
                          {ord.payment_status?.replace("_", " ")}
                        </span>
                      </td>
                      <td className="px-5 py-4 font-extrabold">
                        ₹{Number(ord.totalAmt || 0).toFixed(2)}
                      </td>
                      <td className="px-5 py-4">
                        <select
                          disabled={isCancelled || updatingId === ord._id}
                          value={ord.orderStatus || "Confirmed"}
                          onChange={(e) => handleStatusChange(ord._id, e.target.value)}
                          className="rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--muted))] px-2.5 py-1.5 text-xs font-bold outline-none cursor-pointer disabled:opacity-60"
                        >
                          {STATUS_FILTERS.filter((s) => s !== "All").map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {stageAction && (
                            <button
                              type="button"
                              disabled={updatingId === ord._id}
                              onClick={() => handleStatusChange(ord._id, stageAction.next)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[rgb(var(--primary))] text-white px-3 py-1.5 text-xs font-bold cursor-pointer hover:bg-[rgb(var(--primary-hover))] disabled:opacity-50"
                            >
                              <Truck size={13} />
                              {stageAction.label}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(ord)}
                            className="p-2 rounded-lg border border-[rgb(var(--border))] hover:bg-[rgb(var(--muted))] cursor-pointer"
                            title="View order details"
                          >
                            <Eye size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] p-6 shadow-2xl space-y-5 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[rgb(var(--border))] pb-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[rgb(var(--primary))]">
                  Order Inspection
                </p>
                <h3 className="text-xl font-extrabold font-mono">{selectedOrder.orderId}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-1.5 rounded-full hover:bg-[rgb(var(--muted))] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="rounded-xl bg-[rgb(var(--muted))] p-4 space-y-1">
                <p className="font-bold uppercase tracking-wider text-[rgb(var(--text-secondary))]">
                  Shipping Address
                </p>
                <p className="font-bold text-sm">
                  {selectedOrder.shippingAddressSnapshot?.fullName || selectedOrder.userId?.name}
                </p>
                <p>{selectedOrder.shippingAddressSnapshot?.address_line}</p>
                <p>
                  {selectedOrder.shippingAddressSnapshot?.city},{" "}
                  {selectedOrder.shippingAddressSnapshot?.state}{" "}
                  {selectedOrder.shippingAddressSnapshot?.pincode}
                </p>
                <p>Tel: {selectedOrder.shippingAddressSnapshot?.mobile || selectedOrder.userId?.mobile}</p>
              </div>

              <div className="rounded-xl bg-[rgb(var(--muted))] p-4 space-y-1">
                <p className="font-bold uppercase tracking-wider text-[rgb(var(--text-secondary))]">
                  Payment Verification
                </p>
                <p className="font-mono font-bold">{selectedOrder.paymentId}</p>
                <p>{selectedOrder.paymentDetailsMasked}</p>
                <p>
                  Status:{" "}
                  <strong className="uppercase">{selectedOrder.payment_status}</strong>
                </p>
                <p className="text-sm font-extrabold text-[rgb(var(--primary))] pt-1">
                  Total: ₹{Number(selectedOrder.totalAmt || 0).toFixed(2)}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[rgb(var(--text-secondary))]">
                Ordered Items
              </p>
              {(selectedOrder.items || []).map((item, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 rounded-xl border border-[rgb(var(--border))] p-3"
                >
                  <img
                    src={item.image?.[0] || ""}
                    alt={item.name}
                    className="h-12 w-12 rounded-lg object-cover bg-[rgb(var(--muted))]"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold truncate capitalize">{item.name}</p>
                    <p className="text-xs text-[rgb(var(--text-secondary))]">
                      ₹{Number(item.unitPrice || 0).toFixed(2)} × {item.quantity}
                    </p>
                  </div>
                  <span className="text-sm font-extrabold">
                    ₹{Number(item.lineTotal || 0).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            {selectedOrder.orderStatus !== "Cancelled" && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[rgb(var(--border))]">
                {NEXT_STAGE[selectedOrder.orderStatus] ? (
                  <button
                    type="button"
                    disabled={updatingId === selectedOrder._id}
                    onClick={() =>
                      handleStatusChange(
                        selectedOrder._id,
                        NEXT_STAGE[selectedOrder.orderStatus].next
                      )
                    }
                    className="inline-flex items-center gap-2 rounded-xl bg-[rgb(var(--primary))] px-5 py-2.5 text-xs font-bold text-white cursor-pointer"
                  >
                    <CheckCircle2 size={15} />
                    {NEXT_STAGE[selectedOrder.orderStatus].label}
                  </button>
                ) : (
                  <span className="text-xs font-bold text-green-600 inline-flex items-center gap-1">
                    <CheckCircle2 size={15} /> Delivered
                  </span>
                )}

                {selectedOrder.orderStatus !== "Delivered" && (
                  <button
                    type="button"
                    disabled={updatingId === selectedOrder._id}
                    onClick={() => handleStatusChange(selectedOrder._id, "Cancelled")}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-red-500/10 text-[rgb(var(--danger))] px-4 py-2.5 text-xs font-bold cursor-pointer"
                  >
                    <XCircle size={15} /> Cancel & Restore Stock
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageOrders;
