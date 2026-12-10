/**
 * Escape a single CSV cell value and guard against spreadsheet formula injection.
 */
function escapeCsvCell(value) {
  if (value === null || value === undefined) {
    return "";
  }
  let str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Convert an array of row objects into a UTF-8 CSV string with BOM for Excel compatibility.
 */
function buildCsv(headers, rows) {
  const headerLine = headers.map((h) => escapeCsvCell(h.label)).join(",");
  const dataLines = rows.map((row) =>
    headers.map((h) => escapeCsvCell(row[h.key])).join(",")
  );
  return "\uFEFF" + [headerLine, ...dataLines].join("\n");
}

module.exports = { buildCsv, escapeCsvCell };
