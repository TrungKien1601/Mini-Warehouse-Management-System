import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Package,
  Boxes,
  DollarSign,
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
} from "lucide-react";
import toast from "react-hot-toast";
import { dashboardApi } from "../api/wmsApi";
import MovementChart from "../components/MovementChart";
import {
  extractErrorMessage,
  formatCurrency,
  formatDateTime,
} from "../utils/formatters";

export default function DashboardPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await dashboardApi.getSummary();
        if (active) setSummary(res.data);
      } catch (err) {
        toast.error(extractErrorMessage(err, "Failed to load dashboard"));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white"
            />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    );
  }

  const kpis = summary?.kpis || {};
  const cards = [
    {
      label: "Total Active SKUs",
      value: kpis.totalSkus ?? 0,
      sub: `${kpis.totalCategories ?? 0} categories • ${kpis.totalSuppliers ?? 0} suppliers`,
      icon: Package,
      color: "bg-indigo-50 text-indigo-600",
    },
    {
      label: "Total Stock Units",
      value: (kpis.totalUnits ?? 0).toLocaleString(),
      sub: `${kpis.outOfStockCount ?? 0} SKU(s) out of stock`,
      icon: Boxes,
      color: "bg-sky-50 text-sky-600",
    },
    {
      label: "Inventory Cost Value",
      value: formatCurrency(kpis.totalCostValue ?? 0),
      sub: `Retail: ${formatCurrency(kpis.totalRetailValue ?? 0)}`,
      icon: DollarSign,
      color: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Low Stock Alerts",
      value: kpis.lowStockCount ?? 0,
      sub: "Items at or below min threshold",
      icon: AlertTriangle,
      color:
        (kpis.lowStockCount ?? 0) > 0
          ? "bg-rose-50 text-rose-600"
          : "bg-slate-100 text-slate-600",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Warehouse Dashboard</h1>
          <p className="text-sm text-slate-500">
            Real-time inventory valuation, alerts, and 7-day movement overview
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/stock"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Record Stock In / Out
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {card.label}
                  </p>
                  <p className="mt-2 text-2xl font-bold text-slate-900">
                    {card.value}
                  </p>
                </div>
                <div className={`rounded-lg p-2.5 ${card.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-2 text-xs text-slate-500">{card.sub}</p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <MovementChart data={summary?.dailyMovements || []} />
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              Low Stock Watchlist
            </h2>
            <Link
              to="/products?lowStock=true"
              className="text-xs font-medium text-indigo-600 hover:underline"
            >
              View all
            </Link>
          </div>
          {summary?.lowStockProducts?.length ? (
            <ul className="divide-y divide-slate-100">
              {summary.lowStockProducts.map((item) => (
                <li key={item._id} className="flex items-center justify-between py-2.5">
                  <div className="min-w-0 pr-2">
                    <Link
                      to={`/products/${item._id}`}
                      className="block truncate text-sm font-medium text-slate-900 hover:text-indigo-600"
                    >
                      {item.name}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {item.sku} • Min: {item.minStock}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      item.quantity === 0
                        ? "bg-rose-100 text-rose-700"
                        : "bg-amber-100 text-amber-700"
                    }`}
                  >
                    {item.quantity} {item.unit}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-8 text-center text-sm text-slate-500">
              All products are above minimum stock levels.
            </p>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            Recent Stock Movements
          </h2>
          <Link
            to="/movements"
            className="text-xs font-medium text-indigo-600 hover:underline"
          >
            Full Audit Log
          </Link>
        </div>

        {summary?.recentMovements?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2.5 pr-4">Ref Code</th>
                  <th className="py-2.5 pr-4">Type</th>
                  <th className="py-2.5 pr-4">Product</th>
                  <th className="py-2.5 pr-4">Qty</th>
                  <th className="py-2.5 pr-4">Stock Change</th>
                  <th className="py-2.5 pr-4">By</th>
                  <th className="py-2.5">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {summary.recentMovements.map((m) => (
                  <tr key={m._id} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-4 font-mono text-xs text-slate-700">
                      {m.referenceCode}
                    </td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
                          m.type === "IN"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {m.type === "IN" ? (
                          <ArrowDownLeft className="h-3 w-3" />
                        ) : (
                          <ArrowUpRight className="h-3 w-3" />
                        )}
                        {m.type}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 font-medium text-slate-900">
                      {m.productId?.name || "Deleted Product"}
                    </td>
                    <td className="py-2.5 pr-4 font-semibold">{m.quantity}</td>
                    <td className="py-2.5 pr-4 text-xs text-slate-600">
                      {m.beforeQty} → <strong>{m.afterQty}</strong>
                    </td>
                    <td className="py-2.5 pr-4 text-slate-600">
                      {m.performedBy?.name || "—"}
                    </td>
                    <td className="py-2.5 text-xs text-slate-500">
                      {formatDateTime(m.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="py-8 text-center text-sm text-slate-500">
            No stock movements recorded yet.
          </p>
        )}
      </div>
    </div>
  );
}
