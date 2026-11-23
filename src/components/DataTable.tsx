'use client';

import { useMemo, useState, type ReactNode } from 'react';
import type { TableData } from '@/export/csv';

export interface Column<T> {
  key: string;
  header: string;
  /** Header as shown, when it is more than text (an algorithm chip); `header` stays the CSV and sort label. */
  headerNode?: ReactNode;
  align?: 'left' | 'right';
  /** Raw value: used for sorting and for the CSV export. */
  value: (row: T) => string | number | boolean | null;
  /** Formatted cell; defaults to the raw value. */
  cell?: (row: T) => ReactNode;
  sortable?: boolean;
}

export function tableData<T>(columns: Column<T>[], rows: T[]): TableData {
  return { columns: columns.map((c) => c.header), rows: rows.map((r) => columns.map((c) => c.value(r))) };
}

interface Sort {
  key: string;
  dir: 1 | -1;
}

const compare = (a: string | number | boolean | null, b: string | number | boolean | null): number => {
  if (a === null && b === null) return 0;
  if (a === null) return 1; // missing values last
  if (b === null) return -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a).localeCompare(String(b), undefined, { numeric: true });
};

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  initialSort,
  maxHeight,
  sortLabel,
  empty,
  current,
}: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  initialSort?: Sort;
  maxHeight?: number;
  /** Accessible name of the sort action, e.g. "Sort by". */
  sortLabel: string;
  empty: string;
  /** The row to highlight as the current one (selected-row surface, `aria-current`). */
  current?: (row: T) => boolean;
}) {
  const [sort, setSort] = useState<Sort | null>(initialSort ?? null);

  const sorted = useMemo(() => {
    if (!sort) return rows;
    const col = columns.find((c) => c.key === sort.key);
    if (!col) return rows;
    return [...rows].sort((a, b) => {
      const va = col.value(a);
      const vb = col.value(b);
      if (va === null || vb === null) return compare(va, vb);
      return sort.dir * compare(va, vb);
    });
  }, [rows, columns, sort]);

  const toggle = (key: string) =>
    setSort((s) => (s && s.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: 1 }));

  return (
    <div
      className="border-border overflow-auto rounded-md border"
      style={maxHeight ? { maxHeight } : undefined}
    >
      <table className="w-full border-collapse text-sm">
        <thead className="bg-muted sticky top-0 z-10">
          <tr>
            {columns.map((c) => {
              const active = sort?.key === c.key;
              const sortable = c.sortable !== false;
              return (
                <th
                  key={c.key}
                  scope="col"
                  aria-sort={active ? (sort.dir === 1 ? 'ascending' : 'descending') : undefined}
                  className={`border-border text-foreground border-b px-2 py-1.5 font-semibold whitespace-nowrap ${c.align === 'right' ? 'text-right' : 'text-left'}`}
                >
                  {sortable ? (
                    <button
                      type="button"
                      className="hover:underline"
                      title={`${sortLabel} ${c.header}`}
                      onClick={() => toggle(c.key)}
                    >
                      {c.headerNode ?? c.header}
                      <span aria-hidden="true" className="text-muted-foreground ml-1">
                        {active ? (sort.dir === 1 ? '▲' : '▼') : '↕'}
                      </span>
                    </button>
                  ) : (
                    (c.headerNode ?? c.header)
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.length === 0 && (
            <tr>
              <td colSpan={columns.length} className="text-muted-foreground px-2 py-4 text-center">
                {empty}
              </td>
            </tr>
          )}
          {sorted.map((row) => (
            <tr
              key={rowKey(row)}
              aria-current={current?.(row) ? 'true' : undefined}
              className={current?.(row) ? 'bg-accent font-semibold' : 'odd:bg-background hover:bg-accent'}
            >
              {columns.map((c) => (
                <td
                  key={c.key}
                  className={`border-border text-muted-foreground border-b px-2 py-1 whitespace-nowrap tabular-nums ${c.align === 'right' ? 'text-right' : 'text-left'}`}
                >
                  {c.cell ? c.cell(row) : (c.value(row) ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
