export default function MovementChart({ data = [] }) {
  const maxVal = Math.max(
    1,
    ...data.flatMap((d) => [d.inQty || 0, d.outQty || 0])
  );

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            7-Day Stock Activity
          </h2>
          <p className="text-xs text-slate-500">Daily Stock-In vs Stock-Out units</p>
        </div>
        <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" />
            Stock-In
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" />
            Stock-Out
          </span>
        </div>
      </div>

      <div className="grid grid-cols-7 items-end gap-2 pt-4 sm:gap-4" style={{ height: 190 }}>
        {data.map((day) => {
          const inHeight = Math.round(((day.inQty || 0) / maxVal) * 125);
          const outHeight = Math.round(((day.outQty || 0) / maxVal) * 125);
          const label = day.date ? day.date.slice(5) : "";

          return (
            <div key={day.date} className="flex flex-col items-center justify-end gap-2">
              <div className="flex items-end gap-1 sm:gap-1.5">
                <div className="group relative flex flex-col items-center">
                  <span className="mb-1 text-[10px] font-medium text-emerald-700">
                    {day.inQty > 0 ? day.inQty : ""}
                  </span>
                  <div
                    className="w-3 rounded-t bg-emerald-500 transition-all sm:w-5"
                    style={{ height: Math.max(day.inQty > 0 ? 6 : 2, inHeight) }}
                    title={`Stock-In: ${day.inQty}`}
                  />
                </div>
                <div className="group relative flex flex-col items-center">
                  <span className="mb-1 text-[10px] font-medium text-amber-700">
                    {day.outQty > 0 ? day.outQty : ""}
                  </span>
                  <div
                    className="w-3 rounded-t bg-amber-500 transition-all sm:w-5"
                    style={{ height: Math.max(day.outQty > 0 ? 6 : 2, outHeight) }}
                    title={`Stock-Out: ${day.outQty}`}
                  />
                </div>
              </div>
              <span className="text-[11px] text-slate-500">{label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
