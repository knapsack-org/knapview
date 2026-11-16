export interface TableData {
  columns: string[];
  rows: (string | number | boolean | null | undefined)[][];
}

const cell = (v: string | number | boolean | null | undefined): string => {
  if (v === null || v === undefined) return '';
  const s = String(v);
  return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** RFC 4180 CSV with raw (unformatted) values, so it can be re-used in a spreadsheet or a script. */
export function toCsv(table: TableData): string {
  return [table.columns, ...table.rows].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
}

export function download(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadCsv(table: TableData, fileName: string): void {
  // The BOM makes spreadsheet applications read the file as UTF-8.
  download(new Blob(['﻿', toCsv(table)], { type: 'text/csv;charset=utf-8' }), fileName);
}

/** X-5: `<project>-<run date>-<widget id>` without characters that are illegal in file names. */
export function exportBaseName(project: string, created: string, widgetId: string): string {
  return `${project}-${created}-${widgetId}`.replace(/[^A-Za-z0-9._-]+/g, '-');
}
