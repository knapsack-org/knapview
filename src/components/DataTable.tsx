import { useMemo, useState, type MouseEvent, type ReactNode } from 'react';
import type { TableData } from '@/export/csv';
import { Icon } from './Icon';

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
  /** Stays at the left while the table scrolls sideways (the first column only; not with a see-through `currentClass`). */
  sticky?: boolean;
}

export function tableData<T>(columns: Column<T>[], rows: T[]): TableData {
  return { columns: columns.map((c) => c.header), rows: rows.map((r) => columns.map((c) => c.value(r))) };
}

interface Sort {
  key: string;
  dir: 1 | -1;
}

/** Labels of the page bar under a paged table. */
export interface PageLabels {
  nav: string;
  /** "Showing 1 to 10 of 23" */
  range: (from: number, to: number, total: number) => string;
  prev: string;
  next: string;
  page: (n: number) => string;
}

/** The rows of page `page` (0-based, clamped to the last page) and the page count; at least one page. */
export function pageOf<T>(rows: T[], page: number, size: number): { rows: T[]; page: number; count: number } {
  const count = Math.max(1, Math.ceil(rows.length / size));
  const p = Math.min(Math.max(0, page), count - 1);
  return { rows: rows.slice(p * size, p * size + size), page: p, count };
}

/** Page numbers to show (0-based): all up to 7, else the first, the last and those around `page`; null = a gap. */
export function pageNumbers(count: number, page: number): (number | null)[] {
  const all = Array.from({ length: count }, (_, i) => i);
  if (count <= 7) return all;
  const kept = all.filter((i) => i === 0 || i === count - 1 || Math.abs(i - page) <= 1);
  return kept.flatMap((n, i) => (i > 0 && n - kept[i - 1] > 1 ? [null, n] : [n]));
}

/** A click that lands on a control inside the row belongs to that control, not to the row. */
const onControl = (e: MouseEvent) =>
  !!(e.target as Element).closest('button, a, input, select, label, [role="menu"]');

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
  currentClass = 'bg-accent font-semibold',
  onRowClick,
  pageSize,
  pageLabels,
  roomy = false,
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
  /** Classes of the current row (default: the selected-row surface). */
  currentClass?: string;
  /** Rows it returns a handler for are clickable (pointer cursor); a click on a control inside the row stays the control's. */
  onRowClick?: (row: T) => (() => void) | undefined;
  /** Pages of this many rows with a page bar below (needs `pageLabels`); `maxHeight` is then the box's fixed height. */
  pageSize?: number;
  pageLabels?: PageLabels;
  /** More space around the cells; text headers wrap (a chip keeps its arrow beside it), so the columns take no more width than their values need. */
  roomy?: boolean;
}) {
  const [sort, setSort] = useState<Sort | null>(initialSort ?? null);
  const [page, setPage] = useState(0);
  // New rows (a filter, a reload) start again on the first page.
  const [seen, setSeen] = useState(rows);
  if (seen !== rows) {
    setSeen(rows);
    setPage(0);
  }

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

  const toggle = (key: string) => {
    setPage(0);
    setSort((s) => (s && s.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: 1 }));
  };
  const paging = pageSize && pageLabels ? pageSize : undefined;
  const paged = paging ? pageOf(sorted, page, paging) : { rows: sorted, page: 0, count: 1 };

  const sticky = columns.some((c) => c.sticky);
  // The edge is a shadow: a collapsed border would scroll away from a sticky cell. One pixel out on the left: at a
  // fractional screen scale (150 %) the box's border rounds, and the cells behind showed through the gap.
  const stick = 'sticky -left-px shadow-[1px_0_0_var(--color-border)]';

  const table = (
    <div
      className="border-border overflow-auto rounded-md border"
      style={maxHeight ? (paging ? { height: maxHeight } : { maxHeight }) : undefined}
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
                  className={`border-border text-foreground border-b font-semibold ${roomy ? `px-2.5 py-2 align-bottom ${c.headerNode ? 'whitespace-nowrap' : ''}` : 'px-2 py-1.5 whitespace-nowrap'} ${c.sticky ? `bg-muted z-20 ${stick}` : ''} ${c.align === 'right' ? 'text-right' : 'text-left'}`}
                >
                  {sortable ? (
                    <button
                      type="button"
                      className={`hover:underline ${c.align === 'right' ? 'text-right' : 'text-left'}`}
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
          {paged.rows.map((row) => {
            const isCurrent = current?.(row) ?? false;
            const click = onRowClick?.(row);
            return (
              <tr
                key={rowKey(row)}
                aria-current={isCurrent ? 'true' : undefined}
                className={[
                  // A sticky cell inherits the row's colour, so the row needs one of its own to hide what scrolls under it.
                  isCurrent ? currentClass : `${sticky ? 'bg-card' : ''} odd:bg-background hover:bg-accent`,
                  onRowClick && 'group',
                  click && 'cursor-pointer',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={click ? (e) => !onControl(e) && click() : undefined}
              >
                {columns.map((c) => (
                  <td
                    key={c.key}
                    className={`border-border text-muted-foreground border-b whitespace-nowrap tabular-nums ${roomy ? 'px-2.5 py-2' : 'px-2 py-1'} ${c.sticky ? `z-[1] bg-inherit ${stick}` : ''} ${c.align === 'right' ? 'text-right' : 'text-left'}`}
                  >
                    {c.cell ? c.cell(row) : (c.value(row) ?? '')}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
  if (!paging || !pageLabels) return table;

  const from = sorted.length ? paged.page * paging + 1 : 0;
  const to = Math.min(sorted.length, (paged.page + 1) * paging);
  const pgButton =
    'text-foreground hover:bg-accent inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-sm tabular-nums disabled:pointer-events-none disabled:opacity-50';
  return (
    <div className="space-y-2">
      {table}
      <nav aria-label={pageLabels.nav} className="flex flex-wrap items-center gap-1 text-sm">
        <span className="text-muted-foreground mr-auto">{pageLabels.range(from, to, sorted.length)}</span>
        <button
          type="button"
          className={pgButton}
          aria-label={pageLabels.prev}
          disabled={paged.page === 0}
          onClick={() => setPage(paged.page - 1)}
        >
          <Icon name="prev" size={16} />
        </button>
        {pageNumbers(paged.count, paged.page).map((i, at) =>
          i === null ? (
            <span key={`gap-${at}`} aria-hidden="true" className="text-muted-foreground px-1">
              …
            </span>
          ) : (
            <button
              key={i}
              type="button"
              className={[pgButton, i === paged.page && 'border-input bg-background border font-semibold']
                .filter(Boolean)
                .join(' ')}
              aria-label={pageLabels.page(i + 1)}
              aria-current={i === paged.page ? 'page' : undefined}
              onClick={() => setPage(i)}
            >
              {i + 1}
            </button>
          ),
        )}
        <button
          type="button"
          className={pgButton}
          aria-label={pageLabels.next}
          disabled={paged.page === paged.count - 1}
          onClick={() => setPage(paged.page + 1)}
        >
          <Icon name="next" size={16} />
        </button>
      </nav>
    </div>
  );
}
