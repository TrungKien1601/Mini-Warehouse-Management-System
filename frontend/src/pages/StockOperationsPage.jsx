import { useEffect, useState } from "react";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  ClipboardCheck,
  CheckCircle2,
  Printer,
} from "lucide-react";
import toast from "react-hot-toast";
import { productApi, stockApi } from "../api/wmsApi";
import { useAuth } from "../hooks/useAuth";
import ConfirmModal from "../components/ConfirmModal";
import PrintSlipModal from "../components/PrintSlipModal";
import { extractErrorMessage } from "../utils/formatters";

export default function StockOperationsPage() {
  const { isAdmin } = useAuth();
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  const [type, setType] = useState("IN");
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [lastResult, setLastResult] = useState(null);
  const [printMovement, setPrintMovement] = useState(null);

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
  const qtyNum = Number(quantity);
  const currentStock = selectedProduct?.quantity ?? 0;

  const projectedStock =
    type === "IN"
      ? currentStock + (qtyNum || 0)
      : type === "OUT"
      ? currentStock - (qtyNum || 0)
      : Number.isNaN(qtyNum)
      ? currentStock
      : qtyNum;

  const invalidStockOut = type === "OUT" && (qtyNum < 1 || qtyNum > currentStock);
  const invalidAdjust =
    type === "ADJUST" &&
    (Number.isNaN(qtyNum) || qtyNum < 0 || qtyNum === currentStock || note.trim().length < 3);

  const switchMode = (nextType) => {
    setType(nextType);
    if (nextType === "ADJUST" && selectedProduct) {
      setQuantity(String(selectedProduct.quantity));
    } else if (nextType !== "ADJUST") {
      setQuantity("1");
    }
  };

  const executeOperation = async () => {
    setSubmitting(true);
    try {
      let res;
      if (type === "IN") {
        res = await stockApi.stockIn({
          productId,
          quantity: qtyNum,
          note: note.trim(),
        });
        toast.success(`Stock-In ${res.data.movement.referenceCode} recorded`);
      } else if (type === "OUT") {
        res = await stockApi.stockOut({
          productId,
          quantity: qtyNum,
          note: note.trim(),
        });
        toast.success(`Stock-Out ${res.data.movement.referenceCode} recorded`);
      } else {
        res = await stockApi.adjust({
          productId,
          countedQuantity: qtyNum,
          note: note.trim(),
        });
        toast.success(`Adjustment ${res.data.movement.referenceCode} recorded`);
      }

      setLastResult(res.data);
      setQuantity(type === "ADJUST" ? String(res.data.product.quantity) : "1");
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
    if (!selectedProduct) return;
    if (type !== "ADJUST" && (!qtyNum || qtyNum < 1)) {
      toast.error("Quantity must be at least 1");
      return;
    }
    if (invalidStockOut) {
      toast.error("Insufficient stock for Stock-Out");
      return;
    }
    if (type === "ADJUST" && note.trim().length < 3) {
      toast.error("Please provide an adjustment reason (min 3 characters)");
      return;
    }
    if (type === "OUT" || type === "ADJUST") {
      setConfirmOpen(true);
    } else {
      executeOperation();
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Stock Operations</h1>
        <p className="text-sm text-slate-500">
          Every receipt, dispatch, or stocktake count writes an immutable audit log entry
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <form onSubmit={handleFormSubmit} className="space-y-5">
          <div className={`grid gap-3 ${isAdmin ? "grid-cols-3" : "grid-cols-2"}`}>
            <button
              type="button"
              onClick={() => switchMode("IN")}
              className={`flex items-center justify-center gap-2 rounded-xl border py-3 text-sm font-semibold ${
                type === "IN"
                  ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                  : "border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              <ArrowDownToLine className="h-4 w-4" />
              Stock-In
            </button>
            <button
              type="button"
              onClick={() => switchMode("OUT")}
              className={`flex items-center justify-center gap-2 rounded-xl border py-3 text-sm font-semibold ${
                type === "OUT"
                  ? "border-amber-600 bg-amber-50 text-amber-700"
                  : "border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              <ArrowUpFromLine className="h-4 w-4" />
              Stock-Out
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => switchMode("ADJUST")}
                className={`flex items-center justify-center gap-2 rounded-xl border py-3 text-sm font-semibold ${
                  type === "ADJUST"
                    ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                <ClipboardCheck className="h-4 w-4" />
                Stocktake Adjust
              </button>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
              Select Product (SKU)
            </label>
            <select
              value={productId}
              disabled={loadingProducts}
              onChange={(e) => {
                const nextId = e.target.value;
                setProductId(nextId);
                if (type === "ADJUST") {
                  const found = products.find((p) => p._id === nextId);
                  if (found) setQuantity(String(found.quantity));
                }
              }}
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
                <p className="text-xs text-slate-500">
                  {type === "ADJUST" ? "Counted Target Stock" : "After Movement"}
                </p>
                <p
                  className={`mt-0.5 text-lg font-bold ${
                    projectedStock < 0 ? "text-rose-600" : "text-indigo-700"
                  }`}
                >
                  {projectedStock} {selectedProduct.unit}
                  {type === "ADJUST" && !Number.isNaN(qtyNum) && qtyNum !== currentStock && (
                    <span className="ml-2 text-xs font-medium text-slate-600">
                      ({qtyNum - currentStock > 0 ? `+${qtyNum - currentStock}` : qtyNum - currentStock})
                    </span>
                  )}
                </p>
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
              {type === "ADJUST" ? "Physical Counted Quantity" : "Quantity"}
            </label>
            <input
              type="number"
              min={type === "ADJUST" ? "0" : "1"}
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
            {type === "ADJUST" && qtyNum === currentStock && (
              <p className="mt-1 text-xs text-slate-500">
                Enter a physical count different from {currentStock} to adjust stock.
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
              {type === "ADJUST"
                ? "Adjustment Reason (Required) *"
                : "Note / Reference Document"}
            </label>
            <input
              type="text"
              required={type === "ADJUST"}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                type === "IN"
                  ? "e.g. PO-2026-105 from Saigon Tech"
                  : type === "OUT"
                  ? "e.g. SO-2026-882 customer dispatch"
                  : "e.g. Monthly cycle count — 2 damaged units"
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={
              submitting ||
              !selectedProduct ||
              invalidStockOut ||
              invalidAdjust
            }
            className={`w-full rounded-lg py-2.5 text-sm font-semibold text-white transition-colors disabled:opacity-50 ${
              type === "IN"
                ? "bg-emerald-600 hover:bg-emerald-700"
                : type === "OUT"
                ? "bg-amber-600 hover:bg-amber-700"
                : "bg-indigo-600 hover:bg-indigo-700"
            }`}
          >
            {submitting
              ? "Recording..."
              : type === "IN"
              ? "Record Stock-In"
              : type === "OUT"
              ? "Review & Confirm Stock-Out"
              : "Review & Confirm Stocktake Adjust"}
          </button>
        </form>
      </div>

      {lastResult?.movement && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <div className="flex items-start gap-3">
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
          <button
            type="button"
            onClick={() => setPrintMovement(lastResult.movement)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Slip
          </button>
        </div>
      )}

      <ConfirmModal
        open={confirmOpen}
        title={
          type === "ADJUST"
            ? "Confirm Stocktake Adjustment"
            : "Confirm Stock-Out Dispatch"
        }
        message={
          type === "ADJUST"
            ? `Reconcile ${selectedProduct?.sku || ""} stock from ${currentStock} to ${projectedStock} ${selectedProduct?.unit || ""}?`
            : `Dispatch ${qtyNum} ${selectedProduct?.unit || ""} of ${selectedProduct?.sku || ""}? Remaining stock will be ${projectedStock}.`
        }
        confirmLabel={type === "ADJUST" ? "Confirm Adjustment" : "Confirm Dispatch"}
        loading={submitting}
        onConfirm={executeOperation}
        onClose={() => setConfirmOpen(false)}
      />

      <PrintSlipModal
        movement={printMovement}
        onClose={() => setPrintMovement(null)}
      />
    </div>
  );
}
