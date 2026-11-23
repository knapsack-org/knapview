'use client';

import { AXIS, INK, type Shape } from '@/domain/colors';
import type { PlotSpec } from '@/export/tex';
import {
  AxisBottom,
  AxisLeft,
  ChartFrame,
  Mark,
  NoData,
  SvgChip,
  TEXT,
  axisTicks,
  chipWidth,
  extent,
  legendText,
  numScale,
  textWidth,
  slantMargin,
  yAxisFit,
  type LegendItem,
} from './frame';

export interface ScatterPoint {
  key: string;
  x: number | null;
  y: number | null;
  color: string;
  shape?: Shape;
  hollow?: boolean;
  /** Tooltip lines; the first one is the heading. */
  tip: string[];
  /** Text drawn next to the marker (use for a handful of points only). */
  label?: string;
  /** Draw the label as a chip with this text colour (an algorithm). */
  labelChip?: string;
  onClick?: () => void;
}

export interface ScatterChartProps {
  points: ScatterPoint[];
  xLabel: string;
  yLabel: string;
  xLog?: boolean;
  yLog?: boolean;
  xFormat: (v: number) => string;
  yFormat: (v: number) => string;
  /** Draw the line y = x and give both axes the same domain. */
  diagonal?: boolean;
  /** Start linear axes at zero. */
  zero?: boolean;
  legend?: LegendItem[];
  height?: number;
  radius?: number;
  ariaLabel: string;
  noData: string;
}

export function ScatterChart({
  points,
  xLabel,
  yLabel,
  xLog = false,
  yLog = false,
  xFormat,
  yFormat,
  diagonal = false,
  zero = false,
  legend,
  height = 320,
  radius = 4.5,
  ariaLabel,
  noData,
}: ScatterChartProps) {
  const usable = points.filter(
    (p): p is ScatterPoint & { x: number; y: number } =>
      p.x !== null &&
      p.y !== null &&
      Number.isFinite(p.x) &&
      Number.isFinite(p.y) &&
      (!xLog || p.x > 0) &&
      (!yLog || p.y > 0),
  );
  const hasLabels = usable.some((p) => p.label);
  let xd = extent(
    usable.map((p) => p.x),
    xLog,
  );
  let yd = extent(
    usable.map((p) => p.y),
    yLog,
  );
  if (diagonal) {
    const both: [number, number] = [Math.min(xd[0], yd[0]), Math.max(xd[1], yd[1])];
    xd = both;
    yd = both;
  }
  if (zero && !xLog) xd = [Math.min(0, xd[0]), xd[1]];
  if (zero && !yLog) yd = [Math.min(0, yd[0]), yd[1]];
  const bottom = slantMargin(axisTicks(numScale(xd, [0, 1], xLog), xLog, 8).map(xFormat));
  const fit = yAxisFit(axisTicks(numScale(yd, [0, 1], yLog), yLog).map(yFormat));
  const plot: PlotSpec = {
    kind: 'scatter',
    points: usable.map((p) => ({
      x: p.x,
      y: p.y,
      color: p.color,
      shape: p.shape,
      hollow: p.hollow,
      label: p.label,
    })),
    legend: (legend ?? []).map((l) => ({
      label: legendText(l),
      color: l.color,
      shape: l.shape,
      hollow: l.hollow,
    })),
    diagonal,
    zero,
    x: { label: xLabel, log: xLog, format: xFormat },
    y: { label: yLabel, log: yLog, format: yFormat },
  };

  return (
    <ChartFrame
      height={height + bottom - 44}
      legend={legend}
      margin={{ left: fit.left, bottom, right: hasLabels ? 100 : 18 }}
      ariaLabel={ariaLabel}
      plot={plot}
    >
      {({ w, h, tip }) => {
        if (usable.length === 0) return <NoData w={w} h={h} text={noData} />;
        // Inset the data area so marks at the extremes (a 0 % gap, the fastest run) and their labels stay off the axes.
        const inset = Math.max(radius + 2, 14);
        const x = numScale(xd, [inset, w - inset], xLog);
        const y = numScale(yd, [h - inset, inset], yLog);
        const [d0, d1] = [Math.max(x.domain()[0], y.domain()[0]), Math.min(x.domain()[1], y.domain()[1])];
        // Direct labels: one that would overlap a label already placed moves a row up or down (whichever is free
        // and inside the plot first), with a leader line back to its mark.
        // Marks are obstacles too, so a label never covers a neighbouring point (only labelled charts have few points).
        const placed: { x: number; y: number; w: number }[] = hasLabels
          ? usable.map((p) => ({ x: x(p.x) - radius, y: y(p.y), w: 2 * radius }))
          : [];
        const labelY = new Map<string, number>();
        const free = (lx: number, lw: number, ly: number) =>
          ly >= 10 &&
          ly <= h - 10 &&
          !placed.some((q) => Math.abs(q.y - ly) < 22 && lx < q.x + q.w && q.x < lx + lw);
        for (const p of usable) {
          if (!p.label) continue;
          const lx = x(p.x) + radius + 5;
          const lw = p.labelChip ? chipWidth(p.label) : textWidth(p.label);
          const offsets = [
            0,
            ...Array.from({ length: 10 }, (_, k) => (k % 2 ? 1 : -1) * 22 * (Math.floor(k / 2) + 1)),
          ];
          const ly = y(p.y) + (offsets.find((o) => free(lx, lw, y(p.y) + o)) ?? 0);
          placed.push({ x: lx, y: ly, w: lw });
          labelY.set(p.key, ly);
        }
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
              ticks={axisTicks(x, xLog, Math.max(2, Math.floor(w / 100)))}
              h={h}
              w={w}
              label={xLabel}
              format={xFormat}
            />
            {diagonal && d1 > d0 && (
              <line x1={x(d0)} y1={y(d0)} x2={x(d1)} y2={y(d1)} stroke={AXIS} strokeWidth={1} />
            )}
            {usable.map((p) => (
              <g
                key={p.key}
                onMouseEnter={(e) => tip.show(e, p.tip)}
                onMouseMove={(e) => tip.show(e, p.tip)}
                onMouseLeave={tip.hide}
                onClick={p.onClick}
                style={p.onClick ? { cursor: 'pointer' } : undefined}
                data-clickable={p.onClick ? '' : undefined}
              >
                {/* Hit target larger than the mark */}
                <circle cx={x(p.x)} cy={y(p.y)} r={radius + 5} fill="transparent" />
                <Mark x={x(p.x)} y={y(p.y)} r={radius} color={p.color} shape={p.shape} hollow={p.hollow} />
                {p.label && labelY.get(p.key) !== y(p.y) && (
                  <line
                    x1={x(p.x)}
                    y1={y(p.y)}
                    x2={x(p.x) + radius + 5}
                    y2={labelY.get(p.key)}
                    stroke={AXIS}
                    strokeWidth={1}
                  />
                )}
                {p.label &&
                  (p.labelChip ? (
                    <SvgChip
                      x={x(p.x) + radius + 5}
                      y={labelY.get(p.key) ?? y(p.y)}
                      text={p.label}
                      color={p.labelChip}
                    />
                  ) : (
                    <text x={x(p.x) + radius + 5} y={(labelY.get(p.key) ?? y(p.y)) + 4} {...TEXT} fill={INK}>
                      {p.label}
                    </text>
                  ))}
              </g>
            ))}
          </g>
        );
      }}
    </ChartFrame>
  );
}
