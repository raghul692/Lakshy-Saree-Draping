/**
 * Neutralize spreadsheet formula injection vectors (=, +, -, @, tab, CR)
 * and escape quotes cleanly per RFC 4180.
 */
export function sanitizeCsvCell(val) {
  let str = val == null ? '' : String(val);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvString(headers, rows) {
  const headerLine = headers.map((h) => sanitizeCsvCell(h.label)).join(',');
  const dataLines = rows.map((row) =>
    headers.map((h) => sanitizeCsvCell(typeof h.get === 'function' ? h.get(row) : row[h.key])).join(',')
  );
  return `\uFEFF${[headerLine, ...dataLines].join('\r\n')}`;
}

export function triggerFileDownload(filename, content, mimeType = 'text/csv;charset=utf-8;') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
