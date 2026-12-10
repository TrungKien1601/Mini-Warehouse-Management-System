import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Package, ArrowDownToLine, ArrowUpFromLine } from "lucide-react";
import toast from "react-hot-toast";
import { productApi } from "../api/wmsApi";
import StockActionModal from "../components/StockActionModal";
import {
  extractErrorMessage,
  formatCurrency,
  formatDateTime,
  getImageUrl,
} from "../utils/formatters";

export default function ProductDetailPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [stockModal, setStockModal] = useState({ open: false, type: "IN" });

  const loadDetail = useCallback(async () => {
    setLoading(true);
    try {
      const res = await productApi.getById(id);
      setData(res.data);
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to load product details"));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  if (loading) {
    return <div className="h-64 animate-pulse rounded-xl bg-white p-6" />;
  }

  if (!data?.product) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
        <p className="text-slate-700">Product not found.</p>
        <Link
          to="/products"
          className="mt-3 inline-block text-sm font-medium text-indigo-600 hover:underline"
        >
          Back to Products
        </Link>
      </div>
    );
  }

  const { product, recentMovements } = data;
  const imgSrc = getImageUrl(product.imageUrl);

  return (
    <div className="space-y-6">
      <Link
        to="/products"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Products
      </Link>

      <div className="grid gap-6 rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:grid-cols-3">
        <div className="flex items-center justify-center rounded-xl border border-slate-100 bg-slate-50 p-4">
          {imgSrc ? (
            <img
              src={imgSrc}
              alt={product.name}
              className="max-h-56 rounded-lg object-contain"
            />
          ) : (
            <Package className="h-20 w-20 text-slate-300" />
          )}
        </div>

        <div className="space-y-4 lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                {product.sku}
              </span>
              <h1 className="mt-2 text-2xl font-bold text-slate-900">
                {product.name}
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                {product.description || "No description provided."}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setStockModal({ open: true, type: "IN" })}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700"
              >
                <ArrowDownToLine className="h-4 w-4" />
                Stock-In
              </button>
              <button
                type="button"
                disabled={product.quantity === 0}
                onClick={() => setStockModal({ open: true, type: "OUT" })}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-2 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-40"
              >
                <ArrowUpFromLine className="h-4 w-4" />
                Stock-Out
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-4">
            <div>
              <p className="text-xs text-slate-500">Current Stock</p>
              <p className="text-lg font-bold text-slate-900">
                {product.quantity} {product.unit}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Min Threshold</p>
              <p className="text-lg font-bold text-slate-900">
                {product.minStock} {product.unit}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Cost Price</p>
              <p className="text-base font-semibold text-slate-900">
                {formatCurrency(product.costPrice)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Selling Price</p>
              <p className="text-base font-semibold text-indigo-700">
                {formatCurrency(product.sellingPrice)}
              </p>
            </div>
          </div>

          <div className="grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
            <div>
              Category:{" "}
              <strong className="text-slate-900">
                {product.categoryId?.name || "—"}
              </strong>
            </div>
            <div>
              Supplier:{" "}
              <strong className="text-slate-900">
                {product.supplierId?.name || "—"}
              </strong>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="mb-4 text-base font-semibold text-slate-900">
          Recent Movements for this SKU
        </h2>
        {recentMovements?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-4">Reference</th>
                  <th className="py-2 pr-4">Type</th>
                  <th className="py-2 pr-4">Qty</th>
                  <th className="py-2 pr-4">Before → After</th>
                  <th className="py-2 pr-4">By</th>
                  <th className="py-2 pr-4">Note</th>
                  <th className="py-2">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentMovements.map((m) => (
                  <tr key={m._id}>
                    <td className="py-2.5 pr-4 font-mono text-xs">{m.referenceCode}</td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          m.type === "IN"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {m.type}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 font-semibold">{m.quantity}</td>
                    <td className="py-2.5 pr-4 text-xs">
                      {m.beforeQty} → <strong>{m.afterQty}</strong>
                    </td>
                    <td className="py-2.5 pr-4">{m.performedBy?.name || "—"}</td>
                    <td className="py-2.5 pr-4 text-slate-600">{m.note || "—"}</td>
                    <td className="py-2.5 text-xs text-slate-500">
                      {formatDateTime(m.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-slate-500">No movement history yet.</p>
        )}
      </div>

      <StockActionModal
        open={stockModal.open}
        product={product}
        initialType={stockModal.type}
        onCompleted={loadDetail}
        onClose={() => setStockModal({ open: false, type: "IN" })}
      />
    </div>
  );
}
