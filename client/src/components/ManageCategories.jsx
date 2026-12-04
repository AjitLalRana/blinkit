import { useCallback, useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Image as ImageIcon, X } from "lucide-react";
import { toast } from "react-toastify";
import api from "../config/axios.config";

const ManageCategories = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [categories, setCategories] = useState([]);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const fetchCategories = useCallback(async () => {
    try {
      const res = await api.get("/admin/categories");
      if (res?.data?.success) setCategories(res.data.data);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to load categories");
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const openModal = (cat = null) => {
    setEditing(cat);
    setName(cat?.name || "");
    setImageUrl(cat?.image || "");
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
      if (imageUrl.trim()) body.append("imageUrl", imageUrl.trim());
      if (imageFile) body.append("image", imageFile);

      if (editing) {
        await api.patch(`/admin/categories/${editing._id}`, body, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        toast.success("Category updated");
      } else {
        await api.post("/admin/add-category", body, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        toast.success("Category added");
      }
      setIsModalOpen(false);
      await fetchCategories();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to save category");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/admin/categories/${id}`);
      toast.info("Category deleted");
      await fetchCategories();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to delete category");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-serif font-bold text-[rgb(var(--text-primary))]">
            Categories ({categories.length})
          </h2>
          <p className="text-[rgb(var(--text-secondary))] text-sm">
            Manage your main decor collections
          </p>
        </div>
        <button
          type="button"
          onClick={() => openModal()}
          className="flex items-center gap-2 bg-[rgb(var(--primary))] hover:bg-[rgb(var(--primary-hover))] text-white px-4 py-2 rounded-xl transition-all shadow-sm cursor-pointer text-sm font-bold"
        >
          <Plus size={18} />
          <span>Add Category</span>
        </button>
      </div>

      <div className="bg-[rgb(var(--surface))] rounded-2xl border border-[rgb(var(--border))] overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-[rgb(var(--muted))] text-[rgb(var(--text-secondary))] text-xs uppercase tracking-wider">
            <tr>
              <th className="px-6 py-4 font-medium">Image</th>
              <th className="px-6 py-4 font-medium">Category Name</th>
              <th className="px-6 py-4 font-medium">Created At</th>
              <th className="px-6 py-4 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[rgb(var(--border))]">
            {categories.map((cat) => (
              <tr key={cat._id} className="hover:bg-[rgb(var(--background))] transition-colors">
                <td className="px-6 py-4">
                  <div className="w-12 h-12 rounded-xl overflow-hidden border border-[rgb(var(--border))] bg-[rgb(var(--muted))]">
                    {cat.image ? (
                      <img src={cat.image} alt={cat.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[rgb(var(--text-secondary))]">
                        <ImageIcon size={20} />
                      </div>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 font-semibold text-[rgb(var(--text-primary))]">
                  {cat.name}
                </td>
                <td className="px-6 py-4 text-xs text-[rgb(var(--text-secondary))]">
                  {cat.createdAt ? new Date(cat.createdAt).toLocaleDateString() : "—"}
                </td>
                <td className="px-6 py-4 text-right space-x-3">
                  <button
                    type="button"
                    onClick={() => openModal(cat)}
                    className="text-[rgb(var(--text-secondary))] hover:text-[rgb(var(--primary))] transition-colors cursor-pointer"
                  >
                    <Pencil size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(cat._id)}
                    className="text-[rgb(var(--danger))] hover:opacity-80 transition-colors cursor-pointer"
                  >
                    <Trash2 size={18} />
                  </button>
                </td>
              </tr>
            ))}
            {categories.length === 0 && (
              <tr>
                <td colSpan={4} className="px-6 py-10 text-center text-sm text-[rgb(var(--text-secondary))]">
                  No categories yet. Add your first category above.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm p-4">
          <div className="bg-[rgb(var(--surface))] w-full max-w-md p-6 sm:p-8 rounded-2xl shadow-2xl border border-[rgb(var(--border))]">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold">
                {editing ? "Edit Category" : "New Category"}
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
                <label className="text-sm font-medium">Category Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Living Room"
                  className="w-full p-2.5 rounded-xl border border-[rgb(var(--border))] bg-transparent focus:ring-2 focus:ring-[rgb(var(--primary))] outline-none"
                />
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
                  placeholder="https://..."
                  className="w-full p-2.5 rounded-xl border border-[rgb(var(--border))] bg-transparent focus:ring-2 focus:ring-[rgb(var(--primary))] outline-none"
                />
              </div>

              <div className="pt-4 flex gap-3">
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
                  {saving ? "Saving..." : "Save Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageCategories;
