'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { downloadCsv, exportBaseName, type TableData } from '@/export/csv';
import { downloadPng } from '@/export/png';
import { downloadSvg } from '@/export/svg';
import { ChipTitles } from '@/charts/frame';
import { AlgoChip, FamilyChip } from '@/components/bits';
import { algoShort, familyShort } from '@/domain/colors';
import { algoLabel } from '@/domain/selectors';
import { Icon } from '@/components/Icon';
import { docHref, widgetDoc } from '@/docs/widgets';
import { useT } from '@/i18n/useT';
import { Link } from '@/lib/nav';
import { useRuns } from '@/state/RunsProvider';

interface WidgetCardProps {
  /** Widget id of the specification, e.g. "W-12"; also used in export file names. */
  id: string;
  title: ReactNode;
  subtitle?: ReactNode;
  /** chart: SVG/PNG export and a data-table view (X-5, X-8); table / plain: CSV only. */
  kind?: 'chart' | 'table' | 'plain';
  /** The numbers behind the widget: text alternative of a chart and content of the CSV export. */
  data?: TableData;
  /** Offer a log / linear toggle (X-3); the body is then a function of the current choice. */
  logToggle?: boolean;
  /** Prefix of export file names when the widget is not about the active run (compare page). */
  exportProject?: string;
  className?: string;
  children: ReactNode | ((options: { log: boolean }) => ReactNode);
}

const button =
  'inline-flex h-8 items-center rounded-md border border-border bg-background px-3 text-sm font-medium text-foreground hover:bg-accent';

const iconButton = 'inline-flex size-8 items-center justify-center rounded-md border border-border bg-background text-foreground hover:bg-accent';

export function WidgetCard({ id, title, subtitle, kind = 'chart', data, logToggle = false, exportProject, className = '', children }: WidgetCardProps) {
  const { t, family } = useT();
  const { active } = useRuns();
  const body = useRef<HTMLDivElement>(null);
  const [log, setLog] = useState(true);
  const [showData, setShowData] = useState(false);

  // A card rendered after the page loaded (runs restored from IndexedDB) misses the browser's own #anchor scroll.
  useEffect(() => {
    if (window.location.hash === `#${id}-title`) document.getElementById(`${id}-title`)?.scrollIntoView();
  }, [id]);

  const algos = new Set([...(active?.run.algorithms ?? []), ...Object.keys(active?.run.summary.algorithms ?? {})]);
  const fams = new Set(active?.run.instances.map((i) => i.family) ?? []);
  /** Hover text of the chart chips: short name → full algorithm or family name. */
  const chipTitles = new Map<string, string>([
    ...[...algos].map((a): [string, string] => [algoShort(a), active ? algoLabel(active.run, a) : a]),
    ...[...fams].map((f): [string, string] => [familyShort(f), family(f)]),
  ]);
  /** In the data table, every word that is an algorithm or family id ("bnb (s)", "Gap qubo", "uncorrelated") shows as a chip; the CSV keeps the raw text. */
  const withChip = (text: string): ReactNode => {
    const parts = text.split(/(\s+)/);
    const chip = (p: string, i: number) => (algos.has(p) ? <AlgoChip key={i} id={p} /> : fams.has(p) ? <FamilyChip key={i} id={p} /> : p);
    return parts.some((p) => algos.has(p) || fams.has(p)) ? parts.map(chip) : text;
  };

  const base = exportBaseName(exportProject ?? active?.run.project ?? 'run', exportProject ? '' : (active?.run.created ?? ''), id);
  const charts = (): SVGSVGElement[] => Array.from(body.current?.querySelectorAll<SVGSVGElement>('svg[data-chart]') ?? []);
  const name = (i: number, n: number, ext: string) => `${base}${n > 1 ? `-${i + 1}` : ''}.${ext}`;

  const exportSvg = () => {
    const list = charts();
    list.forEach((svg, i) => downloadSvg(svg, name(i, list.length, 'svg')));
  };
  const exportPng = () => {
    const list = charts();
    list.forEach((svg, i) => void downloadPng(svg, name(i, list.length, 'png')));
  };

  return (
    <section aria-labelledby={`${id}-title`} className={`rounded-xl border border-border bg-card p-6 shadow-sm ${className}`}>
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={`${id}-title`} className="scroll-mt-48 text-xl md:scroll-mt-28 font-semibold tracking-tight text-foreground">
            {title} <span className="ml-2 font-mono text-sm font-medium tracking-normal text-muted-foreground">{id}</span>
          </h2>
          {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          {widgetDoc(id) && (
            <Link href={docHref(id)} aria-label={t('card.docs', { id })} title={t('card.docs', { id })} className={iconButton}>
              <Icon name="info" size={16} />
            </Link>
          )}
          {logToggle && (
            <button type="button" className={button} aria-pressed={log} onClick={() => setLog((v) => !v)}>
              {log ? t('card.scaleLog') : t('card.scaleLinear')}
            </button>
          )}
          {kind === 'chart' && data && (
            <button type="button" className={button} aria-pressed={showData} onClick={() => setShowData((v) => !v)}>
              {showData ? t('card.hideData') : t('card.showData')}
            </button>
          )}
          {kind === 'chart' && (
            <>
              <button type="button" className={button} onClick={exportSvg}>
                SVG
              </button>
              <button type="button" className={button} onClick={exportPng}>
                PNG
              </button>
            </>
          )}
          {data && (
            <button type="button" className={button} onClick={() => downloadCsv(data, `${base}.csv`)}>
              CSV
            </button>
          )}
        </div>
      </header>
      <div ref={body}>
        <ChipTitles.Provider value={chipTitles}>{typeof children === 'function' ? children({ log }) : children}</ChipTitles.Provider>
      </div>
      {kind === 'chart' && data && showData && (
        <div className="mt-3 max-h-72 overflow-auto rounded-md border border-border">
          <table className="w-full border-collapse text-sm">
            <thead className="sticky top-0 bg-muted">
              <tr>
                {data.columns.map((c) => (
                  <th key={c} scope="col" className="border-b border-border px-2 py-1 text-left font-semibold text-foreground">
                    {withChip(c)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.rows.map((row, i) => (
                <tr key={i} className="odd:bg-background">
                  {row.map((v, j) => (
                    <td key={j} className="border-b border-border px-2 py-1 text-muted-foreground tabular-nums">
                      {v === null || v === undefined ? '' : withChip(String(v))}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
