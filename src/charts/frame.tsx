'use client';

import { scaleLinear, scaleLog, type ScaleBand, type ScaleLinear, type ScaleLogarithmic } from 'd3-scale';
import {
  symbol,
  symbolCircle,
  symbolCross,
  symbolDiamond,
  symbolSquare,
  symbolStar,
  symbolTriangle,
  symbolWye,
  type SymbolType,
} from 'd3-shape';
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { AXIS, CHIP_BG, GRID, INK, INK_2, SURFACE, type Shape } from '@/domain/colors';
import type { PlotSpec } from '@/export/tex';

/** Where a chart hands its plot description (for the LaTeX chart export); the widget card provides it. */
export interface PlotSinkValue {
  put: (key: string, plot: { spec: PlotSpec; title: string }) => void;
  drop: (key: string) => void;
}
export const PlotSink = createContext<PlotSinkValue | null>(null);

/* D3 computes (scales, ticks, shapes); React renders every SVG element. */

export const FONT = 'Geist, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif';
export const TEXT = { fontFamily: FONT, fontSize: 14, fill: INK_2 } as const;

export interface Margin {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

const DEFAULT_MARGIN: Margin = { top: 10, right: 18, bottom: 44, left: 60 };

export interface LegendItem {
  /** Text of the item; with `chip`, "{chip}" marks where the chip goes (else the chip comes first). */
  label: string;
  color: string;
  shape?: Shape;
  hollow?: boolean;
  /** Draw this name as a chip: fixed background, text in `color` (an algorithm). */
  chip?: { text: string; color: string };
}

/* Chip labels (algorithm names): one background for all, coloured text. Widths are estimates. */
const CHIP_H = 20;
const CHIP_PAD = 6;
export const textWidth = (s: string, fs = 14): number => s.length * fs * 0.55;
export const chipWidth = (s: string, fs = 14): number => s.length * fs * 0.62 + 2 * CHIP_PAD;

/** Legend text is smaller and muted so it stays in the background. */
const LEGEND_FS = 12;

/** Left margin and axis-title offset that keep a y-axis title clear of its tick labels. */
export function yAxisFit(tickLabels: string[]): { left: number; offset: number } {
  const widest = Math.ceil(Math.max(0, ...tickLabels.map((l) => textWidth(l))));
  return { left: Math.max(60, widest + 38), offset: Math.max(46, widest + 18) };
}

/** Full names shown on hover over chart chips, keyed by chip text; the app provides it (charts stay generic). */
export const ChipTitles = createContext<ReadonlyMap<string, string>>(new Map());

/** (x, y): anchor point on the chip's vertical centre. */
export function SvgChip({
  x,
  y,
  text,
  color,
  anchor = 'start',
  fs = 14,
}: {
  x: number;
  y: number;
  text: string;
  color: string;
  anchor?: 'start' | 'middle' | 'end';
  fs?: number;
}) {
  const w = chipWidth(text, fs);
  const ch = (CHIP_H * fs) / 14;
  const left = anchor === 'start' ? x : anchor === 'middle' ? x - w / 2 : x - w;
  const title = useContext(ChipTitles).get(text);
  return (
    <g>
      {title && <title>{title}</title>}
      <rect x={left} y={y - ch / 2} width={w} height={ch} rx={4} fill={CHIP_BG} />
      <text
        x={left + w / 2}
        y={y + fs * 0.36}
        textAnchor="middle"
        {...TEXT}
        fontSize={fs}
        fontWeight={500}
        fill={color}
      >
        {text}
      </text>
    </g>
  );
}

const legendParts = (item: LegendItem): [string, string] => {
  if (!item.chip) return [item.label, ''];
  const [before, after] = item.label.includes('{chip}')
    ? item.label.split('{chip}')
    : ['', item.label ? ` ${item.label}` : ''];
  return [before, after];
};

/** Legend item as plain text, the chip written as its text. */
export const legendText = (item: LegendItem): string => {
  const [before, after] = legendParts(item);
  return `${before}${item.chip?.text ?? ''}${after}`;
};

export interface Tip {
  show: (event: MouseEvent<Element>, lines: string[]) => void;
  hide: () => void;
}

interface TipState {
  x: number;
  y: number;
  lines: string[];
}

export function useWidth(ref: RefObject<HTMLElement | null>, fallback = 720): number {
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width ?? 0;
      if (w > 0) setWidth(Math.round(w));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

/** Regular polygon (pentagon, hexagon): a filled marker comparable in size to a circle. */
const polygonSymbol = (sides: number, rotation = -Math.PI / 2): SymbolType => ({
  draw(context, size) {
    const r = Math.sqrt(size / Math.PI);
    for (let i = 0; i < sides; i += 1) {
      const a = rotation + (i * 2 * Math.PI) / sides;
      const x = r * Math.cos(a);
      const y = r * Math.sin(a);
      if (i === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.closePath();
  },
});

/** A plus sign: two perpendicular bars of equal thickness. */
const symbolPlus: SymbolType = {
  draw(context, size) {
    const r = Math.sqrt(size / Math.PI);
    const t = r / 2;
    context.moveTo(-t, -r);
    context.lineTo(t, -r);
    context.lineTo(t, -t);
    context.lineTo(r, -t);
    context.lineTo(r, t);
    context.lineTo(t, t);
    context.lineTo(t, r);
    context.lineTo(-t, r);
    context.lineTo(-t, t);
    context.lineTo(-r, t);
    context.lineTo(-r, -t);
    context.lineTo(-t, -t);
    context.closePath();
  },
};

const SYMBOLS: Record<Shape, SymbolType> = {
  circle: symbolCircle,
  square: symbolSquare,
  triangle: symbolTriangle,
  diamond: symbolDiamond,
  cross: symbolCross,
  star: symbolStar,
  wye: symbolWye,
  plus: symbolPlus,
  pentagon: polygonSymbol(5),
  hexagon: polygonSymbol(6),
};

export function markPath(shape: Shape, r: number): string {
  return (
    symbol()
      .type(SYMBOLS[shape])
      .size(Math.PI * r * r)() ?? ''
  );
}

/** A data marker: filled with its colour and ringed with the surface colour so overlaps stay readable. */
export function Mark({
  x,
  y,
  r = 4.5,
  color,
  shape = 'circle',
  hollow = false,
}: {
  x: number;
  y: number;
  r?: number;
  color: string;
  shape?: Shape;
  hollow?: boolean;
}) {
  return (
    <path
      d={markPath(shape, r)}
      transform={`translate(${x},${y})`}
      fill={hollow ? SURFACE : color}
      stroke={hollow ? color : SURFACE}
      strokeWidth={hollow ? 1.6 : 1.2}
    />
  );
}

interface LegendLayout {
  height: number;
  items: { item: LegendItem; x: number; y: number }[];
}

function layoutLegend(items: LegendItem[], width: number): LegendLayout {
  const out: LegendLayout['items'] = [];
  let x = 0;
  let y = 0;
  for (const item of items) {
    const [before, after] = legendParts(item);
    const w =
      15 + textWidth(before + after, LEGEND_FS) + (item.chip ? chipWidth(item.chip.text, LEGEND_FS) : 0) + 10;
    if (x > 0 && x + w > width) {
      x = 0;
      y += 20;
    }
    out.push({ item, x, y });
    x += w;
  }
  return { height: items.length ? y + 26 : 0, items: out };
}

export interface FrameContext {
  /** Width and height of the plotting area. */
  w: number;
  h: number;
  tip: Tip;
}

/**
 * Responsive chart container: measures its width, lays out the legend inside the SVG (so exports
 * include it), offers a tooltip, and gives the plotting-area size to its children.
 */
export function ChartFrame({
  height,
  margin,
  legend,
  ariaLabel,
  plot,
  children,
}: {
  height: number;
  margin?: Partial<Margin>;
  legend?: LegendItem[];
  ariaLabel: string;
  /** The chart in data terms, offered to the card for the LaTeX (pgfplots) export. */
  plot?: PlotSpec;
  children: (ctx: FrameContext) => ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const width = useWidth(ref);
  const sink = useContext(PlotSink);
  const plotKey = useId();
  useEffect(() => {
    if (!sink || !plot) return;
    sink.put(plotKey, { spec: plot, title: ariaLabel });
    return () => sink.drop(plotKey);
  }, [sink, plot, plotKey, ariaLabel]);
  const [tipState, setTipState] = useState<TipState | null>(null);
  const m = { ...DEFAULT_MARGIN, ...margin };
  const lg = layoutLegend(legend ?? [], width - m.left - m.right);
  const w = Math.max(40, width - m.left - m.right);
  const h = Math.max(40, height - m.top - m.bottom);
  const total = height + lg.height;

  const tip: Tip = {
    show: (event, lines) => {
      // The chart's own <svg> sits at the wrapper's top-left; reading it from the event keeps refs out of render.
      const box = event.currentTarget.closest('svg[data-chart]')?.getBoundingClientRect();
      if (!box) return;
      setTipState({ x: event.clientX - box.left, y: event.clientY - box.top, lines });
    },
    hide: () => setTipState(null),
  };

  return (
    <div ref={ref} className="relative w-full">
      <svg
        data-chart=""
        data-plot-key={plot ? plotKey : undefined}
        role="img"
        aria-label={ariaLabel}
        viewBox={`0 0 ${width} ${total}`}
        width="100%"
        height={total}
        style={{ display: 'block' }}
      >
        {lg.items.length > 0 && (
          <g transform={`translate(${m.left},${m.top})`}>
            {lg.items.map(({ item, x, y }) => {
              const [before, after] = legendParts(item);
              const chipX = 14 + textWidth(before, LEGEND_FS);
              const chipW = item.chip ? chipWidth(item.chip.text, LEGEND_FS) : 0;
              return (
                <g key={`${item.chip?.text ?? ''}${item.label}`} transform={`translate(${x},${y + 8})`}>
                  <Mark
                    x={5}
                    y={0}
                    r={3.5}
                    color={item.color}
                    shape={item.shape ?? 'square'}
                    hollow={item.hollow}
                  />
                  {before && (
                    <text x={14} y={4} {...TEXT} fontSize={LEGEND_FS}>
                      {before}
                    </text>
                  )}
                  {item.chip && (
                    <SvgChip x={chipX} y={0} text={item.chip.text} color={item.chip.color} fs={LEGEND_FS} />
                  )}
                  {after && (
                    <text
                      x={chipX + chipW}
                      y={4}
                      {...TEXT}
                      fontSize={LEGEND_FS}
                      style={{ whiteSpace: 'pre' }}
                    >
                      {after}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        )}
        <g transform={`translate(${m.left},${m.top + lg.height})`}>{children({ w, h, tip })}</g>
      </svg>
      {tipState && (
        <div
          role="tooltip"
          className="border-border bg-background text-foreground pointer-events-none absolute z-20 max-w-xs rounded-md border px-2 py-1 text-sm leading-5 shadow-md"
          style={{
            left: Math.min(Math.max(tipState.x + 12, 0), Math.max(0, width - 200)),
            top: tipState.y + 12,
          }}
        >
          {tipState.lines.map((line, i) => (
            <div key={i} className={i === 0 ? 'font-semibold' : 'text-muted-foreground'}>
              {line}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export type NumScale = ScaleLinear<number, number> | ScaleLogarithmic<number, number>;

/** Linear or log scale with a tidy domain; a log scale never receives a non-positive bound. */
export function numScale(domain: [number, number], range: [number, number], log: boolean): NumScale {
  let [a, b] = domain;
  if (log) {
    if (!(b > 0)) b = 1;
    if (!(a > 0)) a = b / 10;
    if (!(b > a)) b = a * 10;
    return scaleLog().domain([a, b]).range(range).nice();
  }
  if (!Number.isFinite(a) || !Number.isFinite(b)) [a, b] = [0, 1];
  if (a === b) {
    a -= 1;
    b += 1;
  }
  return scaleLinear().domain([a, b]).range(range).nice();
}

export function axisTicks(scale: NumScale, log: boolean, count = 5): number[] {
  if (!log) return scale.ticks(count);
  const [a, b] = scale.domain();
  const out: number[] = [];
  for (let p = Math.ceil(Math.log10(a) - 1e-9); p <= Math.floor(Math.log10(b) + 1e-9); p += 1)
    out.push(10 ** p);
  return out.length >= 2 ? out : scale.ticks(count);
}

/** [min, max] of the finite values (positive ones only for a log scale). */
export function extent(values: number[], log = false): [number, number] {
  const v = values.filter((x) => Number.isFinite(x) && (!log || x > 0));
  if (!v.length) return log ? [0.1, 1] : [0, 1];
  return [Math.min(...v), Math.max(...v)];
}

/** Height taken below the axis line by tick labels turned 35°: the longest label's rise plus its own height. */
export const slantSpace = (labels: string[]): number =>
  Math.ceil(Math.max(0, ...labels.map((l) => textWidth(l))) * Math.sin((35 * Math.PI) / 180)) + 14;

export function AxisBottom({
  scale,
  ticks,
  h,
  w,
  label,
  format,
  grid = false,
  slant = false,
}: {
  scale: NumScale;
  ticks: number[];
  h: number;
  w: number;
  label?: string;
  format: (v: number) => string;
  grid?: boolean;
  /** Tick labels turned 35° (reading up to the right), ending at their tick; the title moves below them. */
  slant?: boolean;
}) {
  const labelY = slant ? slantSpace(ticks.map(format)) + 20 : 36;
  return (
    <g transform={`translate(0,${h})`}>
      {grid &&
        ticks.map((t) => (
          <line key={`g${t}`} x1={scale(t)} x2={scale(t)} y1={0} y2={-h} stroke={GRID} strokeWidth={1} />
        ))}
      <line x1={0} x2={w} stroke={AXIS} strokeWidth={1} />
      {ticks.map((t) =>
        slant ? (
          <text
            key={t}
            transform={`translate(${scale(t)},10) rotate(-35)`}
            x={4}
            y={4}
            textAnchor="end"
            {...TEXT}
          >
            {format(t)}
          </text>
        ) : (
          <text key={t} x={scale(t)} y={16} textAnchor="middle" {...TEXT}>
            {format(t)}
          </text>
        ),
      )}
      {label && (
        <text x={w / 2} y={labelY} textAnchor="middle" {...TEXT} fill={INK}>
          {label}
        </text>
      )}
    </g>
  );
}

export function AxisLeft({
  scale,
  ticks,
  h,
  w,
  label,
  format,
  grid = true,
  offset = 46,
}: {
  scale: NumScale;
  ticks: number[];
  h: number;
  w: number;
  label?: string;
  format: (v: number) => string;
  grid?: boolean;
  offset?: number;
}) {
  return (
    <g>
      {grid &&
        ticks.map((t) => (
          <line key={`g${t}`} x1={0} x2={w} y1={scale(t)} y2={scale(t)} stroke={GRID} strokeWidth={1} />
        ))}
      <line y1={0} y2={h} stroke={AXIS} strokeWidth={1} />
      {ticks.map((t) => (
        <text key={t} x={-6} y={scale(t) + 4} textAnchor="end" {...TEXT}>
          {format(t)}
        </text>
      ))}
      {label && (
        <text
          transform={`translate(${-offset},${h / 2}) rotate(-90)`}
          textAnchor="middle"
          {...TEXT}
          fill={INK}
        >
          {label}
        </text>
      )}
    </g>
  );
}

/** Room below the axis line taken by band labels drawn vertically: the longest label plus a gap. */
export const verticalLabelSpace = (labels: { label: string; chip?: string }[]): number =>
  Math.max(0, ...labels.map((l) => (l.chip ? chipWidth(l.label) : textWidth(l.label)))) + 12;

/** Height taken below the axis line by band labels turned 35° (chips included). */
export const slantBandSpace = (labels: { label: string; chip?: string }[]): number =>
  Math.ceil(
    Math.max(0, ...labels.map((l) => (l.chip ? chipWidth(l.label) : textWidth(l.label)))) *
      Math.sin((35 * Math.PI) / 180),
  ) + 18;

export function BandAxisBottom({
  scale,
  labels,
  chips,
  h,
  w,
  label,
  vertical = false,
  slant = false,
}: {
  scale: ScaleBand<string>;
  labels: (key: string) => string;
  /** Chip text colour per key: the label is drawn as a chip. */
  chips?: (key: string) => string | undefined;
  h: number;
  w: number;
  label?: string;
  /** Labels turned a quarter turn, reading bottom to top, hanging below the axis (algorithm names). */
  vertical?: boolean;
  /** Horizontal labels turned 35° (reading up to the right) and ending at their band; ignored when `vertical`. */
  slant?: boolean;
}) {
  const keys = scale.domain();
  const list = keys.map((k) => ({ label: labels(k), chip: chips?.(k) }));
  const space = vertical ? verticalLabelSpace(list) : slant ? slantBandSpace(list) : 0;
  return (
    <g transform={`translate(0,${h})`}>
      <line x1={0} x2={w} stroke={AXIS} strokeWidth={1} />
      {keys.map((key) => {
        const x = (scale(key) ?? 0) + scale.bandwidth() / 2;
        const chip = chips?.(key);
        if (vertical)
          return (
            <g key={key} transform={`translate(${x},6) rotate(-90)`}>
              {chip ? (
                <SvgChip x={0} y={0} text={labels(key)} color={chip} anchor="end" />
              ) : (
                <text x={0} y={0} textAnchor="end" dominantBaseline="central" {...TEXT} fill={INK}>
                  {labels(key)}
                </text>
              )}
            </g>
          );
        if (slant)
          return (
            <g key={key} transform={`translate(${x},8) rotate(-35)`}>
              {chip ? (
                <SvgChip x={4} y={6} text={labels(key)} color={chip} anchor="end" />
              ) : (
                <text x={4} y={8} textAnchor="end" {...TEXT} fill={INK}>
                  {labels(key)}
                </text>
              )}
            </g>
          );
        return chip ? (
          <SvgChip key={key} x={x} y={15} text={labels(key)} color={chip} anchor="middle" />
        ) : (
          <text key={key} x={x} y={16} textAnchor="middle" {...TEXT} fill={INK}>
            {labels(key)}
          </text>
        );
      })}
      {label && (
        <text x={w / 2} y={vertical || slant ? space + 18 : 36} textAnchor="middle" {...TEXT} fill={INK}>
          {label}
        </text>
      )}
    </g>
  );
}

export function BandAxisLeft({
  scale,
  labels,
  chips,
  h,
}: {
  scale: ScaleBand<string>;
  labels: (key: string) => string;
  chips?: (key: string) => string | undefined;
  h: number;
}) {
  return (
    <g>
      <line y1={0} y2={h} stroke={AXIS} strokeWidth={1} />
      {scale.domain().map((key) => {
        const y = (scale(key) ?? 0) + scale.bandwidth() / 2;
        const chip = chips?.(key);
        return chip ? (
          <SvgChip key={key} x={-8} y={y} text={labels(key)} color={chip} anchor="end" />
        ) : (
          <text key={key} x={-8} y={y + 4} textAnchor="end" {...TEXT} fill={INK}>
            {labels(key)}
          </text>
        );
      })}
    </g>
  );
}

/** Rectangle whose data end is rounded and whose baseline end is square. */
export function barPath(
  x: number,
  y: number,
  w: number,
  h: number,
  end: 'top' | 'bottom' | 'left' | 'right' | 'none',
): string {
  const r = Math.max(0, Math.min(4, w / 2, h / 2));
  if (end === 'none' || r === 0) return `M${x},${y}h${w}v${h}h${-w}Z`;
  switch (end) {
    case 'top':
      return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
    case 'bottom':
      return `M${x},${y}V${y + h - r}Q${x},${y + h} ${x + r},${y + h}H${x + w - r}Q${x + w},${y + h} ${x + w},${y + h - r}V${y}Z`;
    case 'right':
      return `M${x},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h - r}Q${x + w},${y + h} ${x + w - r},${y + h}H${x}Z`;
    default:
      return `M${x + w},${y}H${x + r}Q${x},${y} ${x},${y + r}V${y + h - r}Q${x},${y + h} ${x + r},${y + h}H${x + w}Z`;
  }
}

export function NoData({ w, h, text }: { w: number; h: number; text: string }) {
  return (
    <text x={w / 2} y={h / 2} textAnchor="middle" {...TEXT}>
      {text}
    </text>
  );
}
