'use client';

import { histogram } from '@/domain/stats';
import type { PlotSpec } from '@/export/tex';
import { AxisBottom, AxisLeft, ChartFrame, NoData, axisTicks, barPath, numScale, slantMargin } from './frame';

export interface HistogramProps {
  values: number[];
  thresholds?: number;
  color: string;
  xLabel: string;
  yLabel: string;
  format: (v: number) => string;
  height?: number;
  ariaLabel: string;
  noData: string;
}

export function Histogram({
  values,
  thresholds = 12,
  color,
  xLabel,
  yLabel,
  format,
  height = 260,
  ariaLabel,
  noData,
}: HistogramProps) {
  const bins = histogram(values, thresholds);
  const plot: PlotSpec = {
    kind: 'histogram',
    bins,
    color,
    x: { label: xLabel, format },
    y: { label: yLabel, format: String },
  };
  const bottom = slantMargin(
    bins.length
      ? axisTicks(numScale([bins[0].x0, bins[bins.length - 1].x1], [0, 1], false), false, 8).map(format)
      : [],
  );
  return (
    <ChartFrame height={height + bottom - 44} margin={{ bottom }} ariaLabel={ariaLabel} plot={plot}>
      {({ w, h, tip }) => {
        if (bins.length === 0) return <NoData w={w} h={h} text={noData} />;
        const x = numScale([bins[0].x0, bins[bins.length - 1].x1], [0, w], false);
        const y = numScale([0, Math.max(...bins.map((b) => b.count))], [h, 0], false);
        const yTicks = axisTicks(y, false).filter((t) => Number.isInteger(t));
        return (
          <g>
            <AxisLeft
              scale={y}
              ticks={yTicks}
              h={h}
              w={w}
              label={yLabel}
              format={(v) => String(v)}
              offset={40}
            />
            <AxisBottom scale={x} ticks={axisTicks(x, false, 8)} h={h} w={w} label={xLabel} format={format} />
            {bins.map((b) => {
              if (b.count === 0) return null;
              const x0 = x(b.x0);
              const x1 = x(b.x1);
              const lines = [`${format(b.x0)} – ${format(b.x1)}`, `${yLabel}: ${b.count}`];
              return (
                <path
                  key={b.x0}
                  d={barPath(x0 + 1, y(b.count), Math.max(1, x1 - x0 - 2), h - y(b.count), 'top')}
                  fill={color}
                  onMouseEnter={(e) => tip.show(e, lines)}
                  onMouseMove={(e) => tip.show(e, lines)}
                  onMouseLeave={tip.hide}
                />
              );
            })}
          </g>
        );
      }}
    </ChartFrame>
  );
}
