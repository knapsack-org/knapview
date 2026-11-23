'use client';

import { scaleBand } from 'd3-scale';
import { AXIS, INK } from '@/domain/colors';
import type { PlotSpec } from '@/export/tex';
import {
  AxisBottom,
  AxisLeft,
  BandAxisBottom,
  BandAxisLeft,
  ChartFrame,
  NoData,
  TEXT,
  axisTicks,
  barPath,
  extent,
  yAxisFit,
  numScale,
  slantBandSpace,
  verticalLabelSpace,
} from './frame';

export interface BarCategory {
  key: string;
  label: string;
  /** Colour of the bar when there is a single series (one bar per category). */
  color?: string;
  /** Draw the label as a chip with this text colour (an algorithm). */
  chip?: string;
  /** Turn the label vertical on a bottom axis (algorithm names). */
  vertical?: boolean;
}

export interface BarSeries {
  key: string;
  label: string;
  color: string;
  chip?: string;
}

export interface BarChartProps {
  categories: BarCategory[];
  series: BarSeries[];
  value: (category: string, series: string) => number | null;
  mode?: 'grouped' | 'stacked';
  horizontal?: boolean;
  log?: boolean;
  /** Bars start at this value instead of the axis origin (e.g. 1 for ratios). */
  baseline?: number;
  axisLabel: string;
  format: (v: number) => string;
  height?: number;
  showValues?: boolean;
  ariaLabel: string;
  noData: string;
}

const MAX_THICKNESS = 24;
const GAP = 2;

export function BarChart({
  categories,
  series,
  value,
  mode = 'grouped',
  horizontal = false,
  log = false,
  baseline,
  axisLabel,
  format,
  height,
  showValues = false,
  ariaLabel,
  noData,
}: BarChartProps) {
  const stacked = mode === 'stacked';
  const perBand = stacked ? 1 : series.length;
  const rowHeight = Math.max(30, perBand * 18 + 12);
  // Vertical category labels: the chart grows by their room so the plotting area keeps its height.
  const vertical = !horizontal && categories.some((c) => c.vertical);
  const bottom = vertical
    ? verticalLabelSpace(categories) + 8
    : horizontal
      ? 44
      : Math.max(44, slantBandSpace(categories) + 14);
  const chartHeight = horizontal ? categories.length * rowHeight + 54 : (height ?? 280) + bottom - 44;
  const longest = Math.max(0, ...categories.map((c) => c.label.length));
  const margin = horizontal
    ? {
        left: Math.min(240, 16 + longest * TEXT.fontSize * 0.6 + (categories.some((c) => c.chip) ? 16 : 0)),
        bottom: 44,
        right: showValues ? 72 : 18,
      }
    : { left: 64, bottom };
  const legend =
    series.length > 1
      ? series.map((s) =>
          s.chip
            ? { label: '', color: s.color, chip: { text: s.label, color: s.chip } }
            : { label: s.label, color: s.color },
        )
      : undefined;

  const cells = categories.flatMap((c) => series.map((s) => ({ c, s, v: value(c.key, s.key) })));
  const usable = cells.filter((x) => x.v !== null && Number.isFinite(x.v) && (!log || (x.v as number) > 0));
  const totals = categories.map((c) => series.reduce((sum, s) => sum + (value(c.key, s.key) ?? 0), 0));
  const plot: PlotSpec = {
    kind: 'bar',
    horizontal,
    stacked,
    baseline,
    showValues,
    categories: categories.map((c) => ({ label: c.label, color: c.color })),
    series: series.map((s) => ({
      label: s.label,
      color: s.color,
      values: categories.map((c) => value(c.key, s.key)),
    })),
    value: { label: axisLabel, log, format },
  };

  const values = usable.map((x) => x.v as number);
  let [lo, hi] = stacked ? [0, Math.max(...totals)] : extent(values, log);
  if (baseline !== undefined) {
    lo = Math.min(lo, baseline);
    hi = Math.max(hi, baseline);
    if (log) {
      lo /= 1.5;
      hi *= 1.5;
    }
  } else if (log) {
    lo /= 2;
  } else {
    lo = Math.min(0, lo);
  }
  const fit = yAxisFit(horizontal ? [] : axisTicks(numScale([lo, hi], [0, 1], log), log).map(format));

  return (
    <ChartFrame
      height={chartHeight}
      margin={horizontal ? margin : { left: fit.left, bottom }}
      legend={legend}
      ariaLabel={ariaLabel}
      plot={plot}
    >
      {({ w, h, tip }) => {
        if (usable.length === 0) return <NoData w={w} h={h} text={noData} />;
        const num = numScale([lo, hi], horizontal ? [0, w] : [h, 0], log);
        const origin = baseline ?? num.domain()[0];
        const band = scaleBand<string>()
          .domain(categories.map((c) => c.key))
          .range(horizontal ? [0, h] : [0, w])
          .paddingInner(0.25)
          .paddingOuter(0.15);
        const slot = band.bandwidth() / perBand;
        const thickness = Math.min(MAX_THICKNESS, Math.max(2, slot - GAP));
        const ticks = axisTicks(num, log, horizontal ? Math.max(2, Math.floor(w / 90)) : 5);
        const labelOf = (key: string) => categories.find((c) => c.key === key)?.label ?? key;
        const chipOf = (key: string) => categories.find((c) => c.key === key)?.chip;

        const bars = categories.flatMap((c) => {
          const start = band(c.key) ?? 0;
          let acc = 0;
          return series.map((s, i) => {
            const v = value(c.key, s.key);
            if (v === null || !Number.isFinite(v) || (log && v <= 0)) return null;
            const color = series.length === 1 ? (c.color ?? s.color) : s.color;
            const from = stacked ? acc : origin;
            const to = stacked ? acc + v : v;
            if (stacked) acc += v;
            const p0 = num(Math.min(from, to));
            const p1 = num(Math.max(from, to));
            const cross =
              start + (stacked ? (band.bandwidth() - thickness) / 2 : i * slot + (slot - thickness) / 2);
            const rising = to >= from;
            let d: string;
            let labelX: number;
            let labelY: number;
            if (horizontal) {
              const len = Math.max(1, p1 - p0 - (stacked ? GAP : 0));
              d = barPath(p0, cross, len, thickness, stacked ? 'none' : rising ? 'right' : 'left');
              labelX = p1 + 6;
              labelY = cross + thickness / 2 + 4;
            } else {
              const len = Math.max(1, p0 - p1 - (stacked ? GAP : 0));
              d = barPath(
                cross,
                p1 + (stacked ? GAP : 0),
                thickness,
                len,
                stacked ? 'none' : rising ? 'top' : 'bottom',
              );
              labelX = cross + thickness / 2;
              labelY = p1 - 5;
            }
            const lines = [
              c.label,
              series.length > 1 ? `${s.label}: ${format(v)}` : `${axisLabel}: ${format(v)}`,
            ];
            return (
              <g key={`${c.key}|${s.key}`}>
                <path
                  d={d}
                  fill={color}
                  onMouseEnter={(e) => tip.show(e, lines)}
                  onMouseMove={(e) => tip.show(e, lines)}
                  onMouseLeave={tip.hide}
                />
                {showValues && !stacked && (
                  <text
                    x={labelX}
                    y={labelY}
                    textAnchor={horizontal ? 'start' : 'middle'}
                    {...TEXT}
                    fill={INK}
                  >
                    {format(v)}
                  </text>
                )}
              </g>
            );
          });
        });

        return (
          <g>
            {horizontal ? (
              <>
                <AxisBottom scale={num} ticks={ticks} h={h} w={w} label={axisLabel} format={format} grid />
                <BandAxisLeft scale={band} labels={labelOf} chips={chipOf} h={h} />
              </>
            ) : (
              <>
                <AxisLeft
                  scale={num}
                  ticks={ticks}
                  h={h}
                  w={w}
                  label={axisLabel}
                  format={format}
                  offset={fit.offset}
                />
                <BandAxisBottom
                  scale={band}
                  labels={labelOf}
                  chips={chipOf}
                  h={h}
                  w={w}
                  vertical={vertical}
                  slant={!vertical}
                />
              </>
            )}
            {bars}
            {baseline !== undefined &&
              (horizontal ? (
                <line x1={num(baseline)} x2={num(baseline)} y1={0} y2={h} stroke={AXIS} strokeWidth={1} />
              ) : (
                <line x1={0} x2={w} y1={num(baseline)} y2={num(baseline)} stroke={AXIS} strokeWidth={1} />
              ))}
          </g>
        );
      }}
    </ChartFrame>
  );
}
