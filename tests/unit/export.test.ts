import { describe, expect, it } from 'vitest';
import { makeFormat } from '@/domain/format';
import { tex, toPgfplots, toTexTable, unitOf, type PlotSpec } from '@/export/tex';
import { columnName, crc32, sheetXml, toXlsx } from '@/export/xlsx';

/** Entries of a zip with stored (uncompressed) files, each checked against its CRC. */
function unzip(bytes: Uint8Array): Map<string, string> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const out = new Map<string, string>();
  let at = 0;
  while (view.getUint32(at, true) === 0x04034b50) {
    expect(view.getUint16(at + 8, true)).toBe(0); // stored
    const crc = view.getUint32(at + 14, true);
    const size = view.getUint32(at + 18, true);
    const nameLength = view.getUint16(at + 26, true);
    const name = new TextDecoder().decode(bytes.subarray(at + 30, at + 30 + nameLength));
    const data = bytes.subarray(at + 30 + nameLength, at + 30 + nameLength + size);
    expect(crc32(data)).toBe(crc);
    out.set(name, new TextDecoder().decode(data));
    at += 30 + nameLength + size;
  }
  expect(view.getUint32(bytes.length - 22, true)).toBe(0x06054b50); // end of central directory
  expect(view.getUint16(bytes.length - 22 + 10, true)).toBe(out.size);
  return out;
}

/** Braces and brackets close in order, ignoring escaped braces. */
function balanced(s: string): boolean {
  const stack: string[] = [];
  for (const ch of s.replace(/\\[{}]/g, '')) {
    if (ch === '{' || ch === '[') stack.push(ch);
    else if (ch === '}' && stack.pop() !== '{') return false;
    else if (ch === ']' && stack.pop() !== '[') return false;
  }
  return stack.length === 0;
}

const table = {
  columns: ['Algorithm', 'Median time (s)', 'Exact'],
  rows: [
    ['dp', 0.00042025001312140375, true],
    ['a<b & c', 1485999, false],
    ['empty', null, undefined],
  ],
};

describe('Excel export', () => {
  it('names columns like a spreadsheet', () => {
    expect([0, 25, 26, 51, 701, 702].map(columnName)).toEqual(['A', 'Z', 'AA', 'AZ', 'ZZ', 'AAA']);
  });

  it('computes the standard CRC-32', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
  });

  it('writes numbers, booleans and escaped text in typed cells, with a frozen header', () => {
    const xml = sheetXml(table);
    expect(xml).toContain('<c r="B2"><v>0.00042025001312140375</v></c>');
    expect(xml).toContain('<c r="C2" t="b"><v>1</v></c>');
    expect(xml).toContain('<t xml:space="preserve">a&lt;b &amp; c</t>');
    expect(xml).toContain('<c r="B3"><v>1485999</v></c>');
    expect(xml).not.toContain('r="B4"'); // empty cells are omitted
    expect(xml).toContain('state="frozen"');
  });

  it('packs a valid workbook', () => {
    const files = unzip(toXlsx(table, 'W-30'));
    expect([...files.keys()]).toEqual([
      '[Content_Types].xml',
      '_rels/.rels',
      'xl/workbook.xml',
      'xl/_rels/workbook.xml.rels',
      'xl/worksheets/sheet1.xml',
    ]);
    expect(files.get('xl/workbook.xml')).toContain('name="W-30"');
  });
});

describe('LaTeX export', () => {
  it('escapes the special characters', () => {
    expect(tex('50 % of a_b & {c} ≠ $1')).toBe('50 \\% of a\\_b \\& \\{c\\} $\\neq$ \\$1');
    expect(tex('1 000')).toBe('1\\,000');
  });

  it('writes a booktabs table with right-aligned numeric columns', () => {
    const doc = toTexTable(table, 'Summary per algorithm', 'W-30');
    expect(doc).toContain('\\begin{longtable}{lrl}');
    expect(doc).toContain('dp & 0.00042025 & true \\\\');
    expect(doc).toContain('a<b \\& c & 1485999 & false \\\\');
    expect(doc).toContain('\\usepackage{array,booktabs,longtable}');
    expect(doc).toContain('\\begin{tabular}[b]{@{}r@{}}\\textbf{Median}\\\\\\textbf{time (s)}\\end{tabular}');
    expect(balanced(doc)).toBe(true);
  });

  const fmt = (v: number) => `${v} s`;
  const specs: PlotSpec[] = [
    {
      kind: 'bar',
      horizontal: true,
      stacked: false,
      baseline: 1,
      showValues: true,
      categories: [{ label: 'DP' }, { label: 'QUBO CHZ' }],
      series: [{ label: 'Ratio', color: '#5b67d6', values: [6.85, 0.12] }],
      value: { label: 'MATLAB / Python', log: true, format: (v) => `${v}` },
    },
    {
      kind: 'bar',
      horizontal: false,
      stacked: true,
      showValues: false,
      categories: [{ label: 'DP' }, { label: 'QUBO' }],
      series: [
        { label: 'Optimal', color: '#0b6e7f', values: [100, 44] },
        { label: 'Feasible, not optimal', color: '#8a5200', values: [0, 56] },
      ],
      value: { label: 'Instances', format: String },
    },
    {
      kind: 'box',
      groups: [{ label: 'QUBO', color: '#5b67d6', values: [0, 0.6, 1.9, 4.8] }],
      value: { label: 'Gap (%)', format: String },
    },
    {
      kind: 'histogram',
      bins: [
        { x0: 10, x1: 15, count: 13 },
        { x0: 15, x1: 20, count: 12 },
      ],
      color: '#64748b',
      x: { label: 'Items (n)', format: String },
      y: { label: 'Instances', format: String },
    },
    {
      kind: 'scatter',
      points: [
        { x: 0.0004, y: 0, color: '#5b67d6', label: 'DP' },
        { x: 0.23, y: 1.02, color: '#d1587c', shape: 'triangle', hollow: true },
      ],
      legend: [{ label: 'UC', color: '#5b67d6' }],
      diagonal: true,
      zero: true,
      x: { label: 'Median time', log: true, format: fmt },
      y: { label: 'Mean gap', format: String },
    },
    {
      kind: 'line',
      series: [
        {
          label: 'DP',
          color: '#5b67d6',
          points: [
            { x: 12, y: 0.0001 },
            { x: 17, y: null },
            { x: 22, y: 0.0003 },
          ],
        },
      ],
      xTicks: [{ value: 12, label: '10–14' }],
      x: { label: 'Items', format: String },
      y: { label: 'Median time', log: true, format: fmt },
    },
    {
      kind: 'heatmap',
      rows: ['DP', 'QUBO'],
      columns: ['1', '2'],
      values: [
        [0, null],
        [1.2, 4.8],
      ],
      log: false,
      format: (v) => `${v} %`,
      columnLabel: 'Instance',
      legendLabel: 'Gap (%)',
    },
  ];

  it.each(specs.map((s) => [s.kind, s] as const))(
    'writes an article figure with caption and label for a %s chart',
    (_, spec) => {
      const doc = toPgfplots(spec, 'Title with 50 %', 'W-xx, knapsack-benchmark-python', 'fig:w-xx');
      expect(doc).toMatch(/^% Title with 50 % \(W-xx/);
      expect(doc).toContain('\\documentclass{article}');
      expect(doc).toContain('\\begin{figure}[htbp]');
      expect(doc).toContain('\\caption{Title with 50 \\%.}\n  \\label{fig:w-xx}');
      expect(doc).not.toContain('title={'); // the title is the caption, not inside the plot
      expect(doc).not.toMatch(/grid|axis lines/);
      expect(doc.trimEnd().endsWith('\\end{document}')).toBe(true);
      expect(balanced(doc)).toBe(true);
      for (const name of doc.match(/kv\d+/g) ?? []) expect(doc).toContain(`\\definecolor{${name}}`);
    },
  );

  it('reads the unit from the app formatter', () => {
    const en = makeFormat('en');
    const fr = makeFormat('fr');
    expect(
      [en.dur, en.bytes, fr.bytes, (v: number) => en.pct(v), (v: number) => en.num(v)].map(unitOf),
    ).toEqual(['s', 'B', 'o', '%', undefined]);
  });

  it('puts units in the axis titles, the legend above the plot, and native ticks', () => {
    const doc = toPgfplots(specs[4], 't', 's');
    expect(doc).toContain('xmode=log');
    expect(doc).toContain('xlabel={Median time (s)}');
    expect(doc).toContain('ylabel={Mean gap}');
    expect(doc).not.toContain('xticklabels');
    expect(doc).toContain('at={(0.5,1.02)}, anchor=south');
    expect(doc).toContain('\\addlegendentry{UC}');
    expect(doc).toContain('1000 sep={\\,}}');
    expect(
      toPgfplots({ ...specs[3], x: { label: 'Écart', format: makeFormat('fr').dur } } as PlotSpec, 't', 's'),
    ).toContain(', use comma}');
    expect(toPgfplots(specs[6], 't', 's')).toContain('colorbar style={ylabel={Gap (\\%)}');
    expect(doc).toContain('yshift=0pt] at (axis cs:0.0004,0) {DP};'); // alone: no shift
    expect(toPgfplots(specs[2], 't', 's')).toContain('\\usepgfplotslibrary{statistics}');
    expect(toPgfplots(specs[5], 't', 's')).toContain('(17,nan)');
  });
});
