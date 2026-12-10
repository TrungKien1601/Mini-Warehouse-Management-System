import { useState } from "react";
import { Download, Upload, X, CheckCircle2, AlertCircle } from "lucide-react";
import toast from "react-hot-toast";
import { productApi } from "../api/wmsApi";
import { extractErrorMessage } from "../utils/formatters";

export default function CsvImportModal({ open, onImported, onClose }) {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [downloadingTpl, setDownloadingTpl] = useState(false);
  const [result, setResult] = useState(null);

  if (!open) return null;

  const handleDownloadTemplate = async () => {
    setDownloadingTpl(true);
    try {
      const response = await productApi.downloadImportTemplate();
      const blob = new Blob([response.data], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "mini-wms-products-template.csv";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to download template"));
    } finally {
      setDownloadingTpl(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      toast.error("Please select a .csv file first");
      return;
    }

    setUploading(true);
    setResult(null);
    try {
      const res = await productApi.importCsv(file);
      setResult(res.data);
      if (res.data.importedCount > 0) {
        toast.success(`Imported ${res.data.importedCount} product(s)`);
        onImported();
      } else {
        toast.error("No rows imported — check row errors below");
      }
    } catch (err) {
      toast.error(extractErrorMessage(err, "Import failed"));
    } finally {
      setUploading(false);
    }
  };

  const handleClose = () => {
    setFile(null);
    setResult(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              Bulk Import Products via CSV
            </h3>
            <p className="text-xs text-slate-500">
              Auto-resolves categories/suppliers and records initial stock movements
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-4 flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-3">
          <div className="text-xs text-slate-600">
            Need the required column headers? Download the sample CSV template.
          </div>
          <button
            type="button"
            disabled={downloadingTpl}
            onClick={handleDownloadTemplate}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            <Download className="h-3.5 w-3.5" />
            {downloadingTpl ? "Downloading..." : "Template"}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 px-4 py-6 text-center hover:border-indigo-400 hover:bg-slate-50">
            <Upload className="mb-2 h-6 w-6 text-slate-400" />
            <span className="text-sm font-medium text-slate-700">
              {file ? file.name : "Choose a .csv file (max 1MB, up to 500 rows)"}
            </span>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="hidden"
            />
          </label>

          {result && (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
              <div className="flex flex-wrap gap-4">
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  Imported: {result.importedCount}
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-rose-700">
                  <AlertCircle className="h-4 w-4" />
                  Skipped / Failed: {result.failedCount}
                </span>
              </div>

              {result.errors?.length > 0 && (
                <div className="max-h-40 overflow-y-auto rounded-lg border border-rose-200 bg-white p-2 text-xs">
                  {result.errors.map((err, idx) => (
                    <div
                      key={`${err.rowNumber}-${idx}`}
                      className="border-b border-slate-100 py-1.5 last:border-b-0"
                    >
                      <strong className="text-rose-700">Row {err.rowNumber}</strong>{" "}
                      {err.sku ? `(${err.sku})` : ""}: {err.error}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={uploading || !file}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {uploading ? "Importing..." : "Upload & Import"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
