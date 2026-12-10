import { useEffect, useState } from "react";
import { ArrowDownToLine, ArrowUpFromLine, CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";
import { productApi, stockApi } from "../api/wmsApi";
import ConfirmModal from "../components/ConfirmModal";
import { extractErrorMessage } from "../utils/formatters";

export default function StockOperationsPage() {
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  const [type, setType] = useState("IN");
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [lastResult, setLastResult] = useState(null);

  const loadProducts = async () => {
    try {
      const res = await productApi.list({ limit: 100, sort: "name" });
      const items = res.data || [];
      setProducts(items);
      if (items.length && !productId) {
        setProductId(items[0]._id);
      }
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to load products"));
    } finally {
      setLoadingProducts(false);
    }
  };

  useEffect(() => {
    loadProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedProduct = products.find((p) => p._id === productId);
  const qtyNum = Number(quantity) || 0;
  const currentStock = selectedProduct?.quantity ?? 0;
  const projectedStock =
    type === "IN" ? currentStock + qtyNum : currentStock - qtyNum;
  const invalidStockOut = type === "OUT" && qtyNum > currentStock;

  const executeOperation = async () => {
    setSubmitting(true);
    try {
      const payload = {
        productId,
        quantity: qtyNum,
        note: note.trim(),
      };
      const res =
        type === "IN"
          ? await stockApi.stockIn(payload)
          : await stockApi.stockOut(payload);

      setLastResult(res.data);
      toast.success(
        type === "IN"
          ? `Stock-In ${res.data.movement.referenceCode} recorded`
          : `Stock-Out ${res.data.movement.referenceCode} recorded`
      );
      setQuantity("1");
      setNote("");
      setConfirmOpen(false);
      await loadProducts();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!selectedProduct || qtyNum < 1) {
      toast.error("Please choose a product and quantity >= 1");
      return;
    }
    if (invalidStockOut) {
      toast.error("Insufficient stock for Stock-Out");
      return;
    }
    if (type === "OUT") {
      setConfirmOpen(true);
    } else {
      executeOperation();
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Stock In / Out</h1>
        <p className="text-sm text-slate-500">
          Every adjustment creates an immutable audit movement and validates stock levels atomically
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <form onSubmit={handleFormSubmit} className="space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setType("IN")}
              className={`flex items-center justify-center gap-2 rounded-xl border py-3 text-sm font-semibold ${
                type === "IN"
                  ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                  : "border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              <ArrowDownToLine className="h-4 w-4" />
              Stock-In (Receive)
            </button>
            <button
              type="button"
              onClick={() => setType("OUT")}
              className={`flex items-center justify-center gap-2 rounded-xl border py-3 text-sm font-semibold ${
                type === "OUT"
                  ? "border-amber-600 bg-amber-50 text-amber-700"
                  : "border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              <ArrowUpFromLine className="h-4 w-4" />
              Stock-Out (Dispatch)
            </button>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
              Select Product (SKU)
            </label>
            <select
              value={productId}
              disabled={loadingProducts}
              onChange={(e) => setProductId(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            >
              {products.map((p) => (
                <option key={p._id} value={p._id}>
                  [{p.sku}] {p.name} — Stock: {p.quantity} {p.unit}
                </option>
              ))}
            </select>
          </div>

          {selectedProduct && (
            <div className="grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4 text-sm">
              <div>
                <p className="text-xs text-slate-500">Current On-Hand</p>
                <p className="mt-0.5 text-lg font-bold text-slate-900">
                  {currentStock} {selectedProduct.unit}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">After Movement</p>
                <p
                  className={`mt-0.5 text-lg font-bold ${
                    projectedStock < 0 ? "text-rose-600" : "text-indigo-700"
                  }`}
                >
                  {projectedStock} {selectedProduct.unit}
                </p>
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
              Quantity
            </label>
            <input
              type="number"
              min="1"
              step="1"
              required
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            />
            {invalidStockOut && (
              <p className="mt-1 text-xs font-medium text-rose-600">
                Insufficient stock: available {currentStock} {selectedProduct?.unit}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
              Note / Reference Document
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                type === "IN"
                  ? "e.g. PO-2026-105 from Saigon Tech"
                  : "e.g. SO-2026-882 customer dispatch"
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || invalidStockOut || !selectedProduct}
            className={`w-full rounded-lg py-2.5 text-sm font-semibold text-white transition-colors disabled:opacity-50 ${
              type === "IN"
                ? "bg-emerald-600 hover:bg-emerald-700"
                : "bg-amber-600 hover:bg-amber-700"
            }`}
          >
            {submitting
              ? "Recording..."
              : type === "IN"
              ? "Record Stock-In"
              : "Review & Confirm Stock-Out"}
          </button>
        </form>
      </div>

      {lastResult?.movement && (
        <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          <div>
            <p className="font-semibold">
              Recorded {lastResult.movement.referenceCode} ({lastResult.movement.type})
            </p>
            <p className="text-xs text-emerald-800">
              {lastResult.movement.productId?.sku}: {lastResult.movement.beforeQty} →{" "}
              {lastResult.movement.afterQty} {lastResult.movement.productId?.unit}
            </p>
          </div>
        </div>
      )}

      <ConfirmModal
        open={confirmOpen}
        title="Confirm Stock-Out Dispatch"
        message={`Dispatch ${qtyNum} ${selectedProduct?.unit || ""} of ${selectedProduct?.sku || ""}? Remaining stock will be ${projectedStock}.`}
        confirmLabel="Confirm Dispatch"
        loading={submitting}
        onConfirm={executeOperation}
        onClose={() => setConfirmOpen(false)}
      />
    </div>
  );
}
