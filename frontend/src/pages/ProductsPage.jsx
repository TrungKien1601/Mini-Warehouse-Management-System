import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Plus,
  Upload,
  Search,
  Edit2,
  Trash2,
  ArrowDownToLine,
  ArrowUpFromLine,
  Package,
} from "lucide-react";
import toast from "react-hot-toast";
import { categoryApi, productApi, supplierApi } from "../api/wmsApi";
import { useAuth } from "../hooks/useAuth";
import Pagination from "../components/Pagination";
import ProductFormModal from "../components/ProductFormModal";
import CsvImportModal from "../components/CsvImportModal";
import StockActionModal from "../components/StockActionModal";
import ConfirmModal from "../components/ConfirmModal";
import {
  extractErrorMessage,
  formatCurrency,
  getImageUrl,
} from "../utils/formatters";

export default function ProductsPage() {
  const { isAdmin } = useAuth();
  const [searchParams] = useSearchParams();

  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState(null);
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [lowStock, setLowStock] = useState(searchParams.get("lowStock") === "true");
  const [sort, setSort] = useState("-createdAt");
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [stockModal, setStockModal] = useState({
    open: false,
    product: null,
    type: "IN",
  });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    async function loadLookups() {
      try {
        const [catRes, supRes] = await Promise.all([
          categoryApi.list({ limit: 100 }),
          supplierApi.list({ limit: 100 }),
        ]);
        setCategories(catRes.data || []);
        setSuppliers(supRes.data || []);
      } catch {
        // Handled on primary product load if session invalid
      }
    }
    loadLookups();
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 10, sort };
      if (search) params.search = search;
      if (categoryId) params.categoryId = categoryId;
      if (lowStock) params.lowStock = "true";

      const res = await productApi.list(params);
      setProducts(res.data || []);
      setMeta(res.meta || null);
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to load products"));
    } finally {
      setLoading(false);
    }
  }, [page, sort, search, categoryId, lowStock]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await productApi.remove(deleteTarget._id);
      toast.success(`Deleted ${deleteTarget.sku}`);
      setDeleteTarget(null);
      loadProducts();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Products & SKUs</h1>
          <p className="text-sm text-slate-500">
            Manage catalog metadata and trigger quick Stock-In / Stock-Out actions
          </p>
        </div>
        {isAdmin && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Upload className="h-4 w-4" />
              Import CSV
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingProduct(null);
                setFormOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Add Product
            </button>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by SKU or name..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <select
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
        >
          <option value="-createdAt">Newest First</option>
          <option value="name">Name (A-Z)</option>
          <option value="quantity">Stock (Low to High)</option>
          <option value="-quantity">Stock (High to Low)</option>
          <option value="-sellingPrice">Price (High to Low)</option>
        </select>

        <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
          <input
            type="checkbox"
            checked={lowStock}
            onChange={(e) => {
              setLowStock(e.target.checked);
              setPage(1);
            }}
            className="h-4 w-4 rounded text-indigo-600"
          />
          <span>Low stock items only</span>
        </label>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-12 animate-pulse rounded-lg bg-slate-100" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 text-center">
            <Package className="mb-2 h-10 w-10 text-slate-300" />
            <p className="text-sm font-medium text-slate-700">No products found</p>
            <p className="text-xs text-slate-500">
              Try clearing your filters or add a new SKU.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Cost / Sell</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((item) => {
                  const isOut = item.quantity === 0;
                  const isLow = item.quantity > 0 && item.quantity <= item.minStock;
                  const imgSrc = getImageUrl(item.imageUrl);

                  return (
                    <tr key={item._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {imgSrc ? (
                            <img
                              src={imgSrc}
                              alt={item.name}
                              className="h-10 w-10 rounded-lg border border-slate-200 object-cover"
                            />
                          ) : (
                            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
                              <Package className="h-5 w-5" />
                            </div>
                          )}
                          <div>
                            <Link
                              to={`/products/${item._id}`}
                              className="font-medium text-slate-900 hover:text-indigo-600"
                            >
                              {item.name}
                            </Link>
                            <p className="text-xs text-slate-500">
                              {item.supplierId?.name || "No supplier"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-700">
                        {item.sku}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {item.categoryId?.name || "—"}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        <div>Cost: {formatCurrency(item.costPrice)}</div>
                        <div className="font-semibold text-slate-900">
                          Sell: {formatCurrency(item.sellingPrice)}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            isOut
                              ? "bg-rose-100 text-rose-700"
                              : isLow
                              ? "bg-amber-100 text-amber-700"
                              : "bg-emerald-100 text-emerald-700"
                          }`}
                        >
                          {item.quantity} {item.unit}
                          {isOut ? " (Out)" : isLow ? " (Low)" : ""}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            title="Stock-In"
                            onClick={() =>
                              setStockModal({ open: true, product: item, type: "IN" })
                            }
                            className="rounded-md border border-emerald-200 bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100"
                          >
                            <ArrowDownToLine className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            title="Stock-Out"
                            disabled={item.quantity === 0}
                            onClick={() =>
                              setStockModal({ open: true, product: item, type: "OUT" })
                            }
                            className="rounded-md border border-amber-200 bg-amber-50 p-1.5 text-amber-700 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <ArrowUpFromLine className="h-4 w-4" />
                          </button>
                          {isAdmin && (
                            <>
                              <button
                                type="button"
                                title="Edit SKU"
                                onClick={() => {
                                  setEditingProduct(item);
                                  setFormOpen(true);
                                }}
                                className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                              >
                                <Edit2 className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                title="Delete SKU"
                                onClick={() => setDeleteTarget(item)}
                                className="rounded-md border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pagination meta={meta} onPageChange={setPage} />
      </div>

      <ProductFormModal
        open={formOpen}
        product={editingProduct}
        categories={categories}
        suppliers={suppliers}
        onSaved={loadProducts}
        onClose={() => setFormOpen(false)}
      />

      <CsvImportModal
        open={importOpen}
        onImported={loadProducts}
        onClose={() => setImportOpen(false)}
      />

      <StockActionModal
        open={stockModal.open}
        product={stockModal.product}
        initialType={stockModal.type}
        onCompleted={loadProducts}
        onClose={() => setStockModal({ open: false, product: null, type: "IN" })}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        danger
        title="Archive / Soft Delete Product"
        message={`Are you sure you want to remove "${deleteTarget?.name}" (${deleteTarget?.sku})? Historical audit logs will be preserved.`}
        confirmLabel="Delete Product"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
