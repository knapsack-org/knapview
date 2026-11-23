'use client';

import { line } from 'd3-shape';
import type { Shape } from '@/domain/colors';
import type { PlotSpec } from '@/export/tex';
import {
  AxisBottom,
  AxisLeft,
  ChartFrame,
  Mark,
  NoData,
  axisTicks,
  extent,
  numScale,
  slantMargin,
  yAxisFit,
} from './frame';

export interface LinePoint {
  x: number;
  y: number | null;
  tip: string[];
}

export interface LineSeries {
  key: string;
  label: string;
  color: string;
  /** Draw the legend name as a chip with this text colour (an algorithm). */
  chip?: string;
  shape?: Shape;
  points: LinePoint[];
}

export interface LineChartProps {
  series: LineSeries[];
  xLabel: string;
  yLabel: string;
  yLog?: boolean;
  /** Fixed tick positions and labels on the x axis (e.g. one per size class). */
  xTicks?: { value: number; label: string }[];
  xFormat: (v: number) => string;
  yFormat: (v: number) => string;
  height?: number;
  ariaLabel: string;
  noData: string;
}

export function LineChart({
  series,
  xLabel,
  yLabel,
  yLog = false,
  xTicks,
  xFormat,
  yFormat,
  height = 320,
  ariaLabel,
  noData,
}: LineChartProps) {
  const ok = (p: LinePoint): p is LinePoint & { y: number } =>
    p.y !== null && Number.isFinite(p.y) && (!yLog || p.y > 0);
  const all = series.flatMap((s) => s.points.filter(ok));
  const legend =
    series.length > 1
      ? series.map((s) => ({
          label: s.chip ? '' : s.label,
          color: s.color,
          shape: s.shape ?? 'circle',
          chip: s.chip ? { text: s.label, color: s.chip } : undefined,
        }))
      : undefined;
  const tickLabel = new Map((xTicks ?? []).map((t) => [t.value, t.label]));
  const plot: PlotSpec = {
    kind: 'line',
    series: series.map((s) => ({
      label: s.label,
      color: s.color,
      shape: s.shape,
      points: s.points.map((p) => ({ x: p.x, y: p.y })),
    })),
    xTicks,
    x: { label: xLabel, format: xFormat },
    y: { label: yLabel, log: yLog, format: yFormat },
  };

  const [lo, hi] = extent(
    all.map((p) => p.y),
    yLog,
  );
  const yDomain: [number, number] = [yLog ? lo : Math.min(0, lo), hi];
  // Room for the widest y tick label and, when the x ticks are named classes, their slanted text.
  const fit = yAxisFit(axisTicks(numScale(yDomain, [0, 1], yLog), yLog).map(yFormat));
  const xs = series.flatMap((s) => s.points.map((p) => p.x));
  const xLabels = xTicks
    ? xTicks.map((t) => t.label)
    : axisTicks(numScale(extent(xs), [0, 1], false), false, 8).map(xFormat);
  const bottom = slantMargin(xLabels);

  return (
    <ChartFrame
      height={height + bottom - 44}
      margin={{ left: fit.left, bottom }}
      legend={legend}
      ariaLabel={ariaLabel}
      plot={plot}
    >
      {({ w, h, tip }) => {
        if (all.length === 0) return <NoData w={w} h={h} text={noData} />;
        const x = numScale(extent(xs), [0, w], false);
        const y = numScale(yDomain, [h, 0], yLog);
        const path = line<LinePoint>()
          .defined(ok)
          .x((p) => x(p.x))
          .y((p) => y(p.y ?? 0));
        return (
          <g>
            <AxisLeft
              scale={y}
              ticks={axisTicks(y, yLog)}
              h={h}
              w={w}
              label={yLabel}
              format={yFormat}
              offset={fit.offset}
            />
            <AxisBottom
              scale={x}
              ticks={xTicks ? xTicks.map((t) => t.value) : axisTicks(x, false, 8)}
              h={h}
              w={w}
              label={xLabel}
              format={(v) => tickLabel.get(v) ?? xFormat(v)}
            />
            {series.map((s) => (
              <path
                key={s.key}
                d={path(s.points) ?? ''}
                fill="none"
                stroke={s.color}
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ))}
            {series.map((s) =>
              s.points.filter(ok).map((p) => (
                <g
                  key={`${s.key}|${p.x}`}
                  onMouseEnter={(e) => tip.show(e, p.tip)}
                  onMouseMove={(e) => tip.show(e, p.tip)}
                  onMouseLeave={tip.hide}
                >
                  <circle cx={x(p.x)} cy={y(p.y)} r={9} fill="transparent" />
                  <Mark x={x(p.x)} y={y(p.y)} r={4} color={s.color} shape={s.shape ?? 'circle'} />
                </g>
              )),
            )}
          </g>
        );
      }}
    </ChartFrame>
  );
}
