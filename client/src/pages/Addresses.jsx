import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { FiCheck, FiEdit2, FiMapPin, FiPlus, FiTrash2 } from "react-icons/fi";
import { toast } from "react-toastify";
import api from "../config/axios.config";
import { loadAddresses, selectAddresses } from "../store/reducres/cartSlice";

const DISPLAY = "'Anton', 'Impact', 'Arial Narrow', sans-serif";

const EMPTY_FORM = {
  label: "Home",
  fullName: "",
  address_line: "",
  city: "",
  state: "",
  pincode: "",
  country: "India",
  mobile: "",
  isDefault: false,
};

const Addresses = () => {
  const dispatch = useDispatch();
  const addresses = useSelector(selectAddresses);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);

  const refreshAddresses = async () => {
    const res = await api.get("/account/address");
    if (res?.data?.success) dispatch(loadAddresses(res.data.data));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.patch(`/account/address/update/${editingId}`, form);
        toast.success("Address updated");
      } else {
        await api.post("/account/address/add", form);
        toast.success("Address added");
      }
      await refreshAddresses();
      setForm(EMPTY_FORM);
      setEditingId("");
      setShowForm(false);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to save address");
    }
  };

  const handleEdit = (addr) => {
    setForm({
      label: addr.label || "Home",
      fullName: addr.fullName || "",
      address_line: addr.address_line || "",
      city: addr.city || "",
      state: addr.state || "",
      pincode: addr.pincode || "",
      country: addr.country || "India",
      mobile: addr.mobile || "",
      isDefault: Boolean(addr.isDefault),
    });
    setEditingId(addr._id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/account/address/delete/${id}`);
      await refreshAddresses();
      toast.info("Address removed");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not delete address");
    }
  };

  const handleSetDefault = async (id) => {
    try {
      await api.patch(`/account/address/update/${id}`, { isDefault: true });
      await refreshAddresses();
      toast.success("Default shipping address updated");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update default address");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[rgb(var(--border))] pb-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[rgb(var(--primary))]">
            Delivery Book
          </p>
          <h2 className="text-3xl uppercase mt-1" style={{ fontFamily: DISPLAY }}>
            Saved Addresses
          </h2>
        </div>

        <button
          type="button"
          onClick={() => {
            setForm(EMPTY_FORM);
            setEditingId("");
            setShowForm((v) => !v);
          }}
          className="inline-flex items-center gap-2 rounded-full bg-[rgb(var(--primary))] px-5 py-2.5 text-xs font-bold text-white cursor-pointer"
        >
          <FiPlus size={15} /> {showForm ? "Close Form" : "Add Address"}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))] p-5"
        >
          <input
            required
            placeholder="Recipient Full Name"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] px-3.5 py-2.5 text-sm outline-none"
          />
          <input
            required
            placeholder="Mobile Number"
            value={form.mobile}
            onChange={(e) => setForm({ ...form, mobile: e.target.value })}
            className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] px-3.5 py-2.5 text-sm outline-none"
          />
          <input
            required
            placeholder="Street Address, Apt / Suite"
            value={form.address_line}
            onChange={(e) => setForm({ ...form, address_line: e.target.value })}
            className="sm:col-span-2 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] px-3.5 py-2.5 text-sm outline-none"
          />
          <input
            required
            placeholder="City"
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] px-3.5 py-2.5 text-sm outline-none"
          />
          <input
            required
            placeholder="State"
            value={form.state}
            onChange={(e) => setForm({ ...form, state: e.target.value })}
            className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] px-3.5 py-2.5 text-sm outline-none"
          />
          <input
            required
            placeholder="Postal / PIN Code"
            value={form.pincode}
            onChange={(e) => setForm({ ...form, pincode: e.target.value })}
            className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] px-3.5 py-2.5 text-sm outline-none"
          />
          <input
            required
            placeholder="Country"
            value={form.country}
            onChange={(e) => setForm({ ...form, country: e.target.value })}
            className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] px-3.5 py-2.5 text-sm outline-none"
          />
          <select
            value={form.label}
            onChange={(e) => setForm({ ...form, label: e.target.value })}
            className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] px-3.5 py-2.5 text-sm outline-none"
          >
            <option value="Home">Home</option>
            <option value="Work">Work</option>
            <option value="Studio">Studio</option>
            <option value="Other">Other</option>
          </select>
          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={form.isDefault}
              onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
              className="accent-[rgb(var(--primary))]"
            />
            Set as default delivery address
          </label>
          <button
            type="submit"
            className="sm:col-span-2 rounded-xl bg-[rgb(var(--primary))] py-3 text-sm font-bold text-white cursor-pointer"
          >
            {editingId ? "Update Address" : "Save Address"}
          </button>
        </form>
      )}

      {addresses.length === 0 ? (
        <div className="py-12 text-center space-y-3">
          <FiMapPin className="mx-auto text-[rgb(var(--primary))]" size={30} />
          <p className="text-sm text-[rgb(var(--text-secondary))]">
            No saved addresses yet. Add your home or studio address for faster checkout.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {addresses.map((addr) => (
            <div
              key={addr._id}
              className={`rounded-2xl border p-5 space-y-3 ${
                addr.isDefault
                  ? "border-[rgb(var(--primary))] bg-[rgb(var(--accent-soft))]"
                  : "border-[rgb(var(--border))] bg-[rgb(var(--muted))]"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-[rgb(var(--surface))] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[rgb(var(--primary))]">
                  {addr.label || "Home"}
                </span>
                {addr.isDefault && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-green-600">
                    <FiCheck size={13} /> Default
                  </span>
                )}
              </div>

              <div className="space-y-1 text-sm">
                <p className="font-bold">{addr.fullName || "Recipient"}</p>
                <p className="text-xs text-[rgb(var(--text-secondary))]">
                  {addr.address_line}
                </p>
                <p className="text-xs text-[rgb(var(--text-secondary))]">
                  {addr.city}, {addr.state} {addr.pincode} · {addr.country}
                </p>
                <p className="text-xs font-semibold pt-1">Tel: {addr.mobile}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[rgb(var(--border))]">
                {!addr.isDefault && (
                  <button
                    type="button"
                    onClick={() => handleSetDefault(addr._id)}
                    className="text-xs font-bold text-[rgb(var(--primary))] hover:underline cursor-pointer mr-auto"
                  >
                    Set Default
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleEdit(addr)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--surface))] px-3 py-1.5 text-xs font-semibold cursor-pointer"
                >
                  <FiEdit2 size={12} /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(addr._id)}
                  className="inline-flex items-center gap-1 rounded-lg bg-red-500/10 text-[rgb(var(--danger))] px-3 py-1.5 text-xs font-semibold cursor-pointer"
                >
                  <FiTrash2 size={12} /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Addresses;
