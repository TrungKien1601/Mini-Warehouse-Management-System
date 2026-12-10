/**
 * Parse RFC-4180 CSV content (including quoted fields, escaped quotes, and UTF-8 BOM)
 * into an array of objects keyed by trimmed header names.
 */
function splitCsvLine(line) {
  const cells = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function parseCsvRecords(rawText) {
  const text = String(rawText || "").replace(/^\uFEFF/, "");
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0);

  if (lines.length < 2) {
    return { headers: [], rows: [] };
  }

  const headers = splitCsvLine(lines[0]).map((h) => h.trim());
  const rows = [];

  for (let idx = 1; idx < lines.length; idx += 1) {
    const values = splitCsvLine(lines[idx]);
    const record = {};
    headers.forEach((header, colIdx) => {
      if (header) {
        record[header] = values[colIdx] ?? "";
      }
    });
    rows.push({ rowNumber: idx + 1, data: record });
  }

  return { headers, rows };
}

module.exports = { parseCsvRecords, splitCsvLine };
