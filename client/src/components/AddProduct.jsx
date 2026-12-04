import { useEffect, useState } from "react";
import { Upload, X, Plus, Info, ChevronLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import api from "../config/axios.config";
import { loadProducts } from "../store/reducres/productSlice";

const AddProduct = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: "",
    categoryId: "",
    subCategoryId: "",
    description: "",
    price: "",
    discount: "0",
    stock: "10",
    unit: "Piece",
  });
  const [specifications, setSpecifications] = useState([{ label: "", value: "" }]);

  useEffect(() => {
    Promise.allSettled([
      api.get("/admin/categories"),
      api.get("/admin/sub-categories"),
    ]).then(([catRes, subRes]) => {
      if (catRes.status === "fulfilled" && catRes.value?.data?.success) {
        setCategories(catRes.value.data.data);
      }
      if (subRes.status === "fulfilled" && subRes.value?.data?.success) {
        setSubCategories(subRes.value.data.data);
      }
    });
  }, []);

  const handleFileChange = (e) => {
    const selected = Array.from(e.target.files || []).slice(0, 5 - files.length);
    if (selected.length === 0) return;
    const nextFiles = [...files, ...selected].slice(0, 5);
    setFiles(nextFiles);
    setPreviews(nextFiles.map((f) => URL.createObjectURL(f)));
  };

  const removeImage = (idx) => {
    const nextFiles = files.filter((_, i) => i !== idx);
    setFiles(nextFiles);
    setPreviews(nextFiles.map((f) => URL.createObjectURL(f)));
  };

  const addSpec = () =>
    setSpecifications([...specifications, { label: "", value: "" }]);
  const removeSpec = (index) =>
    setSpecifications(specifications.filter((_, i) => i !== index));
  const updateSpec = (index, field, val) => {
    setSpecifications(
      specifications.map((s, i) => (i === index ? { ...s, [field]: val } : s))
    );
  };

  const submitProduct = async (publish) => {
    if (!form.name.trim() || !form.description.trim() || !form.price) {
      toast.error("Name, description, and price are required");
      return;
    }
    if (files.length === 0) {
      toast.error("Please upload at least 1 product image");
      return;
    }

    setSubmitting(true);
    try {
      const payload = new FormData();
      payload.append("name", form.name.trim());
      payload.append("description", form.description.trim());
      payload.append("price", form.price);
      payload.append("discount", form.discount || "0");
      payload.append("stock", form.stock || "0");
      payload.append("unit", form.unit || "Piece");
      payload.append("publish", String(publish));
      if (form.categoryId) payload.append("category", form.categoryId);
      if (form.subCategoryId) payload.append("subCategory", form.subCategoryId);

      const moreDetails = {};
      specifications.forEach((s) => {
        if (s.label.trim() && s.value.trim()) {
          moreDetails[s.label.trim()] = s.value.trim();
        }
      });
      payload.append("more_details", JSON.stringify(moreDetails));
      files.forEach((file) => payload.append("productImages", file));

      const res = await api.post("/product/create", payload, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      if (res?.data?.success) {
        toast.success(publish ? "Product published!" : "Saved as draft");
        const prodRes = await api.get("/product/get-products").catch(() => null);
        if (prodRes?.data?.success) dispatch(loadProducts(prodRes.data.data));
        navigate("/admin/dashboard/products");
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to create product");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto pb-16">
      <div className="flex items-center gap-4 mb-8">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="p-2 hover:bg-[rgb(var(--muted))] rounded-full transition-colors cursor-pointer"
        >
          <ChevronLeft size={24} />
        </button>
        <div>
          <h2 className="text-2xl font-serif font-bold text-[rgb(var(--text-primary))]">
            New Product
          </h2>
          <p className="text-[rgb(var(--text-secondary))] text-sm">
            Fill in the details to list a new item in your collection
          </p>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitProduct(true);
        }}
        className="space-y-8"
      >
        {/* 1. IMAGE UPLOAD SECTION */}
        <section className="bg-[rgb(var(--surface))] p-6 rounded-2xl border border-[rgb(var(--border))] shadow-sm">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Upload size={18} className="text-[rgb(var(--primary))]" /> Product Gallery (Up to 5)
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {previews.map((img, idx) => (
              <div
                key={idx}
                className="relative aspect-square rounded-xl overflow-hidden border border-[rgb(var(--border))]"
              >
                <img src={img} alt="preview" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => removeImage(idx)}
                  className="absolute top-1.5 right-1.5 p-1 bg-red-500 text-white rounded-full cursor-pointer"
                >
                  <X size={12} />
                </button>
              </div>
            ))}
            {files.length < 5 && (
              <label className="aspect-square flex flex-col items-center justify-center border-2 border-dashed border-[rgb(var(--border))] rounded-xl cursor-pointer hover:bg-[rgb(var(--muted))] transition-colors">
                <Plus size={24} className="text-[rgb(var(--text-secondary))]" />
                <span className="text-xs text-[rgb(var(--text-secondary))] mt-2">
                  Upload
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/gif"
                  className="hidden"
                  multiple
                  onChange={handleFileChange}
                />
              </label>
            )}
          </div>
        </section>

        {/* 2. BASIC INFORMATION */}
        <section className="bg-[rgb(var(--surface))] p-6 rounded-2xl border border-[rgb(var(--border))] shadow-sm grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-1">Product Name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-[rgb(var(--border))] bg-transparent outline-none focus:ring-2 focus:ring-[rgb(var(--primary))]"
              placeholder="e.g. Hand-Woven Rattan Armchair"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Category</label>
            <select
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] outline-none cursor-pointer"
            >
              <option value="">Select Category</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Sub-Category</label>
            <select
              value={form.subCategoryId}
              onChange={(e) => setForm({ ...form, subCategoryId: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] outline-none cursor-pointer"
            >
              <option value="">Select Sub-Category</option>
              {subCategories.map((sub) => (
                <option key={sub._id} value={sub._id}>
                  {sub.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea
              rows="4"
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-[rgb(var(--border))] bg-transparent outline-none focus:ring-2 focus:ring-[rgb(var(--primary))]"
              placeholder="Describe the craftsmanship, materials, and vibe..."
            />
          </div>
        </section>

        {/* 3. INVENTORY & PRICING */}
        <section className="bg-[rgb(var(--surface))] p-6 rounded-2xl border border-[rgb(var(--border))] shadow-sm grid grid-cols-1 md:grid-cols-4 gap-5">
          <div>
            <label className="block text-sm font-medium mb-1">Price (₹)</label>
            <input
              type="number"
              required
              min="1"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-[rgb(var(--border))] bg-transparent outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Discount (%)</label>
            <input
              type="number"
              min="0"
              max="90"
              value={form.discount}
              onChange={(e) => setForm({ ...form, discount: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-[rgb(var(--border))] bg-transparent outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Stock Quantity</label>
            <input
              type="number"
              min="0"
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-[rgb(var(--border))] bg-transparent outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Unit</label>
            <input
              type="text"
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-[rgb(var(--border))] bg-transparent outline-none"
            />
          </div>
        </section>

        {/* 4. MORE DETAILS */}
        <section className="bg-[rgb(var(--surface))] p-6 rounded-2xl border border-[rgb(var(--border))] shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Info size={18} className="text-[rgb(var(--primary))]" /> Specifications
            </h3>
            <button
              type="button"
              onClick={addSpec}
              className="text-sm text-[rgb(var(--primary))] font-medium flex items-center gap-1 cursor-pointer"
            >
              <Plus size={14} /> Add Spec
            </button>
          </div>

          <div className="space-y-3">
            {specifications.map((spec, index) => (
              <div key={index} className="flex gap-3">
                <input
                  type="text"
                  value={spec.label}
                  onChange={(e) => updateSpec(index, "label", e.target.value)}
                  placeholder="Label (e.g. Material)"
                  className="flex-1 p-2 rounded-xl border border-[rgb(var(--border))] bg-transparent text-sm"
                />
                <input
                  type="text"
                  value={spec.value}
                  onChange={(e) => updateSpec(index, "value", e.target.value)}
                  placeholder="Value (e.g. Oak Wood)"
                  className="flex-1 p-2 rounded-xl border border-[rgb(var(--border))] bg-transparent text-sm"
                />
                <button
                  type="button"
                  onClick={() => removeSpec(index)}
                  className="p-2 text-red-400 hover:text-red-600 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* SUBMIT BUTTONS */}
        <div className="flex items-center justify-end gap-4 border-t border-[rgb(var(--border))] pt-6">
          <button
            type="button"
            disabled={submitting}
            onClick={() => submitProduct(false)}
            className="px-6 py-2.5 rounded-xl border border-[rgb(var(--border))] hover:bg-[rgb(var(--muted))] transition-colors cursor-pointer"
          >
            Save as Draft
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-8 py-2.5 rounded-xl bg-[rgb(var(--primary))] text-white font-bold hover:bg-[rgb(var(--primary-hover))] shadow-lg transition-all cursor-pointer"
          >
            {submitting ? "Publishing..." : "Publish Product"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddProduct;
