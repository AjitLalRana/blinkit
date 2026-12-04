import { useCallback, useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Layers, X, ChevronDown } from "lucide-react";
import { toast } from "react-toastify";
import api from "../config/axios.config";

const ManageSubCategories = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [catRes, subRes] = await Promise.all([
        api.get("/admin/categories"),
        api.get("/admin/sub-categories"),
      ]);
      if (catRes?.data?.success) setCategories(catRes.data.data);
      if (subRes?.data?.success) setSubCategories(subRes.data.data);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to load sub-categories");
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const openModal = (sub = null) => {
    setEditing(sub);
    setName(sub?.name || "");
    setCategoryId(sub?.category?.[0]?._id || "");
    setImageUrl(sub?.image || "");
    setImageFile(null);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const body = new FormData();
      body.append("name", name.trim());
      if (categoryId) body.append("categoryId", categoryId);
      if (imageUrl.trim()) body.append("imageUrl", imageUrl.trim());
      if (imageFile) body.append("image", imageFile);

      if (editing) {
        await api.patch(`/admin/sub-categories/${editing._id}`, body, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        toast.success("Sub-category updated");
      } else {
        await api.post("/admin/add-sub-category", body, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        toast.success("Sub-category added");
      }
      setIsModalOpen(false);
      await fetchData();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to save sub-category");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/admin/sub-categories/${id}`);
      toast.info("Sub-category deleted");
      await fetchData();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to delete sub-category");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-serif font-bold text-[rgb(var(--text-primary))]">
            Sub-Categories ({subCategories.length})
          </h2>
          <p className="text-[rgb(var(--text-secondary))] text-sm">
            Organize products into specific niche groups
          </p>
        </div>
        <button
          type="button"
          onClick={() => openModal()}
          className="flex items-center gap-2 bg-[rgb(var(--primary))] hover:bg-[rgb(var(--primary-hover))] text-white px-4 py-2 rounded-xl transition-all shadow-md cursor-pointer text-sm font-bold"
        >
          <Plus size={18} />
          <span>New Sub-Category</span>
        </button>
      </div>

      <div className="bg-[rgb(var(--surface))] rounded-2xl border border-[rgb(var(--border))] overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-[rgb(var(--muted))] text-[rgb(var(--text-secondary))] text-xs uppercase tracking-wider">
            <tr>
              <th className="px-6 py-4 font-medium">Image</th>
              <th className="px-6 py-4 font-medium">Sub-Category</th>
              <th className="px-6 py-4 font-medium">Parent Category</th>
              <th className="px-6 py-4 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[rgb(var(--border))]">
            {subCategories.map((sub) => (
              <tr key={sub._id} className="hover:bg-[rgb(var(--background))] transition-colors">
                <td className="px-6 py-4">
                  <div className="w-12 h-12 rounded-xl overflow-hidden border border-[rgb(var(--border))] bg-[rgb(var(--muted))]">
                    {sub.image ? (
                      <img src={sub.image} alt={sub.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[rgb(var(--text-secondary))]">
                        <Layers size={18} />
                      </div>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 font-semibold text-[rgb(var(--text-primary))]">
                  {sub.name}
                </td>
                <td className="px-6 py-4">
                  <span className="px-3 py-1 bg-[rgb(var(--accent-soft))] text-[rgb(var(--primary))] text-xs font-bold rounded-full border border-[rgb(var(--accent))] uppercase tracking-tight">
                    {sub.category?.[0]?.name || "Uncategorized"}
                  </span>
                </td>
                <td className="px-6 py-4 text-right space-x-3">
                  <button
                    type="button"
                    onClick={() => openModal(sub)}
                    className="text-[rgb(var(--text-secondary))] hover:text-[rgb(var(--primary))] cursor-pointer"
                  >
                    <Pencil size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(sub._id)}
                    className="text-[rgb(var(--danger))] hover:opacity-70 cursor-pointer"
                  >
                    <Trash2 size={18} />
                  </button>
                </td>
              </tr>
            ))}
            {subCategories.length === 0 && (
              <tr>
                <td colSpan={4} className="px-6 py-10 text-center text-sm text-[rgb(var(--text-secondary))]">
                  No sub-categories yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-[rgb(var(--surface))] w-full max-w-md p-6 sm:p-8 rounded-2xl shadow-2xl border border-[rgb(var(--border))]">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold">
                {editing ? "Edit Sub-Category" : "Add Sub-Category"}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 hover:bg-[rgb(var(--muted))] rounded-full cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-sm font-medium">Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Minimalist Vases"
                  className="w-full p-2.5 rounded-xl border border-[rgb(var(--border))] bg-transparent focus:ring-2 focus:ring-[rgb(var(--primary))] outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium">Parent Category</label>
                <div className="relative">
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] focus:ring-2 focus:ring-[rgb(var(--primary))] outline-none appearance-none cursor-pointer"
                  >
                    <option value="">Select a category</option>
                    {categories.map((cat) => (
                      <option key={cat._id} value={cat._id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="absolute right-3 top-3 pointer-events-none text-[rgb(var(--text-secondary))]"
                    size={18}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium">Upload Image (Optional)</label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/gif"
                  onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                  className="w-full text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium">Or Image URL</label>
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="Paste URL here"
                  className="w-full p-2.5 rounded-xl border border-[rgb(var(--border))] bg-transparent focus:ring-2 focus:ring-[rgb(var(--primary))] outline-none"
                />
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-2.5 border border-[rgb(var(--border))] rounded-xl hover:bg-[rgb(var(--muted))] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2.5 bg-[rgb(var(--primary))] text-white rounded-xl hover:bg-[rgb(var(--primary-hover))] shadow-md cursor-pointer font-bold"
                >
                  {saving ? "Saving..." : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageSubCategories;
