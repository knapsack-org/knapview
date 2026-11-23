'use client';

import { scaleLinear, scaleLog } from 'd3-scale';
import { EMPTY_CELL, INK, SEQUENTIAL, SURFACE } from '@/domain/colors';
import type { PlotSpec } from '@/export/tex';
import { ChartFrame, NoData, SvgChip, TEXT, slantSpace } from './frame';

export interface HeatmapProps {
  /** Few rows (e.g. algorithms). */
  rows: { key: string; label: string; chip?: string }[];
  /** Many columns (e.g. instances). */
  columns: { key: string; label: string }[];
  value: (row: string, column: string) => number | null;
  log?: boolean;
  format: (v: number) => string;
  columnAxisLabel: string;
  legendLabel: string;
  tipLines: (row: string, column: string, v: number | null) => string[];
  onColumnClick?: (column: string) => void;
  ariaLabel: string;
  noData: string;
}

const ROW_HEIGHT = 24;

/** Matrix of magnitudes on a one-hue light → dark ramp; missing values use a neutral fill. */
export function Heatmap({
  rows,
  columns,
  value,
  log = false,
  format,
  columnAxisLabel,
  legendLabel,
  tipLines,
  onColumnClick,
  ariaLabel,
  noData,
}: HeatmapProps) {
  const longest = Math.max(0, ...rows.map((r) => r.label.length));
  const values: number[] = [];
  for (const r of rows) {
    for (const c of columns) {
      const v = value(r.key, c.key);
      if (v !== null && Number.isFinite(v) && (!log || v > 0)) values.push(v);
    }
  }
  // Slanted column labels push the axis title and the colour legend down.
  const shift = Math.max(0, slantSpace(columns.map((c) => c.label)) - 20);
  const height = rows.length * ROW_HEIGHT + 86 + shift;
  const plot: PlotSpec = {
    kind: 'heatmap',
    rows: rows.map((r) => r.label),
    columns: columns.map((c) => c.label),
    values: rows.map((r) => columns.map((c) => value(r.key, c.key))),
    log,
    format,
    columnLabel: columnAxisLabel,
    legendLabel,
  };

  return (
    <ChartFrame
      height={height}
      margin={{
        left: 16 + longest * TEXT.fontSize * 0.6 + (rows.some((r) => r.chip) ? 16 : 0),
        bottom: 76 + shift,
        top: 6,
      }}
      ariaLabel={ariaLabel}
      plot={plot}
    >
      {({ w, h, tip }) => {
        if (values.length === 0 || columns.length === 0) return <NoData w={w} h={h} text={noData} />;
        const lo = Math.min(...values);
        const hi = Math.max(...values);
        const color =
          log && lo > 0 && hi > lo
            ? scaleLog<string>().domain([lo, hi]).range(SEQUENTIAL).clamp(true)
            : scaleLinear<string>()
                .domain([lo, hi > lo ? hi : lo + 1])
                .range(SEQUENTIAL)
                .clamp(true);
        const cw = w / columns.length;
        const step = Math.max(1, Math.ceil(columns.length / Math.max(1, Math.floor(w / 44))));
        const legendW = Math.min(220, w);
        return (
          <g>
            {rows.map((r, ri) => (
              <g key={r.key} transform={`translate(0,${ri * ROW_HEIGHT})`}>
                {r.chip ? (
                  <SvgChip x={-8} y={ROW_HEIGHT / 2} text={r.label} color={r.chip} anchor="end" />
                ) : (
                  <text x={-8} y={ROW_HEIGHT / 2 + 4} textAnchor="end" {...TEXT} fill={INK}>
                    {r.label}
                  </text>
                )}
                {columns.map((c, ci) => {
                  const v = value(r.key, c.key);
                  const usable = v !== null && Number.isFinite(v) && (!log || v > 0);
                  const lines = tipLines(r.key, c.key, v);
                  return (
                    <rect
                      key={c.key}
                      x={ci * cw}
                      y={0}
                      width={cw}
                      height={ROW_HEIGHT}
                      fill={usable ? color(v) : EMPTY_CELL}
                      stroke={SURFACE}
                      strokeWidth={cw > 6 ? 1 : 0.5}
                      onMouseEnter={(e) => tip.show(e, lines)}
                      onMouseMove={(e) => tip.show(e, lines)}
                      onMouseLeave={tip.hide}
                      onClick={onColumnClick ? () => onColumnClick(c.key) : undefined}
                      style={onColumnClick ? { cursor: 'pointer' } : undefined}
                      data-clickable={onColumnClick ? '' : undefined}
                    />
                  );
                })}
              </g>
            ))}
            <g transform={`translate(0,${rows.length * ROW_HEIGHT})`}>
              {columns.map((c, ci) =>
                ci % step === 0 ? (
                  <text
                    key={c.key}
                    transform={`translate(${ci * cw + cw / 2 + 4},8) rotate(-35)`}
                    x={4}
                    y={4}
                    textAnchor="end"
                    {...TEXT}
                  >
                    {c.label}
                  </text>
                ) : null,
              )}
              <text x={w / 2} y={32 + shift} textAnchor="middle" {...TEXT} fill={INK}>
                {columnAxisLabel}
              </text>
              <g transform={`translate(0,${44 + shift})`}>
                {Array.from({ length: 24 }, (_, i) => {
                  const t = i / 23;
                  const v = log && lo > 0 && hi > lo ? lo * (hi / lo) ** t : lo + (hi - lo) * t;
                  return (
                    <rect
                      key={i}
                      x={(i * legendW) / 24}
                      y={0}
                      width={legendW / 24 + 0.5}
                      height={8}
                      fill={color(v)}
                    />
                  );
                })}
                <text x={0} y={22} {...TEXT}>
                  {format(lo)}
                </text>
                <text x={legendW} y={22} textAnchor="end" {...TEXT}>
                  {format(hi)}
                </text>
                <text x={legendW + 10} y={8} {...TEXT} fill={INK}>
                  {legendLabel}
                </text>
              </g>
            </g>
          </g>
        );
      }}
    </ChartFrame>
  );
}
