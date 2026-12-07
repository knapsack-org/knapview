import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BarChart } from '@/charts/BarChart';
import { BoxPlot } from '@/charts/BoxPlot';
import { Heatmap } from '@/charts/Heatmap';
import { Histogram } from '@/charts/Histogram';
import { LineChart } from '@/charts/LineChart';
import { ScatterChart } from '@/charts/ScatterChart';
import { axisTicks, barPath, extent, numScale } from '@/charts/frame';

const count = (html: string, needle: string) => html.split(needle).length - 1;
const stat = { n: 'n', min: 'min', q1: 'q1', median: 'median', q3: 'q3', max: 'max' };
const fmt = (v: number) => String(v);

describe('scales and shapes (D3 computes)', () => {
  it('log scales never get a non-positive bound', () => {
    const s = numScale([0, 100], [0, 200], true);
    expect(s.domain()[0]).toBeGreaterThan(0);
    expect(axisTicks(s, true)).toEqual([10, 100]);
  });

  it('linear scales survive a degenerate domain', () => {
    const s = numScale([5, 5], [0, 100], false);
    expect(s.domain()[1]).toBeGreaterThan(s.domain()[0]);
  });

  it('extent keeps positive values only for log scales', () => {
    expect(extent([0, -1, 2, 8], true)).toEqual([2, 8]);
    expect(extent([], false)).toEqual([0, 1]);
  });

  it('bar paths round the data end only', () => {
    expect(barPath(0, 0, 10, 20, 'none')).toBe('M0,0h10v20h-10Z');
    expect(barPath(0, 0, 10, 20, 'top')).toContain('Q');
  });
});

describe('chart components (React renders the SVG)', () => {
  it('BarChart: one bar per category and series, with a legend for several series', () => {
    const html = renderToStaticMarkup(
      <BarChart
        categories={[
          { key: 'a', label: 'Family A' },
          { key: 'b', label: 'Family B' },
        ]}
        series={[
          { key: 'x', label: 'dp', color: '#111111' },
          { key: 'y', label: 'bnb', color: '#222222' },
        ]}
        value={(c, s) => (c === 'a' ? 1 : 2) * (s === 'x' ? 1 : 3)}
        axisLabel="Value"
        format={fmt}
        ariaLabel="bars"
        noData="none"
      />,
    );
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="bars"');
    expect(count(html, 'fill="#111111"')).toBe(3); // 2 bars + 1 legend mark
    expect(count(html, 'fill="#222222"')).toBe(3);
    expect(html).toContain('Family A');
  });

  it('BarChart: skips null values and shows the empty state without data', () => {
    const html = renderToStaticMarkup(
      <BarChart
        categories={[{ key: 'a', label: 'A' }]}
        series={[{ key: 'x', label: 'x', color: '#111111' }]}
        value={() => null}
        axisLabel="v"
        format={fmt}
        ariaLabel="empty"
        noData="No data here"
      />,
    );
    expect(html).toContain('No data here');
    expect(count(html, 'fill="#111111"')).toBe(0);
  });

  it('BarChart: a log axis drops non-positive values', () => {
    const html = renderToStaticMarkup(
      <BarChart
        categories={[
          { key: 'a', label: 'A', color: '#333333' },
          { key: 'b', label: 'B', color: '#444444' },
        ]}
        series={[{ key: 'x', label: 'x', color: '#000000' }]}
        value={(c) => (c === 'a' ? 0 : 5)}
        log
        horizontal
        axisLabel="v"
        format={fmt}
        ariaLabel="log"
        noData="none"
      />,
    );
    expect(count(html, 'fill="#333333"')).toBe(0);
    expect(count(html, 'fill="#444444"')).toBe(1);
  });

  it('BoxPlot: one box per group', () => {
    const html = renderToStaticMarkup(
      <BoxPlot
        groups={[
          { key: 'a', label: 'dp', color: '#123456', values: [1, 2, 3, 4, 5] },
          { key: 'b', label: 'qubo_octave', color: '#654321', values: [2, 4, 6, 8] },
        ]}
        axisLabel="Time"
        format={fmt}
        ariaLabel="boxes"
        noData="none"
        statLabels={stat}
      />,
    );
    expect(count(html, 'stroke="#123456"')).toBe(1);
    expect(count(html, 'stroke="#654321"')).toBe(1);
    expect(count(html, '<circle')).toBe(9); // strip of raw points
  });

  it('Histogram: bins hold every value', () => {
    const html = renderToStaticMarkup(
      <Histogram
        values={[1, 1, 2, 3, 5, 8, 13]}
        color="#abcdef"
        xLabel="n"
        yLabel="count"
        format={fmt}
        ariaLabel="hist"
        noData="none"
      />,
    );
    expect(count(html, 'fill="#abcdef"')).toBeGreaterThan(1);
  });

  it('ScatterChart: one marker per usable point, diagonal on request', () => {
    const html = renderToStaticMarkup(
      <ScatterChart
        points={[
          { key: '1', x: 1, y: 2, color: '#0a0a0a', tip: ['p1'] },
          { key: '2', x: 3, y: 1, color: '#0a0a0a', tip: ['p2'] },
          { key: '3', x: null, y: 1, color: '#0a0a0a', tip: ['p3'] },
        ]}
        xLabel="x"
        yLabel="y"
        xFormat={fmt}
        yFormat={fmt}
        diagonal
        ariaLabel="scatter"
        noData="none"
      />,
    );
    expect(count(html, 'fill="#0a0a0a"')).toBe(2);
    expect(count(html, 'fill="transparent"')).toBe(2); // enlarged hit targets
  });

  it('ScatterChart: direct labels of coinciding points get distinct rows inside the plot (W-31)', () => {
    const html = renderToStaticMarkup(
      <ScatterChart
        points={['A', 'B', 'C'].map((label, i) => ({
          key: label,
          x: 1 + i * 1e-6,
          y: 0,
          color: '#0a0a0a',
          tip: [label],
          label,
        }))}
        xLabel="x"
        yLabel="y"
        xFormat={fmt}
        yFormat={fmt}
        zero
        ariaLabel="scatter"
        noData="none"
      />,
    );
    const ys = ['A', 'B', 'C'].map((l) =>
      Number(new RegExp(`y="([\\d.-]+)"[^>]*>${l}</text>`).exec(html)?.[1]),
    );
    expect(new Set(ys).size).toBe(3);
    expect(Math.min(...ys)).toBeGreaterThan(0); // never pushed above the plot area
  });

  it('LineChart: one path per series and a legend', () => {
    const html = renderToStaticMarkup(
      <LineChart
        series={[
          {
            key: 'a',
            label: 'dp',
            color: '#aa0000',
            points: [
              { x: 1, y: 1, tip: [] },
              { x: 2, y: 2, tip: [] },
            ],
          },
          {
            key: 'b',
            label: 'bnb',
            color: '#00aa00',
            points: [
              { x: 1, y: 3, tip: [] },
              { x: 2, y: null, tip: [] },
            ],
          },
        ]}
        xLabel="n"
        yLabel="t"
        xFormat={fmt}
        yFormat={fmt}
        ariaLabel="lines"
        noData="none"
      />,
    );
    expect(count(html, 'stroke="#aa0000"')).toBe(1);
    expect(count(html, 'stroke="#00aa00"')).toBe(1);
    expect(html).toContain('>dp<');
  });

  it('Heatmap: one cell per row and column', () => {
    const html = renderToStaticMarkup(
      <Heatmap
        rows={[
          { key: 'dp', label: 'dp' },
          { key: 'qubo_octave', label: 'qubo_octave' },
        ]}
        columns={[1, 2, 3].map((i) => ({ key: String(i), label: String(i) }))}
        value={(r, c) => (r === 'dp' ? 0 : Number(c))}
        format={fmt}
        columnAxisLabel="Instance"
        legendLabel="Gap"
        tipLines={() => []}
        ariaLabel="matrix"
        noData="none"
      />,
    );
    expect(count(html, 'height="24"')).toBe(6);
    expect(html).toContain('Instance');
  });
});
