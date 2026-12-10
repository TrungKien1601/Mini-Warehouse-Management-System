import { Printer, X, Warehouse } from "lucide-react";
import { formatDateTime } from "../utils/formatters";

const TYPE_TITLE = {
  IN: "GOODS RECEIPT NOTE (STOCK-IN)",
  OUT: "GOODS DISPATCH NOTE (STOCK-OUT)",
  ADJUST: "STOCKTAKE ADJUSTMENT SLIP",
};

export default function PrintSlipModal({ movement, onClose }) {
  if (!movement) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div
        id="print-slip-root"
        className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl"
      >
        <div className="no-print mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
          <span className="text-sm font-semibold text-slate-700">
            Printable Warehouse Document
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="space-y-5 text-sm text-slate-800">
          <div className="flex items-start justify-between border-b border-slate-300 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white">
                <Warehouse className="h-5 w-5" />
              </div>
              <div>
                <p className="font-bold text-slate-900">Mini Warehouse System</p>
                <p className="text-xs text-slate-500">Inventory Audit Voucher</p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-mono text-xs font-bold text-slate-900">
                {movement.referenceCode}
              </p>
              <p className="text-xs text-slate-500">
                {formatDateTime(movement.createdAt)}
              </p>
            </div>
          </div>

          <div className="text-center">
            <h2 className="text-base font-bold tracking-wide text-slate-900">
              {TYPE_TITLE[movement.type] || "STOCK MOVEMENT SLIP"}
            </h2>
          </div>

          <div className="rounded-lg border border-slate-200 p-4">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-2 text-slate-500">Product Name</td>
                  <td className="py-2 text-right font-semibold text-slate-900">
                    {movement.productId?.name || "Deleted Product"}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 text-slate-500">SKU Code</td>
                  <td className="py-2 text-right font-mono text-xs">
                    {movement.productId?.sku || "—"}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 text-slate-500">Movement Type</td>
                  <td className="py-2 text-right font-semibold">{movement.type}</td>
                </tr>
                <tr>
                  <td className="py-2 text-slate-500">Delta Quantity</td>
                  <td className="py-2 text-right font-bold">
                    {movement.quantity} {movement.productId?.unit || ""}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 text-slate-500">Balance (Before → After)</td>
                  <td className="py-2 text-right">
                    {movement.beforeQty} → <strong>{movement.afterQty}</strong>{" "}
                    {movement.productId?.unit || ""}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 text-slate-500">Operator</td>
                  <td className="py-2 text-right">
                    {movement.performedBy?.name || "—"} ({movement.performedBy?.role || "—"})
                  </td>
                </tr>
                <tr>
                  <td className="py-2 text-slate-500">Reason / Note</td>
                  <td className="py-2 text-right">{movement.note || "—"}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-2 gap-6 pt-6 text-center text-xs text-slate-500">
            <div>
              <p className="mb-10 font-semibold text-slate-700">Warehouse Operator</p>
              <div className="border-t border-slate-300 pt-1">Signature & Date</div>
            </div>
            <div>
              <p className="mb-10 font-semibold text-slate-700">Supervisor / Receiver</p>
              <div className="border-t border-slate-300 pt-1">Signature & Date</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
