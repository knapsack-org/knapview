'use client';

import { scaleBand } from 'd3-scale';
import { INK, INK_2 } from '@/domain/colors';
import type { PlotSpec } from '@/export/tex';
import { boxStats } from '@/domain/stats';
import {
  AxisLeft,
  BandAxisBottom,
  ChartFrame,
  NoData,
  axisTicks,
  extent,
  numScale,
  yAxisFit,
  slantBandSpace,
  verticalLabelSpace,
} from './frame';

export interface BoxGroup {
  key: string;
  label: string;
  color: string;
  /** Draw the label as a chip with this text colour (an algorithm). */
  chip?: string;
  /** Turn the label vertical on the bottom axis (algorithm names). */
  vertical?: boolean;
  values: number[];
}

export interface BoxPlotProps {
  groups: BoxGroup[];
  log?: boolean;
  axisLabel: string;
  format: (v: number) => string;
  height?: number;
  ariaLabel: string;
  noData: string;
  /** Names of the statistics shown in the tooltip, already translated. */
  statLabels: { n: string; min: string; q1: string; median: string; q3: string; max: string };
}

/** Deterministic horizontal jitter in [-0.5, 0.5] so the strip does not move between renders. */
const jitter = (i: number): number => ((i * 9301 + 49297) % 233280) / 233280 - 0.5;

export function BoxPlot({
  groups,
  log = false,
  axisLabel,
  format,
  height = 300,
  ariaLabel,
  noData,
  statLabels,
}: BoxPlotProps) {
  const clean = groups.map((g) => ({
    ...g,
    values: g.values.filter((v) => Number.isFinite(v) && (!log || v > 0)),
  }));
  const all = clean.flatMap((g) => g.values);
  const plot: PlotSpec = {
    kind: 'box',
    groups: clean.map((g) => ({ label: g.label, color: g.color, values: g.values })),
    value: { label: axisLabel, log, format },
  };

  // Vertical group labels: the chart grows by their room so the plotting area keeps its height.
  const vertical = groups.some((g) => g.vertical);
  const bottom = vertical ? verticalLabelSpace(groups) + 4 : Math.max(30, slantBandSpace(groups) + 8);

  const [lo, hi] = extent(all, log);
  const yDomain: [number, number] = [log ? lo : Math.min(0, lo), hi];
  const fit = yAxisFit(axisTicks(numScale(yDomain, [0, 1], log), log).map(format));

  return (
    <ChartFrame
      height={height + bottom - 30}
      margin={{ left: fit.left, bottom }}
      ariaLabel={ariaLabel}
      plot={plot}
    >
      {({ w, h, tip }) => {
        if (all.length === 0) return <NoData w={w} h={h} text={noData} />;
        const y = numScale(yDomain, [h, 0], log);
        const x = scaleBand<string>()
          .domain(clean.map((g) => g.key))
          .range([0, w])
          .padding(0.3);
        const boxWidth = Math.min(44, x.bandwidth());
        const ticks = axisTicks(y, log);
        return (
          <g>
            <AxisLeft
              scale={y}
              ticks={ticks}
              h={h}
              w={w}
              label={axisLabel}
              format={format}
              offset={fit.offset}
            />
            <BandAxisBottom
              scale={x}
              labels={(k) => clean.find((g) => g.key === k)?.label ?? k}
              chips={(k) => clean.find((g) => g.key === k)?.chip}
              h={h}
              w={w}
              vertical={vertical}
              slant={!vertical}
            />
            {clean.map((g) => {
              const s = boxStats(g.values);
              if (!s) return null;
              const cx = (x(g.key) ?? 0) + x.bandwidth() / 2;
              const lines = [
                g.label,
                `${statLabels.n}: ${s.n}`,
                `${statLabels.max}: ${format(s.max)}`,
                `${statLabels.q3}: ${format(s.q3)}`,
                `${statLabels.median}: ${format(s.median)}`,
                `${statLabels.q1}: ${format(s.q1)}`,
                `${statLabels.min}: ${format(s.min)}`,
              ];
              return (
                <g key={g.key}>
                  {g.values.map((v, i) => (
                    <circle
                      key={i}
                      cx={cx + jitter(i) * boxWidth * 0.8}
                      cy={y(v)}
                      r={2}
                      fill={g.color}
                      opacity={0.45}
                    />
                  ))}
                  <line x1={cx} x2={cx} y1={y(s.high)} y2={y(s.q3)} stroke={INK_2} strokeWidth={1} />
                  <line x1={cx} x2={cx} y1={y(s.q1)} y2={y(s.low)} stroke={INK_2} strokeWidth={1} />
                  <line
                    x1={cx - boxWidth / 4}
                    x2={cx + boxWidth / 4}
                    y1={y(s.high)}
                    y2={y(s.high)}
                    stroke={INK_2}
                    strokeWidth={1}
                  />
                  <line
                    x1={cx - boxWidth / 4}
                    x2={cx + boxWidth / 4}
                    y1={y(s.low)}
                    y2={y(s.low)}
                    stroke={INK_2}
                    strokeWidth={1}
                  />
                  <rect
                    x={cx - boxWidth / 2}
                    y={y(s.q3)}
                    width={boxWidth}
                    height={Math.max(0, y(s.q1) - y(s.q3))}
                    fill={g.color}
                    fillOpacity={0.2}
                    stroke={g.color}
                    strokeWidth={1.5}
                    rx={2}
                  />
                  <line
                    x1={cx - boxWidth / 2}
                    x2={cx + boxWidth / 2}
                    y1={y(s.median)}
                    y2={y(s.median)}
                    stroke={INK}
                    strokeWidth={2}
                  />
                  <rect
                    x={x(g.key) ?? 0}
                    y={0}
                    width={x.bandwidth()}
                    height={h}
                    fill="transparent"
                    onMouseEnter={(e) => tip.show(e, lines)}
                    onMouseMove={(e) => tip.show(e, lines)}
                    onMouseLeave={tip.hide}
                  />
                </g>
              );
            })}
          </g>
        );
      }}
    </ChartFrame>
  );
}
