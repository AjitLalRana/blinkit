import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  Eye,
  EyeOff,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import api from "../config/axios.config";
import { loadProducts } from "../store/reducres/productSlice";

const DISPLAY = "'Anton', 'Impact', 'Arial Narrow', sans-serif";

const ManageProducts = () => {
  const dispatch = useDispatch();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const fetchInventory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/admin/products");
      if (res?.data?.success) {
        setProducts(res.data.data);
        dispatch(
          loadProducts(res.data.data.filter((p) => p.publish !== false))
        );
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to load inventory");
    } finally {
      setLoading(false);
    }
  }, [dispatch]);

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory]);

  const categories = useMemo(() => {
    const names = new Set();
    products.forEach((p) => {
      (p.category || []).forEach((c) => {
        if (c?.name) names.add(c.name);
      });
    });
    return Array.from(names);
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (q && !`${p.name || ""} ${p.description || ""}`.toLowerCase().includes(q)) {
        return false;
      }
      if (statusFilter === "published" && !p.publish) return false;
      if (statusFilter === "draft" && p.publish) return false;
      if (statusFilter === "low-stock" && (p.stock === null || p.stock > 5)) {
        return false;
      }
      if (
        categoryFilter !== "all" &&
        !(p.category || []).some((c) => c?.name === categoryFilter)
      ) {
        return false;
      }
      return true;
    });
  }, [products, search, statusFilter, categoryFilter]);

  const handleTogglePublish = async (product) => {
    try {
      const res = await api.patch(`/product/update/${product._id}`, {
        publish: !product.publish,
      });
      if (res?.data?.success) {
        toast.success(res.data.data.publish ? "Product published" : "Moved to draft");
        await fetchInventory();
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update visibility");
    }
  };

  const handleDelete = async (product) => {
    try {
      const res = await api.delete(`/product/delete/${product._id}`);
      if (res?.data?.success) {
        toast.info(`Deleted ${product.name}`);
        await fetchInventory();
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to delete product");
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const res = await api.patch(`/product/update/${editing._id}`, {
        name: editing.name,
        description: editing.description,
        price: Number(editing.price),
        discount: Number(editing.discount || 0),
        stock: Number(editing.stock || 0),
        unit: editing.unit,
        publish: editing.publish,
      });
      if (res?.data?.success) {
        toast.success("Product updated");
        setEditing(null);
        await fetchInventory();
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to save changes");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[rgb(var(--primary))]">
            Catalog Management
          </p>
          <h2 className="text-3xl uppercase mt-1" style={{ fontFamily: DISPLAY }}>
            Inventory ({filtered.length})
          </h2>
        </div>
        <Link
          to="/admin/dashboard/add-product"
          className="inline-flex items-center justify-center gap-2 bg-[rgb(var(--primary))] hover:bg-[rgb(var(--primary-hover))] text-white px-5 py-2.5 rounded-xl transition-all shadow-sm text-sm font-bold"
        >
          <Plus size={18} />
          Add New Product
        </Link>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-wrap items-center gap-3 bg-[rgb(var(--surface))] p-4 rounded-2xl border border-[rgb(var(--border))]">
        <div className="relative flex-1 min-w-[220px]">
          <Search
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[rgb(var(--text-secondary))]"
            size={17}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products by name or description..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--background))] text-sm focus:ring-2 focus:ring-[rgb(var(--primary))] outline-none"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3.5 py-2 border border-[rgb(var(--border))] rounded-xl bg-[rgb(var(--background))] text-xs font-semibold outline-none cursor-pointer"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 border border-[rgb(var(--border))] rounded-xl bg-[rgb(var(--background))] text-xs font-semibold outline-none cursor-pointer"
        >
          <option value="all">All Statuses</option>
          <option value="published">Published</option>
          <option value="draft">Drafts</option>
          <option value="low-stock">Low Stock (≤5)</option>
        </select>
      </div>

      {/* Product Table */}
      <div className="bg-[rgb(var(--surface))] rounded-2xl border border-[rgb(var(--border))] overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-10 text-center text-sm text-[rgb(var(--text-secondary))]">
            Loading inventory...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-[rgb(var(--text-secondary))]">
            No products match your filters.
          </div>
        ) : (
          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[rgb(var(--muted))] text-[rgb(var(--text-secondary))] text-xs uppercase tracking-wider border-b border-[rgb(var(--border))]">
                  <th className="px-5 py-3.5 font-semibold">Product</th>
                  <th className="px-5 py-3.5 font-semibold">Category</th>
                  <th className="px-5 py-3.5 font-semibold">Price</th>
                  <th className="px-5 py-3.5 font-semibold">Stock</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgb(var(--border))]">
                {filtered.map((product) => (
                  <tr
                    key={product._id}
                    className="hover:bg-[rgb(var(--background))] transition-colors group"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3.5">
                        <div className="w-12 h-12 rounded-xl bg-[rgb(var(--muted))] overflow-hidden border border-[rgb(var(--border))] shrink-0">
                          <img
                            src={product.image?.[0] || ""}
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-sm capitalize truncate max-w-[220px]">
                            {product.name}
                          </p>
                          <p className="text-[11px] text-[rgb(var(--text-secondary))]">
                            {product.discount > 0 ? `${product.discount}% OFF` : "Standard"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-xs text-[rgb(var(--text-secondary))]">
                      {product.category?.[0]?.name || product.subCategory?.[0]?.name || "General"}
                    </td>
                    <td className="px-5 py-4 font-bold text-sm">
                      ₹{Number(product.price || 0).toLocaleString()}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`text-xs font-bold ${
                          product.stock > 5
                            ? "text-[rgb(var(--text-primary))]"
                            : product.stock > 0
                              ? "text-amber-600"
                              : "text-[rgb(var(--danger))]"
                        }`}
                      >
                        {product.stock > 0 ? `${product.stock} ${product.unit || "pcs"}` : "Out of Stock"}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() => handleTogglePublish(product)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold cursor-pointer ${
                          product.publish
                            ? "bg-green-100 text-green-700"
                            : "bg-[rgb(var(--muted))] text-[rgb(var(--text-secondary))]"
                        }`}
                      >
                        {product.publish ? <Eye size={12} /> : <EyeOff size={12} />}
                        {product.publish ? "Published" : "Draft"}
                      </button>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setEditing({
                              _id: product._id,
                              name: product.name || "",
                              description: product.description || "",
                              price: product.price ?? 0,
                              discount: product.discount ?? 0,
                              stock: product.stock ?? 0,
                              unit: product.unit || "Piece",
                              publish: Boolean(product.publish),
                            })
                          }
                          title="Edit"
                          className="p-2 hover:bg-[rgb(var(--accent-soft))] text-[rgb(var(--text-secondary))] hover:text-[rgb(var(--primary))] rounded-lg transition-colors cursor-pointer"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(product)}
                          title="Delete"
                          className="p-2 hover:bg-red-500/10 text-[rgb(var(--text-secondary))] hover:text-[rgb(var(--danger))] rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Product Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[rgb(var(--border))] pb-3">
              <h3 className="text-lg font-bold">Edit Product</h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 rounded-full hover:bg-[rgb(var(--muted))] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <input
                required
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                placeholder="Product Name"
                className="w-full rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))] px-3.5 py-2.5 text-sm outline-none"
              />
              <textarea
                rows={3}
                value={editing.description}
                onChange={(e) =>
                  setEditing({ ...editing, description: e.target.value })
                }
                placeholder="Description"
                className="w-full rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))] px-3.5 py-2.5 text-sm outline-none"
              />
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] font-bold uppercase text-[rgb(var(--text-secondary))]">
                    Price (₹)
                  </label>
                  <input
                    type="number"
                    required
                    value={editing.price}
                    onChange={(e) => setEditing({ ...editing, price: e.target.value })}
                    className="w-full mt-1 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))] px-3 py-2 text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-[rgb(var(--text-secondary))]">
                    Discount (%)
                  </label>
                  <input
                    type="number"
                    value={editing.discount}
                    onChange={(e) => setEditing({ ...editing, discount: e.target.value })}
                    className="w-full mt-1 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))] px-3 py-2 text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-[rgb(var(--text-secondary))]">
                    Stock
                  </label>
                  <input
                    type="number"
                    value={editing.stock}
                    onChange={(e) => setEditing({ ...editing, stock: e.target.value })}
                    className="w-full mt-1 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))] px-3 py-2 text-sm outline-none"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.publish}
                  onChange={(e) => setEditing({ ...editing, publish: e.target.checked })}
                  className="accent-[rgb(var(--primary))]"
                />
                Published in storefront
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 rounded-xl border border-[rgb(var(--border))] text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2 rounded-xl bg-[rgb(var(--primary))] text-white text-xs font-bold cursor-pointer"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageProducts;
