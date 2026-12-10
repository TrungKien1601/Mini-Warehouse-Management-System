import { useCallback, useEffect, useState } from "react";
import { Download, History, Printer, Search } from "lucide-react";
import toast from "react-hot-toast";
import { stockApi } from "../api/wmsApi";
import Pagination from "../components/Pagination";
import PrintSlipModal from "../components/PrintSlipModal";
import {
  extractErrorMessage,
  formatDateTime,
  getMovementBadgeClass,
} from "../utils/formatters";

export default function MovementHistoryPage() {
  const [movements, setMovements] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [printMovement, setPrintMovement] = useState(null);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const buildFilterParams = useCallback(() => {
    const params = { page, limit: 12 };
    if (search) params.search = search;
    if (type) params.type = type;
    if (fromDate) params.fromDate = fromDate;
    if (toDate) params.toDate = toDate;
    return params;
  }, [page, search, type, fromDate, toDate]);

  const loadMovements = useCallback(async () => {
    setLoading(true);
    try {
      const res = await stockApi.listMovements(buildFilterParams());
      setMovements(res.data || []);
      setMeta(res.meta || null);
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to load audit log"));
    } finally {
      setLoading(false);
    }
  }, [buildFilterParams]);

  useEffect(() => {
    loadMovements();
  }, [loadMovements]);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const params = buildFilterParams();
      delete params.page;
      delete params.limit;
      const response = await stockApi.exportCsv(params);
      const blob = new Blob([response.data], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `stock-movements-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success("CSV exported");
    } catch (err) {
      toast.error(extractErrorMessage(err, "Export failed"));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Stock Audit History</h1>
          <p className="text-sm text-slate-500">
            Immutable movement ledger tracking who changed inventory, when, and why
          </p>
        </div>
        <button
          type="button"
          disabled={exporting}
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <Download className="h-4 w-4" />
          {exporting ? "Exporting..." : "Export CSV"}
        </button>
      </div>

      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Ref code, SKU, or note..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <select
          value={type}
          onChange={(e) => {
            setType(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
        >
          <option value="">All Types</option>
          <option value="IN">Stock-In (IN)</option>
          <option value="OUT">Stock-Out (OUT)</option>
          <option value="ADJUST">Stocktake Adjust (ADJUST)</option>
        </select>

        <input
          type="date"
          value={fromDate}
          onChange={(e) => {
            setFromDate(e.target.value);
            setPage(1);
          }}
          aria-label="From Date"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
        />

        <input
          type="date"
          value={toDate}
          onChange={(e) => {
            setToDate(e.target.value);
            setPage(1);
          }}
          aria-label="To Date"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
        />
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-11 animate-pulse rounded-lg bg-slate-100" />
            ))}
          </div>
        ) : movements.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 text-center">
            <History className="mb-2 h-10 w-10 text-slate-300" />
            <p className="text-sm font-medium text-slate-700">No audit records found</p>
            <p className="text-xs text-slate-500">Try adjusting your filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Product / SKU</th>
                  <th className="px-4 py-3">Qty</th>
                  <th className="px-4 py-3">Before → After</th>
                  <th className="px-4 py-3">Performed By</th>
                  <th className="px-4 py-3">Note</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Slip</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {movements.map((m) => (
                  <tr key={m._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">
                      {m.referenceCode}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${getMovementBadgeClass(
                          m.type
                        )}`}
                      >
                        {m.type}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">
                        {m.productId?.name || "Deleted Product"}
                      </div>
                      <div className="font-mono text-xs text-slate-500">
                        {m.productId?.sku || "—"}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-semibold">{m.quantity}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {m.beforeQty} → <strong>{m.afterQty}</strong>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {m.performedBy?.name || "—"}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{m.note || "—"}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {formatDateTime(m.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        title="Print Warehouse Slip"
                        onClick={() => setPrintMovement(m)}
                        className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                      >
                        <Printer className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination meta={meta} onPageChange={setPage} />
      </div>

      <PrintSlipModal
        movement={printMovement}
        onClose={() => setPrintMovement(null)}
      />
    </div>
  );
}
