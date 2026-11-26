import { scaleLinear, scaleLog } from 'd3-scale';
import { extent, numScale } from '@/charts/frame';
import { EMPTY_CELL, INK_2, SEQUENTIAL, type Shape } from '@/domain/colors';
import { boxStats } from '@/domain/stats';
import { download, type TableData } from './csv';

/* LaTeX exports: a data table (booktabs + longtable) and a chart (pgfplots), each a standalone document. */

const SPECIAL: Record<string, string> = {
  '\\': '\\textbackslash{}',
  '{': '\\{',
  '}': '\\}',
  $: '\\$',
  '&': '\\&',
  '#': '\\#',
  '^': '\\textasciicircum{}',
  _: '\\_',
  '%': '\\%',
  '~': '\\textasciitilde{}',
  // Characters pdflatex's UTF-8 input does not define (×, µ, ·, accents and dashes are defined).
  '≠': '$\\neq$',
  '≤': '$\\leq$',
  '≥': '$\\geq$',
  '≈': '$\\approx$',
  '→': '$\\rightarrow$',
  '−': '$-$',
  ' ': '\\,',
  ' ': '~',
};

/** Text safe inside a LaTeX document. */
export const tex = (s: string): string => s.replace(/[\\{}$&#^_%~≠≤≥≈→−  ]/g, (c) => SPECIAL[c]);

const oneLine = (s: string): string => s.replace(/\s+/g, ' ').trim();

const header = (title: string, source: string, what: string): string[] => [
  `% ${oneLine(title)} (${oneLine(source)})`,
  `% ${what} exported from Knapview. Compiles with pdflatex, xelatex or lualatex.`,
];

/** T1 fonts under pdfLaTeX (UTF-8 input maps é, µ, ×, – …); Unicode Latin Modern under XeLaTeX / LuaLaTeX. */
const FONTS = ['\\usepackage{iftex}', '\\ifPDFTeX\\usepackage[T1]{fontenc}\\else\\usepackage{fontspec}\\fi'];

/* ---------- table ---------- */

/** Raw value as in the CSV export; non-integers keep 6 significant digits so columns stay readable. */
function texValue(v: TableData['rows'][number][number]): string {
  if (v === null || v === undefined) return '';
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(Number(v.toPrecision(6)));
  return tex(String(v));
}

/** Bold header; one longer than 10 characters breaks onto two lines at the space nearest its middle. */
function headCell(text: string, align: 'l' | 'r'): string {
  const words = text.split(' ');
  if (text.length <= 10 || words.length < 2) return `\\textbf{${tex(text)}}`;
  const half = (k: number) => Math.abs(words.slice(0, k).join(' ').length - words.slice(k).join(' ').length);
  const k = words.slice(1).reduce((best, _, i) => (half(i + 1) < half(best) ? i + 1 : best), 1);
  const line = (ws: string[]) => `\\textbf{${tex(ws.join(' '))}}`;
  return `\\begin{tabular}[b]{@{}${align}@{}}${line(words.slice(0, k))}\\\\${line(words.slice(k))}\\end{tabular}`;
}

export function toTexTable(table: TableData, title: string, source: string): string {
  const numeric = table.columns.map((_, j) =>
    table.rows.every((r) => r[j] === null || r[j] === undefined || typeof r[j] === 'number'),
  );
  const wide = table.columns.length > 6;
  // A text column with long values wraps in a fixed width instead of widening the table.
  const long = table.columns.map(
    (_, j) => !numeric[j] && table.rows.some((r) => String(r[j] ?? '').length > 24),
  );
  const spec = numeric
    .map((n, j) => (n ? 'r' : long[j] ? '>{\\raggedright\\arraybackslash}p{4cm}' : 'l'))
    .join('');
  const row = (cells: string[]) => `${cells.join(' & ')} \\\\`;
  return [
    ...header(title, source, 'Data table'),
    '% Raw values as in the CSV export; non-integers rounded to 6 significant digits.',
    '\\documentclass{article}',
    ...FONTS,
    `\\usepackage[margin=1.5cm${wide ? ',landscape' : ''}]{geometry}`,
    '\\usepackage{array,booktabs,longtable}',
    '\\begin{document}',
    `\\section*{${tex(title)}}`,
    wide ? '\\footnotesize\\setlength{\\tabcolsep}{4pt}' : '\\small',
    `\\begin{longtable}{${spec}}`,
    '\\toprule',
    row(table.columns.map((c, j) => headCell(c, numeric[j] ? 'r' : 'l'))),
    '\\midrule',
    '\\endhead',
    '\\bottomrule',
    '\\endfoot',
    ...table.rows.map((r) => row(r.map(texValue))),
    '\\end{longtable}',
    '\\end{document}',
    '',
  ].join('\n');
}

export function downloadTexTable(table: TableData, title: string, source: string, fileName: string): void {
  download(
    new Blob([toTexTable(table, title, source)], { type: 'application/x-tex;charset=utf-8' }),
    fileName,
  );
}

/* ---------- chart ---------- */

type Num = number | null;

export interface PlotAxis {
  label: string;
  log?: boolean;
  /** The app's tick formatter: gives the unit written in the axis label and the text of value labels. */
  format: (v: number) => string;
}

export interface PlotLegendEntry {
  label: string;
  color: string;
  shape?: Shape;
  hollow?: boolean;
}

/** What a chart shows, in data terms; each chart component builds one and hands it to its frame. */
export type PlotSpec =
  | {
      kind: 'bar';
      horizontal: boolean;
      stacked: boolean;
      baseline?: number;
      showValues: boolean;
      categories: { label: string; color?: string }[];
      series: { label: string; color: string; values: Num[] }[];
      value: PlotAxis;
    }
  | { kind: 'box'; groups: { label: string; color: string; values: number[] }[]; value: PlotAxis }
  | {
      kind: 'histogram';
      bins: { x0: number; x1: number; count: number }[];
      color: string;
      x: PlotAxis;
      y: PlotAxis;
    }
  | {
      kind: 'scatter';
      points: { x: number; y: number; color: string; shape?: Shape; hollow?: boolean; label?: string }[];
      legend: PlotLegendEntry[];
      diagonal: boolean;
      zero: boolean;
      x: PlotAxis;
      y: PlotAxis;
    }
  | {
      kind: 'line';
      series: { label: string; color: string; shape?: Shape; points: { x: number; y: Num }[] }[];
      xTicks?: { value: number; label: string }[];
      x: PlotAxis;
      y: PlotAxis;
    }
  | {
      kind: 'heatmap';
      rows: string[];
      columns: string[];
      values: Num[][];
      log: boolean;
      format: (v: number) => string;
      columnLabel: string;
      legendLabel: string;
    };

const MARK: Record<Shape, string> = {
  circle: '*',
  square: 'square*',
  triangle: 'triangle*',
  diamond: 'diamond*',
  cross: 'x',
  star: 'star*',
  wye: '|',
  plus: '+',
  pentagon: 'pentagon*',
  hexagon: 'asterisk',
  triangleDown: 'triangle*, every mark/.append style={rotate=180}',
};

const num = (v: number): string => String(v);
const list = (vs: number[]): string => `{${vs.map(num).join(',')}}`;
const labels = (ls: string[]): string => `{${ls.map((l) => `{${tex(l)}}`).join(',')}}`;
const coords = (pts: [number, number | string][]): string =>
  `coordinates {${pts.map(([x, y]) => `(${num(x)},${y})`).join(' ')}}`;
const usable = (v: Num, log = false): v is number => v !== null && Number.isFinite(v) && (!log || v > 0);

/**
 * Unit of an axis, read from the app formatter's text for 1 ("1 s", "1 B", "1 o", "1.00 %").
 * shortcut: inferred from the formatter output; add an explicit `unit` to PlotAxis if a chart needs another one.
 */
export function unitOf(format: (v: number) => string): string | undefined {
  return format(1).match(/^[\d.,]+\s+(s|B|o|%)$/u)?.[1];
}

/** Axis title with its unit in parentheses (scientific style: plain numbers on the ticks, unit in the label). */
const withUnit = (label: string, format: (v: number) => string): string => {
  const unit = unitOf(format);
  return unit && !label.includes(`(${unit})`) ? `${label} (${unit})` : label;
};

/** Limits (rounded by the app's scale helper), mode and title of a numeric axis; pgfplots draws its own ticks. */
function numericAxis(
  axis: 'x' | 'y',
  a: PlotAxis,
  values: number[],
  opts: { zero?: boolean; extra?: number[]; widen?: [number, number]; inset?: boolean } = {},
): string[] {
  const log = !!a.log;
  let [lo, hi] = extent([...values, ...(opts.extra ?? [])], log);
  if (opts.zero && !log) lo = Math.min(0, lo);
  if (opts.widen) [lo, hi] = [lo * opts.widen[0], hi * opts.widen[1]];
  if (lo === hi) [lo, hi] = log ? [lo / 10, hi * 10] : [lo - 1, hi + 1];
  let [min, max] = numScale([lo, hi], [0, 1], log).domain();
  // Like the app's inset: 4 % of room on each side so marks at the extremes stay off the axes.
  if (opts.inset)
    [min, max] = log
      ? [min / (max / min) ** 0.04, max * (max / min) ** 0.04]
      : [min - 0.04 * (max - min), max + 0.04 * (max - min)];
  return [
    ...(log ? [`${axis}mode=log`] : []),
    `${axis}min=${num(min)}`,
    `${axis}max=${num(max)}`,
    `${axis}label={${tex(withUnit(a.label, a.format))}}`,
  ];
}

/** Named colours of one document: \definecolor lines and the name of each hex colour. */
function palette() {
  const names = new Map<string, string>();
  const name = (hex: string): string => {
    const h = /^#[0-9a-f]{6}$/i.test(hex) ? hex.toUpperCase() : INK_2.toUpperCase();
    if (!names.has(h)) names.set(h, `kv${names.size}`);
    return names.get(h) as string;
  };
  const defs = () => [...names].map(([h, n]) => `\\definecolor{${n}}{HTML}{${h.slice(1)}}`);
  return { name, defs };
}

const rgbOf = (css: string): [number, number, number] => {
  const m = css.match(/\d+/g) ?? ['0', '0', '0'];
  return [Number(m[0]), Number(m[1]), Number(m[2])];
};

/** Deterministic horizontal jitter in [-0.5, 0.5], the same as the on-screen strip. */
const jitter = (i: number): number => ((i * 9301 + 49297) % 233280) / 233280 - 0.5;

interface Drawing {
  options: string[];
  body: string[];
  statistics?: boolean;
}

function draw(spec: PlotSpec, c: (hex: string) => string): Drawing {
  switch (spec.kind) {
    case 'bar': {
      const { horizontal: hz, stacked, categories, series, value } = spec;
      const v = hz ? 'x' : 'y';
      const k = hz ? 'y' : 'x';
      const all = series.flatMap((s) => s.values).filter((x): x is number => usable(x, value.log));
      const totals = categories.map((_, i) => series.reduce((sum, s) => sum + (s.values[i] ?? 0), 0));
      const log = !!value.log;
      const base = spec.baseline;
      const valueAxis = stacked
        ? numericAxis(v, value, totals, { zero: true })
        : numericAxis(v, value, all, {
            zero: !log,
            extra: base !== undefined ? [base] : [],
            widen: log ? (base !== undefined ? [1 / 1.5, 1.5] : [0.5, 1]) : undefined,
          });
      const perGroup = stacked ? 1 : series.length;
      const options = [
        stacked ? `${hz ? 'xbar' : 'ybar'} stacked` : hz ? 'xbar' : 'ybar',
        `bar width=${Math.max(4, Math.min(hz ? 9 : 14, Math.round(160 / (categories.length * perGroup))))}pt`,
        `${k}tick=${list(categories.map((_, i) => i))}`,
        `${k}ticklabels=${labels(categories.map((x) => x.label))}`,
        `enlarge ${k} limits=0.15`,
        `major ${k} tick style={draw=none}`,
        ...(hz
          ? [
              'y dir=reverse',
              // The category names sit outside the width pgfplots sizes, so leave them room within the line.
              'width=0.88\\linewidth',
              `height=${Math.max(4, categories.length * perGroup * 0.55 + 1.5).toFixed(1)}cm`,
            ]
          : []),
        ...valueAxis,
        ...(log ? [`log origin=${base === 1 ? '0' : 'infty'}`] : []),
      ];
      const point = (i: number, val: number): [number, number] => (hz ? [val, i] : [i, val]);
      const meta = (val: number) => (spec.showValues && !stacked ? ` [{${tex(value.format(val))}}]` : '');
      // Value labels sit beyond the bar end: right of (above) a bar, left of (below) one that goes under the baseline.
      const below = (val: number) => val < (base ?? 0);
      const valueNodes = (val: number) =>
        spec.showValues && !stacked
          ? `, nodes near coords, point meta=explicit symbolic, every node near coord/.append style={font=\\footnotesize, anchor=${hz ? (below(val) ? 'east' : 'west') : below(val) ? 'north' : 'south'}}`
          : '';
      const plot = (opts: string, pts: [number, number][], metas: string[], anchorValue = 1) =>
        `\\addplot[${opts}${valueNodes(anchorValue)}] coordinates {${pts.map(([x, y], j) => `(${num(x)},${num(y)})${metas[j]}`).join(' ')}};`;
      const body: string[] = [];
      if (series.length === 1) {
        // One bar per category, each in its category colour (or the series colour).
        series[0].values.forEach((val, i) => {
          if (!usable(val, log)) return;
          body.push(
            plot(
              `fill=${c(categories[i].color ?? series[0].color)}, draw=none, bar shift=0pt, forget plot`,
              [point(i, val)],
              [meta(val)],
              val,
            ),
          );
        });
      } else {
        for (const s of series) {
          const idx = s.values.map((_, i) => i).filter((i) => (stacked ? true : usable(s.values[i], log)));
          body.push(
            plot(
              `fill=${c(s.color)}, draw=none, area legend`,
              idx.map((i) => point(i, s.values[i] ?? 0)),
              idx.map((i) => meta(s.values[i] ?? 0)),
            ),
            `\\addlegendentry{${tex(s.label)}}`,
          );
        }
      }
      // The baseline (e.g. a ratio of 1) across the whole plot area.
      if (base !== undefined)
        body.push(
          hz
            ? `\\draw[gray] ({axis cs:${num(base)},0} |- {rel axis cs:0,0}) -- ({axis cs:${num(base)},0} |- {rel axis cs:0,1});`
            : `\\draw[gray] ({rel axis cs:0,0} |- {axis cs:0,${num(base)}}) -- ({rel axis cs:1,0} |- {axis cs:0,${num(base)}});`,
        );
      return { options, body };
    }
    case 'box': {
      const { groups, value } = spec;
      const log = !!value.log;
      const clean = groups.map((g) => ({ ...g, values: g.values.filter((x) => usable(x, log)) }));
      const options = [
        `xtick=${list(clean.map((_, i) => i + 1))}`,
        `xticklabels=${labels(clean.map((g) => g.label))}`,
        // Prepared box plots are horizontal unless told otherwise.
        'boxplot/draw direction=y',
        'xmin=0.4',
        `xmax=${clean.length + 0.6}`,
        'major x tick style={draw=none}',
        ...numericAxis(
          'y',
          value,
          clean.flatMap((g) => g.values),
          { zero: !log },
        ),
      ];
      const body = clean.flatMap((g, i) => {
        const s = boxStats(g.values);
        if (!s) return [];
        const col = c(g.color);
        return [
          `\\addplot[only marks, mark=*, mark size=0.8pt, color=${col}, opacity=0.45, forget plot] ${coords(g.values.map((y, j) => [i + 1 + jitter(j) * 0.4, num(y)]))};`,
          `\\addplot[boxplot prepared={draw position=${i + 1}, lower whisker=${num(s.low)}, lower quartile=${num(s.q1)}, median=${num(s.median)}, upper quartile=${num(s.q3)}, upper whisker=${num(s.high)}, box extend=0.5}, draw=${col}, fill=${col}, fill opacity=0.2, solid, forget plot] coordinates {};`,
        ];
      });
      return { options, body, statistics: true };
    }
    case 'histogram': {
      const { bins, color, x, y } = spec;
      const options = [
        ...numericAxis('x', x, [bins[0]?.x0 ?? 0, bins[bins.length - 1]?.x1 ?? 1]),
        ...numericAxis(
          'y',
          y,
          bins.map((b) => b.count),
          { zero: true },
        ),
      ];
      const pts: [number, number | string][] = [
        ...bins.map((b): [number, number] => [b.x0, b.count]),
        [bins[bins.length - 1]?.x1 ?? 0, 0],
      ];
      return {
        options,
        body: [
          `\\addplot[ybar interval, fill=${c(color)}, draw=white] ${coords(pts.map(([px, py]) => [px, num(Number(py))]))};`,
        ],
      };
    }
    case 'scatter': {
      const { points, x, y } = spec;
      const pts = points.filter((p) => usable(p.x, x.log) && usable(p.y, y.log));
      let xs = pts.map((p) => p.x);
      let ys = pts.map((p) => p.y);
      if (spec.diagonal) xs = ys = [...xs, ...ys];
      const xAxis = numericAxis('x', x, xs, { zero: spec.zero, inset: true });
      const yAxis = numericAxis('y', y, ys, { zero: spec.zero, inset: true });
      const options = [...xAxis, ...yAxis];
      // One \addplot per marker style; a style named in the chart legend gets a legend entry.
      const groups = new Map<string, typeof pts>();
      for (const p of pts) {
        const key = `${p.color}|${p.shape ?? 'circle'}|${!!p.hollow}`;
        groups.set(key, [...(groups.get(key) ?? []), p]);
      }
      const body: string[] = [];
      if (spec.diagonal && pts.length) {
        const lo = Math.max(Math.min(...xs), Math.min(...ys));
        const hi = Math.min(Math.max(...xs), Math.max(...ys));
        if (hi > lo)
          body.push(
            `\\addplot[gray, forget plot] coordinates {(${num(lo)},${num(lo)}) (${num(hi)},${num(hi)})};`,
          );
      }
      for (const group of groups.values()) {
        const p0 = group[0];
        const col = c(p0.color);
        const entry = spec.legend.find(
          (l) =>
            l.color === p0.color &&
            !!l.hollow === !!p0.hollow &&
            (!l.shape || l.shape === (p0.shape ?? 'circle')),
        );
        body.push(
          `\\addplot[only marks, mark=${MARK[p0.shape ?? 'circle']}, mark size=1.5pt, color=${col}, mark options={fill=${p0.hollow ? 'white' : col}}${entry ? '' : ', forget plot'}] ${coords(group.map((p) => [p.x, num(p.y)]))};`,
          ...(entry ? [`\\addlegendentry{${tex(entry.label)}}`] : []),
        );
      }
      // Direct labels. Points close together (same y, x within a factor 2 on a log axis or 10 % of the range
      // otherwise) stack their labels one line apart above the points, so no label covers a neighbouring mark.
      const span = Math.max(...xs) - Math.min(...xs) || 1;
      const near = (a: (typeof pts)[number], b: (typeof pts)[number]) =>
        a.y === b.y &&
        (x.log ? Math.max(a.x, b.x) / Math.min(a.x, b.x) < 2 : Math.abs(a.x - b.x) < 0.1 * span);
      const labelled = pts.filter((p) => p.label);
      labelled.forEach((p) => {
        // Upwards: the points of a gap chart sit on the x axis, and its tick labels are below.
        const cluster = labelled.filter((q) => near(p, q));
        // In the upper half the stack goes down instead, so it stays inside the frame.
        const down = p.y > (Math.min(...ys) + Math.max(...ys)) / 2;
        const shift = cluster.length > 1 ? (cluster.indexOf(p) + 1) * (down ? -11 : 11) : 0;
        body.push(
          `\\node[anchor=west, font=\\footnotesize, xshift=2pt, yshift=${shift}pt] at (axis cs:${num(p.x)},${num(p.y)}) {${tex(p.label ?? '')}};`,
        );
      });
      return { options, body };
    }
    case 'line': {
      const { series, x, y, xTicks } = spec;
      const ys = series.flatMap((s) => s.points.map((p) => p.y)).filter((v): v is number => usable(v, y.log));
      const xs = series.flatMap((s) => s.points.map((p) => p.x));
      const options = [
        ...(xTicks
          ? [
              `xmin=${num(Math.min(...xs))}`,
              `xmax=${num(Math.max(...xs))}`,
              `xtick=${list(xTicks.map((t) => t.value))}`,
              `xticklabels=${labels(xTicks.map((t) => t.label))}`,
              `xlabel={${tex(x.label)}}`,
              // Keep the end markers whole.
              'enlarge x limits=0.04',
            ]
          : numericAxis('x', x, xs)),
        ...numericAxis('y', y, ys, { zero: !y.log }),
        'unbounded coords=jump',
      ];
      const body = series.flatMap((s) => [
        `\\addplot[color=${c(s.color)}, semithick, mark=${MARK[s.shape ?? 'circle']}, mark size=1.5pt, mark options={fill=${c(s.color)}}] ${coords(s.points.map((p) => [p.x, usable(p.y, y.log) ? num(p.y) : 'nan']))};`,
        ...(series.length > 1 ? [`\\addlegendentry{${tex(s.label)}}`] : []),
      ]);
      return { options, body };
    }
    case 'heatmap': {
      const { rows, columns, values } = spec;
      const flat = values.flat().filter((v): v is number => usable(v, spec.log));
      const lo = flat.length ? Math.min(...flat) : 0;
      const hi = flat.length ? Math.max(...flat) : 1;
      const color =
        spec.log && lo > 0 && hi > lo
          ? scaleLog<string>().domain([lo, hi]).range(SEQUENTIAL).clamp(true)
          : scaleLinear<string>()
              .domain([lo, hi > lo ? hi : lo + 1])
              .range(SEQUENTIAL)
              .clamp(true);
      const fill = (v: Num): string => {
        if (!usable(v, spec.log)) return c(EMPTY_CELL);
        const [r, g, b] = rgbOf(color(v));
        return `{rgb,255:red,${r};green,${g};blue,${b}}`;
      };
      const step = Math.max(1, Math.ceil(columns.length / 20));
      const shown = columns.map((_, i) => i).filter((i) => i % step === 0);
      // Colour bar on the same ramp as the cells; on a log scale it is drawn over log10 of the value.
      const hexRgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',');
      const logScale = spec.log && lo > 0 && hi > lo;
      const [m0, m1] = logScale ? [Math.log10(lo), Math.log10(hi)] : [lo, hi > lo ? hi : lo + 1];
      const decades = Array.from({ length: Math.floor(m1) - Math.ceil(m0) + 1 }, (_, i) => Math.ceil(m0) + i);
      const barTicks = !logScale
        ? ''
        : decades.length
          ? `, ytick=${list(decades)}, yticklabels={${decades.map((k) => `{$10^{${k}}$}`).join(',')}}`
          : `, ytick={${num(m0)},${num(m1)}}, yticklabels={{${tex(spec.format(lo))}},{${tex(spec.format(hi))}}}`;
      const options = [
        // Plot area only (scale only axis): leaves the line's remaining width to row labels and the colour bar.
        'width=0.65\\linewidth',
        `height=${(rows.length * 0.55 + 0.5).toFixed(1)}cm`,
        'scale only axis',
        `colormap={knapview}{rgb255=(${hexRgb(SEQUENTIAL[0])}) rgb255=(${hexRgb(SEQUENTIAL[1])})}`,
        'colorbar',
        `point meta min=${num(m0)}`,
        `point meta max=${num(m1)}`,
        `colorbar style={ylabel={${tex(withUnit(spec.legendLabel, spec.format))}}, tick label style={font=\\footnotesize}, label style={font=\\small}${barTicks}}`,
        `xmin=-0.5`,
        `xmax=${columns.length - 0.5}`,
        `ymin=-0.5`,
        `ymax=${rows.length - 0.5}`,
        'y dir=reverse',
        'enlargelimits=false',
        'axis on top',
        'tick style={draw=none}',
        `ytick=${list(rows.map((_, i) => i))}`,
        `yticklabels=${labels(rows)}`,
        `xtick=${list(shown)}`,
        `xticklabels=${labels(shown.map((i) => columns[i]))}`,
        `xlabel={${tex(spec.columnLabel)}}`,
      ];
      const body = [
        '\\addplot[draw=none, forget plot] coordinates {(0,0)};',
        ...rows.flatMap((_, r) =>
          columns.map(
            (_, k) =>
              `\\fill[fill=${fill(values[r]?.[k] ?? null)}] (axis cs:${k - 0.5},${r - 0.5}) rectangle (axis cs:${k + 0.5},${r + 0.5});`,
          ),
        ),
      ];
      return { options, body };
    }
  }
}

/** Formatters of a plot, used to tell its locale (decimal comma) apart. */
const formatsOf = (spec: PlotSpec): ((v: number) => string)[] =>
  spec.kind === 'heatmap'
    ? [spec.format]
    : spec.kind === 'bar' || spec.kind === 'box'
      ? [spec.value.format]
      : [spec.x.format, spec.y.format];

/**
 * Scientific-article figure: the chart in a `figure` environment of an `article`, sized to the text width,
 * with the title as caption below it (no title inside the plot), a boxed axis with inward ticks and no grid,
 * units in the axis titles, the legend in one row above the plot, and the document's serif font.
 */
export function toPgfplots(spec: PlotSpec, title: string, source: string, label = 'fig:chart'): string {
  const colours = palette();
  const d = draw(spec, colours.name);
  const entries = d.body.filter((l) => l.startsWith('\\addlegendentry')).length;
  const comma = formatsOf(spec).some((f) => f(1.5).includes(','));
  const options = [
    'width=\\linewidth',
    'height=0.6\\linewidth',
    'tick align=inside',
    'tick label style={font=\\footnotesize}',
    'label style={font=\\small}',
    `legend style={font=\\footnotesize, draw=none, fill=none, at={(0.5,1.02)}, anchor=south, legend columns=${entries <= 5 ? -1 : 3}, /tikz/every even column/.append style={column sep=0.8em}}`,
    'legend cell align=left',
    'clip mode=individual',
    ...d.options,
  ];
  const caption = `${tex(title)}${/[.!?]$/.test(title) ? '' : '.'}`;
  return [
    ...header(title, source, 'pgfplots figure'),
    '% The figure environment can be copied into an article that loads pgfplots (and the colours below).',
    '\\documentclass{article}',
    ...FONTS,
    '\\usepackage{pgfplots}',
    ...(d.statistics ? ['\\usepgfplotslibrary{statistics}'] : []),
    '\\pgfplotsset{compat=1.18}',
    // SI style: thin-space thousands separator; decimal comma for a French export.
    `\\pgfkeys{/pgf/number format/.cd, 1000 sep={\\,}${comma ? ', use comma' : ''}}`,
    ...colours.defs(),
    '\\begin{document}',
    '\\begin{figure}[htbp]',
    '  \\centering',
    '  \\begin{tikzpicture}',
    `  \\begin{axis}[\n    ${options.join(',\n    ')},\n  ]`,
    ...d.body.map((l) => `  ${l}`),
    '  \\end{axis}',
    '  \\end{tikzpicture}',
    `  \\caption{${caption}}`,
    `  \\label{${label}}`,
    '\\end{figure}',
    '\\end{document}',
    '',
  ].join('\n');
}

export function downloadPgfplots(
  spec: PlotSpec,
  title: string,
  source: string,
  label: string,
  fileName: string,
): void {
  download(
    new Blob([toPgfplots(spec, title, source, label)], { type: 'application/x-tex;charset=utf-8' }),
    fileName,
  );
}
