import { useEffect, useState } from "react";
import { X, ArrowDownToLine, ArrowUpFromLine } from "lucide-react";
import toast from "react-hot-toast";
import { stockApi } from "../api/wmsApi";
import { extractErrorMessage } from "../utils/formatters";

export default function StockActionModal({
  open,
  product,
  initialType = "IN",
  onCompleted,
  onClose,
}) {
  const [type, setType] = useState(initialType);
  const [quantity, setQuantity] = useState("1");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setType(initialType);
      setQuantity("1");
      setNote("");
    }
  }, [open, initialType, product]);

  if (!open || !product) return null;

  const qtyNum = Number(quantity) || 0;
  const projectedQty =
    type === "IN" ? product.quantity + qtyNum : product.quantity - qtyNum;
  const isInvalidOut = type === "OUT" && qtyNum > product.quantity;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (qtyNum < 1) {
      toast.error("Quantity must be at least 1");
      return;
    }
    if (isInvalidOut) {
      toast.error("Cannot export more than available stock");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        productId: product._id,
        quantity: qtyNum,
        note: note.trim(),
      };
      if (type === "IN") {
        await stockApi.stockIn(payload);
        toast.success(`Added +${qtyNum} ${product.unit} to ${product.sku}`);
      } else {
        await stockApi.stockOut(payload);
        toast.success(`Exported -${qtyNum} ${product.unit} from ${product.sku}`);
      }
      onCompleted();
      onClose();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Quick Stock Movement
            </h3>
            <p className="text-xs text-slate-500">
              {product.sku} — {product.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setType("IN")}
              className={`flex items-center justify-center gap-2 rounded-lg border py-2 text-sm font-medium ${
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
              onClick={() => setType("OUT")}
              className={`flex items-center justify-center gap-2 rounded-lg border py-2 text-sm font-medium ${
                type === "OUT"
                  ? "border-amber-600 bg-amber-50 text-amber-700"
                  : "border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              <ArrowUpFromLine className="h-4 w-4" />
              Stock-Out
            </button>
          </div>

          <div className="rounded-lg bg-slate-50 p-3 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Current Stock:</span>
              <strong className="text-slate-900">
                {product.quantity} {product.unit}
              </strong>
            </div>
            <div className="mt-1 flex justify-between text-slate-600">
              <span>Projected Stock:</span>
              <strong
                className={
                  projectedQty < 0 ? "text-rose-600" : "text-indigo-700"
                }
              >
                {projectedQty} {product.unit}
              </strong>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
              Quantity ({product.unit})
            </label>
            <input
              type="number"
              min="1"
              step="1"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
            {isInvalidOut && (
              <p className="mt-1 text-xs text-rose-600">
                Insufficient stock: max {product.quantity} {product.unit}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
              Reference Note / Reason
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                type === "IN" ? "e.g. PO-2026-08 restock" : "e.g. Order #1042"
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || isInvalidOut}
              className={`rounded-lg px-4 py-2 text-sm font-medium text-white disabled:opacity-50 ${
                type === "IN"
                  ? "bg-emerald-600 hover:bg-emerald-700"
                  : "bg-amber-600 hover:bg-amber-700"
              }`}
            >
              {submitting
                ? "Processing..."
                : type === "IN"
                ? "Confirm Stock-In"
                : "Confirm Stock-Out"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
