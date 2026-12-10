import { useEffect, useState } from "react";
import { X, Upload } from "lucide-react";
import toast from "react-hot-toast";
import { productApi } from "../api/wmsApi";
import { extractErrorMessage, getImageUrl } from "../utils/formatters";

const UNITS = ["pcs", "box", "kg", "set", "liter"];

const emptyForm = {
  sku: "",
  name: "",
  categoryId: "",
  supplierId: "",
  unit: "pcs",
  costPrice: "",
  sellingPrice: "",
  quantity: "0",
  minStock: "5",
  description: "",
};

export default function ProductFormModal({
  open,
  product,
  categories,
  suppliers,
  onSaved,
  onClose,
}) {
  const isEdit = Boolean(product);
  const [form, setForm] = useState(emptyForm);
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (product) {
      setForm({
        sku: product.sku || "",
        name: product.name || "",
        categoryId: product.categoryId?._id || product.categoryId || "",
        supplierId: product.supplierId?._id || product.supplierId || "",
        unit: product.unit || "pcs",
        costPrice: String(product.costPrice ?? ""),
        sellingPrice: String(product.sellingPrice ?? ""),
        quantity: String(product.quantity ?? 0),
        minStock: String(product.minStock ?? 5),
        description: product.description || "",
      });
      setPreviewUrl(getImageUrl(product.imageUrl));
    } else {
      setForm({
        ...emptyForm,
        categoryId: categories[0]?._id || "",
      });
      setPreviewUrl("");
    }
    setImageFile(null);
  }, [open, product, categories]);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  if (!open) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Only JPEG, PNG, or WebP images are supported");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Image size must be under 2MB");
      return;
    }
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("sku", form.sku.trim().toUpperCase());
      fd.append("name", form.name.trim());
      fd.append("categoryId", form.categoryId);
      fd.append("supplierId", form.supplierId || "");
      fd.append("unit", form.unit);
      fd.append("costPrice", form.costPrice);
      fd.append("sellingPrice", form.sellingPrice);
      fd.append("minStock", form.minStock);
      fd.append("description", form.description.trim());
      if (!isEdit) {
        fd.append("quantity", form.quantity || "0");
      }
      if (imageFile) {
        fd.append("image", imageFile);
      }

      if (isEdit) {
        await productApi.update(product._id, fd);
        toast.success("Product updated");
      } else {
        await productApi.create(fd);
        toast.success("Product created");
      }
      onSaved();
      onClose();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
          <h3 className="text-lg font-semibold text-slate-900">
            {isEdit ? `Edit SKU: ${product.sku}` : "Add New Product (SKU)"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                SKU Code *
              </label>
              <input
                name="sku"
                value={form.sku}
                onChange={handleChange}
                required
                placeholder="e.g. ELEC-MON-24"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                Product Name *
              </label>
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                required
                placeholder="Product title"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                Category *
              </label>
              <select
                name="categoryId"
                value={form.categoryId}
                onChange={handleChange}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                <option value="">Select category</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                Supplier
              </label>
              <select
                name="supplierId"
                value={form.supplierId}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                <option value="">None</option>
                {suppliers.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                Cost Price (VND) *
              </label>
              <input
                type="number"
                min="0"
                name="costPrice"
                value={form.costPrice}
                onChange={handleChange}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                Selling Price (VND) *
              </label>
              <input
                type="number"
                min="0"
                name="sellingPrice"
                value={form.sellingPrice}
                onChange={handleChange}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                Unit
              </label>
              <select
                name="unit"
                value={form.unit}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                {UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                Min Stock Alert Threshold
              </label>
              <input
                type="number"
                min="0"
                name="minStock"
                value={form.minStock}
                onChange={handleChange}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            {!isEdit ? (
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Initial Stock Quantity
                </label>
                <input
                  type="number"
                  min="0"
                  name="quantity"
                  value={form.quantity}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
            ) : (
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Current Stock (Use Stock In/Out to adjust)
                </label>
                <input
                  type="text"
                  disabled
                  value={`${product.quantity} ${product.unit}`}
                  className="w-full cursor-not-allowed rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-sm text-slate-500"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                Product Image (Max 2MB)
              </label>
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-slate-300 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50">
                <Upload className="h-4 w-4" />
                <span>{imageFile ? imageFile.name : "Choose JPEG/PNG/WebP"}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {previewUrl && (
            <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-2">
              <img
                src={previewUrl}
                alt="Preview"
                className="h-16 w-16 rounded-md object-cover"
              />
              <span className="text-xs text-slate-500">Image preview</span>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
              Description
            </label>
            <textarea
              name="description"
              rows={2}
              value={form.description}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting ? "Saving..." : isEdit ? "Update SKU" : "Create SKU"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
