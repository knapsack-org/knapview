'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { downloadCsv, exportBaseName, type TableData } from '@/export/csv';
import { downloadPng } from '@/export/png';
import { downloadSvg } from '@/export/svg';
import { downloadPgfplots, downloadTexTable, type PlotSpec } from '@/export/tex';
import { downloadXlsx } from '@/export/xlsx';
import { ChipTitles, PlotSink, type PlotSinkValue } from '@/charts/frame';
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

/** Header buttons: muted until the card is hovered or focused, 40 px on touch screens, 32 px from md. */
const headerButton =
  'inline-flex size-10 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground group-hover/widget:text-foreground group-focus-within/widget:text-foreground aria-expanded:bg-accent aria-expanded:text-foreground md:size-8';
const menuItem =
  'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-foreground hover:bg-accent';
const menuHeading = 'px-2 pt-1.5 pb-1 text-xs font-medium tracking-wide text-muted-foreground uppercase';

/** The grid item holding the card: the card itself or the wrapper it shares with other cards in a grid cell. */
function gridItem(el: HTMLElement): HTMLElement | null {
  for (let node: HTMLElement | null = el; node?.parentElement; node = node.parentElement)
    if (getComputedStyle(node.parentElement).display === 'grid') return node;
  return null;
}

/** Make a grid item span its whole row, or give it back its own column. */
function spanRow(item: HTMLElement, on: boolean): void {
  item.style.gridColumn = on ? '1 / -1' : '';
}

/** Disclosure holding the widget's actions; closes on Escape (focus back on its button), a click outside, or a click on an item marked `data-close`. */
function ActionsMenu({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  const close = () => {
    setOpen(false);
    root.current?.querySelector('button')?.focus();
  };
  return (
    <div
      ref={root}
      className="relative"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) close();
      }}
    >
      <button
        type="button"
        className={headerButton}
        aria-label={label}
        title={label}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <Icon name="more" size={16} />
      </button>
      {open && (
        <div
          className="border-border bg-card absolute top-full right-0 z-30 mt-1 w-56 rounded-lg border p-1 shadow-md"
          onClick={(e) => {
            if ((e.target as Element).closest('[data-close]')) close();
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
}

export function WidgetCard({
  id,
  title,
  subtitle,
  kind = 'chart',
  data,
  logToggle = false,
  exportProject,
  className = '',
  children,
}: WidgetCardProps) {
  const { t, family } = useT();
  const { active } = useRuns();
  const body = useRef<HTMLDivElement>(null);
  const [log, setLog] = useState(true);
  const [showData, setShowData] = useState(false);
  // Plot descriptions of the charts in the body, keyed by the `data-plot-key` of their <svg> (LaTeX chart export).
  const plots = useRef(new Map<string, { spec: PlotSpec; title: string }>());
  const sink = useMemo<PlotSinkValue>(
    () => ({ put: (key, plot) => plots.current.set(key, plot), drop: (key) => plots.current.delete(key) }),
    [],
  );

  // Widen to the full row: a chart or table card in a two-column Grid; globals.css shows the button only there.
  const section = useRef<HTMLElement>(null);
  const [wide, setWide] = useState(false);
  const toggleWide = () => {
    const item = section.current && gridItem(section.current);
    if (!item) return;
    const span = (on: boolean) => spanRow(item, on);
    // A click during an animation replaces it (a cancelled animation does not run its end step).
    item.getAnimations().forEach((a) => a.cancel());
    const from = item.getBoundingClientRect().width;
    span(!wide);
    const to = item.getBoundingClientRect().width;
    // Shrinking keeps the full span while it animates, so the card never overlaps the widget that moves back beside it.
    if (wide) span(true);
    setWide(!wide);
    const done = () => span(!wide);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return done();
    item
      .animate([{ width: `${from}px` }, { width: `${to}px` }], {
        duration: 320,
        easing: 'cubic-bezier(0.2, 0, 0, 1)',
      })
      .finished.then(done, () => {});
  };

  // A card rendered after the page loaded (runs restored from IndexedDB) misses the browser's own #anchor scroll.
  useEffect(() => {
    if (window.location.hash === `#${id}-title`) document.getElementById(`${id}-title`)?.scrollIntoView();
  }, [id]);

  const algos = new Set([
    ...(active?.run.algorithms ?? []),
    ...Object.keys(active?.run.summary.algorithms ?? {}),
  ]);
  const fams = new Set(active?.run.instances.map((i) => i.family) ?? []);
  /** Hover text of the chart chips: short name → full algorithm or family name. */
  const chipTitles = new Map<string, string>([
    ...[...algos].map((a): [string, string] => [algoShort(a), active ? algoLabel(active.run, a) : a]),
    ...[...fams].map((f): [string, string] => [familyShort(f), family(f)]),
  ]);
  /** In the data table, every word that is an algorithm or family id ("bnb (s)", "Gap qubo", "uncorrelated") shows as a chip; the CSV keeps the raw text. */
  const withChip = (text: string): ReactNode => {
    const parts = text.split(/(\s+)/);
    const chip = (p: string, i: number) =>
      algos.has(p) ? <AlgoChip key={i} id={p} /> : fams.has(p) ? <FamilyChip key={i} id={p} /> : p;
    return parts.some((p) => algos.has(p) || fams.has(p)) ? parts.map(chip) : text;
  };

  const base = exportBaseName(
    exportProject ?? active?.run.project ?? 'run',
    exportProject ? '' : (active?.run.created ?? ''),
    id,
  );
  const charts = (): SVGSVGElement[] =>
    Array.from(body.current?.querySelectorAll<SVGSVGElement>('svg[data-chart]') ?? []);
  const name = (i: number, n: number, ext: string) => `${base}${n > 1 ? `-${i + 1}` : ''}.${ext}`;

  const exportSvg = () => {
    const list = charts();
    list.forEach((svg, i) => downloadSvg(svg, name(i, list.length, 'svg')));
  };
  const exportPng = () => {
    const list = charts();
    list.forEach((svg, i) => void downloadPng(svg, name(i, list.length, 'png')));
  };

  // W-02-matlab / W-02-python share the W-02 entry.
  const doc = widgetDoc(id.slice(0, 4));
  /** Plain-text title and origin written at the top of the LaTeX files. */
  const plainTitle = doc ? t(doc.title) : id;
  const source = [id, exportProject ?? active?.run.project, exportProject ? '' : active?.run.created]
    .filter(Boolean)
    .join(', ');
  const exportTexChart = () => {
    const list = charts().flatMap((svg) => plots.current.get(svg.dataset.plotKey ?? '') ?? []);
    list.forEach((p, i) =>
      downloadPgfplots(
        p.spec,
        p.title,
        source,
        `fig:${id.toLowerCase()}${list.length > 1 ? `-${i + 1}` : ''}`,
        `${base}${list.length > 1 ? `-${i + 1}` : ''}-chart.tex`,
      ),
    );
  };
  const canShowData = kind === 'chart' && !!data;
  const hasActions = logToggle || canShowData || kind === 'chart' || !!data;
  const check = (on: boolean) => (
    <span className={on ? 'text-foreground' : 'invisible'}>
      <Icon name="tick" size={16} />
    </span>
  );

  return (
    <section
      ref={section}
      aria-labelledby={`${id}-title`}
      className={`widget group/widget border-border bg-card hover:border-input rounded-xl border shadow-sm transition-[border-color,box-shadow] duration-150 hover:shadow-md ${className}`}
    >
      {/* Dark variant of the palette (globals.css); the radius is the card's minus its 1 px border. */}
      <header className="dark border-border bg-card flex items-center justify-between gap-3 rounded-t-[calc(var(--radius-xl)-1px)] border-b px-4 py-2 md:px-5">
        <h2
          id={`${id}-title`}
          className="text-foreground flex min-w-0 scroll-mt-48 flex-wrap items-center gap-x-2 gap-y-1 py-1 text-lg font-semibold tracking-tight md:scroll-mt-28"
        >
          <span className="min-w-0">{title}</span>
          <span className="bg-muted text-muted-foreground rounded-sm px-1.5 font-mono text-sm font-medium tracking-normal">
            {id}
          </span>
        </h2>
        <div className="flex shrink-0 items-center gap-0.5">
          {doc && (
            <Link
              href={docHref(doc.id)}
              aria-label={t('card.docs', { id: doc.id })}
              title={t('card.docs', { id: doc.id })}
              className={headerButton}
            >
              <Icon name="info" size={16} />
            </Link>
          )}
          {(kind === 'chart' || kind === 'table') && (
            <button
              type="button"
              className={`widen-button ${headerButton}`}
              aria-pressed={wide}
              aria-label={t(wide ? 'card.minimize' : 'card.maximize', { id })}
              title={t(wide ? 'card.minimize' : 'card.maximize', { id })}
              onClick={toggleWide}
            >
              <Icon name={wide ? 'minimize' : 'maximize'} size={16} />
            </button>
          )}
          {hasActions && (
            <ActionsMenu label={t('card.actions', { id })}>
              <>
                {logToggle && (
                  <div role="group" aria-label={t('card.scale')}>
                    <div className={menuHeading}>{t('card.scale')}</div>
                    <button
                      type="button"
                      className={menuItem}
                      aria-pressed={log}
                      onClick={() => setLog(true)}
                    >
                      {check(log)}
                      {t('card.scaleLog')}
                    </button>
                    <button
                      type="button"
                      className={menuItem}
                      aria-pressed={!log}
                      onClick={() => setLog(false)}
                    >
                      {check(!log)}
                      {t('card.scaleLinear')}
                    </button>
                  </div>
                )}
                {canShowData && (
                  <div role="group" aria-label={t('card.view')}>
                    <div className={menuHeading}>{t('card.view')}</div>
                    <button
                      type="button"
                      className={menuItem}
                      aria-pressed={showData}
                      onClick={() => setShowData((v) => !v)}
                    >
                      {check(showData)}
                      {t('card.dataTable')}
                    </button>
                  </div>
                )}
                {(kind === 'chart' || data) && (
                  <div role="group" aria-label={t('card.export')}>
                    <div className={menuHeading}>{t('card.export')}</div>
                    {data && (
                      <button
                        type="button"
                        className={menuItem}
                        data-close
                        onClick={() => downloadCsv(data, `${base}.csv`)}
                      >
                        <Icon name="download" size={16} />
                        {t('card.exportCsv')}
                      </button>
                    )}
                    {data && (
                      <button
                        type="button"
                        className={menuItem}
                        data-close
                        onClick={() => downloadXlsx(data, id, `${base}.xlsx`)}
                      >
                        <Icon name="download" size={16} />
                        {t('card.exportXlsx')}
                      </button>
                    )}
                    {data && (
                      <button
                        type="button"
                        className={menuItem}
                        data-close
                        onClick={() => downloadTexTable(data, plainTitle, source, `${base}-table.tex`)}
                      >
                        <Icon name="download" size={16} />
                        {t('card.exportTexTable')}
                      </button>
                    )}
                    {kind === 'chart' && (
                      <>
                        <button type="button" className={menuItem} data-close onClick={exportSvg}>
                          <Icon name="image" size={16} />
                          {t('card.exportSvg')}
                        </button>
                        <button type="button" className={menuItem} data-close onClick={exportPng}>
                          <Icon name="image" size={16} />
                          {t('card.exportPng')}
                        </button>
                        <button type="button" className={menuItem} data-close onClick={exportTexChart}>
                          <Icon name="image" size={16} />
                          {t('card.exportTexChart')}
                        </button>
                      </>
                    )}
                  </div>
                )}
              </>
            </ActionsMenu>
          )}
        </div>
      </header>
      <div ref={body} className="widget-body p-4 md:p-5">
        {subtitle && <p className="text-muted-foreground mb-4 text-sm">{subtitle}</p>}
        <ChipTitles.Provider value={chipTitles}>
          <PlotSink.Provider value={sink}>
            {typeof children === 'function' ? children({ log }) : children}
          </PlotSink.Provider>
        </ChipTitles.Provider>
        {canShowData && showData && (
          <div className="border-border mt-3 max-h-72 overflow-auto rounded-md border">
            <table className="w-full border-collapse text-sm">
              <thead className="bg-muted sticky top-0">
                <tr>
                  {data.columns.map((c) => (
                    <th
                      key={c}
                      scope="col"
                      className="border-border text-foreground border-b px-2 py-1 text-left font-semibold"
                    >
                      {withChip(c)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.rows.map((row, i) => (
                  <tr key={i} className="odd:bg-background">
                    {row.map((v, j) => (
                      <td
                        key={j}
                        className="border-border text-muted-foreground border-b px-2 py-1 tabular-nums"
                      >
                        {v === null || v === undefined ? '' : withChip(String(v))}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
