import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ACCOUNT_RULES, COMPUTERS } from '@/api/types';
import { useAuth } from '@/auth/AuthProvider';
import { AlgoChip, ChipText, FamilyChip, Notice } from '@/components/bits';
import { Icon } from '@/components/Icon';
import { ACCOUNT_TOPICS } from '@/docs/text/topics-account';
import { ALGORITHM_TOPICS } from '@/docs/text/topics-algorithms';
import { SIMULATION_TOPICS } from '@/docs/text/topics-simulation';
import {
  DOC_CATEGORIES,
  searchable,
  topicSearchText,
  type Block,
  type DocCategory,
  type Topic,
  type TopicText,
} from '@/docs/topics';
import { WIDGET_DOCS, widgetHref, type WidgetDoc, type WidgetDocText } from '@/docs/widgets';
import type { Key } from '@/i18n/en';
import { useT } from '@/i18n/useT';
import { Link, ROUTES, useHash } from '@/lib/nav';

/**
 * Documentation page, concept C of the 2026-12-04 design canvas: a category column, the entries of the category, and
 * the entry. The URL fragment holds the category (`#algorithms`) or the entry (`#algo-ga`, `#W-32`), so a widget's
 * info button (`/docs#W-32`) keeps working. Below `xl` the three columns become steps: category and list, then entry.
 */

const TOPICS: Topic[] = [...ALGORITHM_TOPICS, ...SIMULATION_TOPICS, ...ACCOUNT_TOPICS];
const OVERVIEW_ID = 'start';
/** Entries the overview links to in each category. */
const OVERVIEW_PICKS: Record<Exclude<DocCategory, 'start'>, string[]> = {
  widgets: ['W-31', 'W-12', 'W-80'],
  algorithms: ['algo-gap', 'algo-dp', 'algo-ga'],
  simulation: ['sim-instances', 'sim-use-cases', 'sim-run-states'],
  account: ['account-types', 'account-credits', 'account-none'],
};

interface DocEntry {
  id: string;
  category: DocCategory;
  group: string;
  title: string;
  algo?: string;
  widget?: WidgetDoc;
  topic?: TopicText;
  /** Lower-case text the search looks in. */
  search: string;
}

const docHash = (id: string) => `${ROUTES.docs}#${encodeURIComponent(id)}`;
const catKey = (c: DocCategory) => `docs.cat.${c}` as Key;

function useEntries(): DocEntry[] {
  const { t, locale } = useT();
  return useMemo(() => {
    const overview: DocEntry = {
      id: OVERVIEW_ID,
      category: 'start',
      group: '',
      title: t('docs.overview'),
      search: searchable(`${t('docs.overview')} ${t('docs.overview.lead')}`),
    };
    const widgets = WIDGET_DOCS.map((d): DocEntry => {
      const text = d.text?.[locale];
      const title = t(d.title);
      const page = t(d.pageName);
      return {
        id: d.id,
        category: 'widgets',
        group: page,
        title,
        widget: d,
        search: searchable(
          [
            d.id,
            title,
            page,
            text?.goal ?? '',
            ...(text?.parameters.map((x) => `${x.name} ${x.value}`) ?? []),
          ].join(' '),
        ),
      };
    });
    const topics = TOPICS.map((tp): DocEntry => {
      const text = tp.text[locale];
      return {
        id: tp.id,
        category: tp.category,
        group: t(tp.group),
        title: text.title,
        algo: tp.algo,
        topic: text,
        search: searchable(`${tp.algo ?? ''} ${t(tp.group)} ${topicSearchText(text)}`),
      };
    });
    return [overview, ...widgets, ...topics];
  }, [t, locale]);
}

/** Category and entry named by the URL fragment; an unknown fragment opens Start here. */
function resolve(hash: string, entries: DocEntry[]): { category: DocCategory; entry: DocEntry | null } {
  if ((DOC_CATEGORIES as string[]).includes(hash)) return { category: hash as DocCategory, entry: null };
  const entry = entries.find((e) => e.id === hash);
  return entry ? { category: entry.category, entry } : { category: 'start', entry: null };
}

/** Doc text with `code`, [[algo]] chips, {{family}} chips and [label](#entry) links. */
export function Rich({ text }: { text: string }) {
  const out: ReactNode[] = [];
  const re = /`([^`]+)`|\[\[([a-z_]+)\]\]|\{\{([a-z_]+)\}\}|\[([^\]]+)\]\(#([\w-]+)\)/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    const i = m.index;
    if (i > last) out.push(text.slice(last, i));
    if (m[1] !== undefined)
      out.push(
        <code key={i} className="bg-muted text-foreground rounded-sm px-1 font-mono text-[0.85em]">
          {m[1]}
        </code>,
      );
    else if (m[2] !== undefined) out.push(<AlgoChip key={i} id={m[2]} />);
    else if (m[3] !== undefined) out.push(<FamilyChip key={i} id={m[3]} />);
    else
      out.push(
        <Link key={i} href={docHash(m[5])} className="text-primary underline-offset-2 hover:underline">
          {m[4]}
        </Link>,
      );
    last = i + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return <>{out.map((x, i) => (typeof x === 'string' ? <Fragment key={`t${i}`}>{x}</Fragment> : x))}</>;
}

const h3 = 'text-foreground mt-6 mb-2 text-base font-semibold';
const tableBox = 'border-border overflow-x-auto rounded-lg border';
const th = 'border-border text-muted-foreground border-b px-3 py-2 text-left text-xs font-medium';
const td = 'border-border border-b px-3 py-2 align-top';

function BlockView({ block }: { block: Block }) {
  switch (block.kind) {
    case 'p':
      return (
        <p className="text-foreground max-w-[68ch] text-sm leading-relaxed">
          <Rich text={block.text} />
        </p>
      );
    case 'list':
    case 'steps': {
      const Tag = block.kind === 'list' ? 'ul' : 'ol';
      return (
        <Tag
          className={`text-foreground max-w-[68ch] space-y-1.5 pl-5 text-sm leading-relaxed ${block.kind === 'list' ? 'list-disc' : 'list-decimal'}`}
        >
          {block.items.map((x) => (
            <li key={x}>
              <Rich text={x} />
            </li>
          ))}
        </Tag>
      );
    }
    case 'formula':
      return (
        <pre className="border-border bg-muted/40 text-foreground overflow-x-auto rounded-lg border px-4 py-3 font-mono text-[13px] leading-7">
          {block.lines.map((l) => (
            <Fragment key={l}>
              <Rich text={l} />
              {'\n'}
            </Fragment>
          ))}
        </pre>
      );
    case 'facts':
      return (
        <dl className="border-border bg-border grid gap-px overflow-hidden rounded-lg border sm:grid-cols-2">
          {block.items.map(([k, v]) => (
            <div key={k} className="bg-background px-4 py-2.5">
              <dt className="text-muted-foreground text-xs">{k}</dt>
              <dd className="text-foreground text-sm">
                <Rich text={v} />
              </dd>
            </div>
          ))}
        </dl>
      );
    case 'table':
      return (
        <div className={tableBox}>
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr>
                {block.head.map((h) => (
                  <th key={h} scope="col" className={th}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row) => (
                <tr key={row.join('|')} className="last:[&>td]:border-b-0">
                  {row.map((c, j) => (
                    <td key={j} className={`${td} ${block.mono?.includes(j) ? 'font-mono text-[13px]' : ''}`}>
                      <Rich text={c} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'accountTable':
      return <AccountTable />;
  }
}

/** Pro, Premium and Administrator side by side; the reader's own type is marked once `GET /me` has answered. */
function AccountTable() {
  const { t, f } = useT();
  const { enabled, user, account, reloadAccount } = useAuth();
  const types = ['pro', 'premium', 'administrator'] as const;
  const mine = account?.type;
  const failed = enabled && user !== null && account === null;
  const rows: [Key, (r: (typeof ACCOUNT_RULES)['pro']) => ReactNode][] = [
    ['docs.account.instances', (r) => f.int(r.maxInstances)],
    ['docs.account.items', (r) => f.int(r.maxItems)],
    ['docs.account.coefficient', (r) => f.int(r.maxCoefficient)],
    [
      'docs.account.algorithms',
      (r) =>
        r.blockedAlgorithms.length ? (
          <ChipText template={t('docs.account.allExcept')} algos={{ a: r.blockedAlgorithms }} />
        ) : (
          t('docs.account.allAlgorithms')
        ),
    ],
    ['docs.account.environments', () => t('docs.account.bothEnvs')],
    [
      'docs.account.computers',
      (r) =>
        r.computers.length === COMPUTERS.length
          ? t('docs.account.allComputers', { n: COMPUTERS.length })
          : r.computers.map((id) => COMPUTERS.find((c) => c.id === id)?.label ?? id).join(', '),
    ],
    [
      'docs.account.credits',
      (r) => (r.weeklyCredits === null ? t('account.credits.unlimited') : f.int(r.weeklyCredits)),
    ],
  ];
  const cell = (type: string) => (type === mine ? 'bg-muted' : '');
  return (
    <div className="space-y-3">
      {failed && (
        <Notice tone="critical">
          {t('docs.account.failed')}{' '}
          <button
            type="button"
            onClick={reloadAccount}
            className="border-border bg-background hover:bg-accent ml-1 inline-flex h-7 items-center rounded-md border px-2.5 text-sm font-medium"
          >
            {t('common.retry')}
          </button>
        </Notice>
      )}
      <div className={tableBox}>
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th scope="col" className={th}>
                <span className="sr-only">{t('docs.account.limit')}</span>
              </th>
              {types.map((type) => (
                <th key={type} scope="col" className={`${th} ${cell(type)}`}>
                  <span className="text-foreground text-sm">{t(`account.type.${type}`)}</span>
                  {type === mine && (
                    <span className="bg-foreground text-background ml-2 inline-flex h-5 items-center rounded-full px-2 text-xs font-medium">
                      {t('docs.account.yours')}
                    </span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([key, value]) => (
              <tr key={key} className="last:[&>*]:border-b-0">
                <th scope="row" className={`${td} text-muted-foreground text-left font-normal`}>
                  {t(key)}
                </th>
                {types.map((type) => (
                  <td key={type} className={`${td} ${cell(type)}`}>
                    {value(ACCOUNT_RULES[type])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function TopicBody({ text }: { text: TopicText }) {
  return (
    <>
      {text.sections.map((s, i) => (
        <section key={s.heading ?? i} className="mt-5 space-y-3">
          {s.heading && <h3 className={h3}>{s.heading}</h3>}
          {s.blocks.map((b, j) => (
            <BlockView key={j} block={b} />
          ))}
        </section>
      ))}
    </>
  );
}

function WidgetBody({ text }: { text: WidgetDocText | undefined }) {
  const { t } = useT();
  if (!text)
    return (
      <div className="border-input bg-muted/40 mt-5 rounded-lg border border-dashed px-5 py-6">
        {(['docs.goal', 'docs.parameters', 'docs.representation'] as const).map((k) => (
          <Fragment key={k}>
            <h3 className="text-foreground mt-3 text-sm font-semibold first:mt-0">{t(k)}</h3>
            <p className="text-muted-foreground mt-1 text-sm">{t('docs.todo')}</p>
          </Fragment>
        ))}
      </div>
    );
  return (
    <>
      <h3 className={h3}>{t('docs.goal')}</h3>
      <p className="text-foreground max-w-[68ch] text-sm leading-relaxed">
        <Rich text={text.goal} />
      </p>
      <h3 className={h3}>{t('docs.parameters')}</h3>
      <div className={tableBox}>
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th scope="col" className={th}>
                {t('docs.parameter')}
              </th>
              <th scope="col" className={th}>
                {t('docs.value')}
              </th>
            </tr>
          </thead>
          <tbody>
            {text.parameters.map((x) => (
              <tr key={x.name} className="last:[&>*]:border-b-0">
                <th scope="row" className={`${td} text-foreground w-1/3 text-left font-medium sm:w-40`}>
                  {x.name}
                </th>
                <td className={`${td} text-muted-foreground`}>
                  <Rich text={x.value} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3 className={h3}>{t('docs.representation')}</h3>
      <ul className="text-foreground max-w-[68ch] list-disc space-y-1.5 pl-5 text-sm leading-relaxed">
        {text.representation.map((r) => (
          <li key={r}>
            <Rich text={r} />
          </li>
        ))}
      </ul>
    </>
  );
}

function Overview({ entries }: { entries: DocEntry[] }) {
  const { t } = useT();
  const byId = new Map(entries.map((e) => [e.id, e]));
  return (
    <>
      <p className="text-muted-foreground mt-2 max-w-[62ch] text-base">{t('docs.overview.lead')}</p>
      <div className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-3">
        {(Object.keys(OVERVIEW_PICKS) as (keyof typeof OVERVIEW_PICKS)[]).map((c) => (
          <section key={c} aria-labelledby={`ov-${c}`} className="border-border rounded-xl border px-5 py-4">
            <div className="flex items-baseline justify-between gap-3">
              <h3 id={`ov-${c}`} className="text-foreground text-base font-semibold">
                <Link href={docHash(c)} className="hover:underline">
                  {t(catKey(c))}
                </Link>
              </h3>
              <span className="text-muted-foreground font-mono text-xs whitespace-nowrap">
                {t('docs.overview.count', { n: entries.filter((e) => e.category === c).length })}
              </span>
            </div>
            <p className="text-muted-foreground mt-1 text-sm">{t(`docs.overview.${c}`)}</p>
            <ul className="mt-2 space-y-1 text-sm">
              {OVERVIEW_PICKS[c].flatMap((id) => {
                const e = byId.get(id);
                return e
                  ? [
                      <li key={id}>
                        <Link href={docHash(id)} className="text-primary underline-offset-2 hover:underline">
                          {e.title}
                        </Link>
                      </li>,
                    ]
                  : [];
              })}
            </ul>
          </section>
        ))}
      </div>
      <div className="mt-6">
        <Notice>{t('docs.overview.info')}</Notice>
      </div>
    </>
  );
}

const itemClass = (on: boolean) =>
  `flex items-center gap-2 rounded-md px-2 py-1.5 text-sm leading-snug ${
    on ? 'bg-foreground text-background' : 'text-foreground hover:bg-accent'
  }`;

function EntryLink({ e, current }: { e: DocEntry; current: boolean }) {
  const { t } = useT();
  return (
    <Link href={docHash(e.id)} aria-current={current ? 'page' : undefined} className={itemClass(current)}>
      {e.algo && <AlgoChip id={e.algo} />}
      <span className="min-w-0">
        {e.title}
        {e.widget && !e.widget.text && (
          <span className={`block text-xs ${current ? 'opacity-80' : 'text-muted-foreground'}`}>
            {t('docs.notWritten')}
          </span>
        )}
      </span>
    </Link>
  );
}

/** Entries of one category: widgets by page (one page open at a time unless the reader opens more), others by group. */
function EntryList({
  category,
  entries,
  current,
}: {
  category: DocCategory;
  entries: DocEntry[];
  current: string;
}) {
  const { t } = useT();
  const list = entries.filter((e) => e.category === category);
  const groups = [...new Set(list.map((e) => e.group))];
  const currentGroup = list.find((e) => e.id === current)?.group ?? groups[0];
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  if (category === 'start')
    return (
      <div className="space-y-0.5">
        {list.map((e) => (
          <EntryLink key={e.id} e={e} current={e.id === current} />
        ))}
        <p className="text-muted-foreground px-2 pt-3 pb-1 text-xs">{t('docs.browse')}</p>
        {DOC_CATEGORIES.filter((c) => c !== 'start').map((c) => (
          <Link key={c} href={docHash(c)} className={itemClass(false)}>
            <span>{t(catKey(c))}</span>
            <span className="text-muted-foreground ml-auto font-mono text-xs">
              {entries.filter((e) => e.category === c).length}
            </span>
          </Link>
        ))}
      </div>
    );
  return (
    <div className="space-y-0.5">
      {groups.map((g) => {
        const items = list.filter((e) => e.group === g);
        if (category !== 'widgets')
          return (
            <div key={g}>
              <p className="text-muted-foreground px-2 pt-3 pb-1 text-xs">{g}</p>
              {items.map((e) => (
                <EntryLink key={e.id} e={e} current={e.id === current} />
              ))}
            </div>
          );
        const open = toggled[g] ?? g === currentGroup;
        const id = `docs-page-${groups.indexOf(g)}`;
        return (
          <div key={g}>
            <button
              type="button"
              aria-expanded={open}
              aria-controls={id}
              onClick={() => setToggled((s) => ({ ...s, [g]: !open }))}
              className={`text-foreground hover:bg-accent flex h-8 w-full items-center gap-1.5 rounded-md px-2 text-left text-sm ${open ? 'font-medium' : ''}`}
            >
              <span
                aria-hidden="true"
                className={`text-muted-foreground transition-transform ${open ? 'rotate-90' : ''}`}
              >
                <Icon name="next" size={14} />
              </span>
              {g}
              <span className="text-muted-foreground ml-auto font-mono text-xs">{items.length}</span>
            </button>
            {open && (
              <div id={id} className="space-y-0.5 pb-1 pl-4">
                {items.map((e) => (
                  <EntryLink key={e.id} e={e} current={e.id === current} />
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Search across every category; results replace the list, grouped by category. */
function Results({ query, entries, current }: { query: string; entries: DocEntry[]; current: string }) {
  const { t } = useT();
  const words = searchable(query).split(/\s+/).filter(Boolean);
  const hits = entries.filter((e) =>
    words.every((w) => e.search.includes(w) || searchable(e.title).includes(w)),
  );
  if (!hits.length)
    return (
      <div className="px-2 py-4">
        <p role="status" className="text-foreground text-sm font-medium">
          {t('docs.noResults', { q: query.trim() })}
        </p>
        <p className="text-muted-foreground mt-1 text-sm">{t('docs.noResultsHint')}</p>
        <div className="mt-3 space-y-0.5">
          {DOC_CATEGORIES.filter((c) => c !== 'start').map((c) => (
            <Link key={c} href={docHash(c)} className={itemClass(false)}>
              {t(catKey(c))}
            </Link>
          ))}
        </div>
      </div>
    );
  return (
    <div>
      <p role="status" className="text-muted-foreground px-2 pt-1 pb-2 text-xs">
        {hits.length === 1
          ? t('docs.results.one', { q: query.trim() })
          : t('docs.results', { n: hits.length, q: query.trim() })}
      </p>
      {DOC_CATEGORIES.map((c) => {
        const inCat = hits.filter((e) => e.category === c);
        if (!inCat.length) return null;
        return (
          <div key={c}>
            <p className="text-muted-foreground flex justify-between px-2 pt-3 pb-1 text-xs">
              <span>{t(catKey(c))}</span>
              <span className="font-mono">{inCat.length}</span>
            </p>
            {inCat.map((e) => (
              <div key={e.id}>
                <EntryLink e={e} current={e.id === current} />
                {e.group && e.group !== e.title && (
                  <p className="text-muted-foreground px-2 pt-0.5 pb-1.5 text-xs">{e.group}</p>
                )}
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

function SearchField({ query, setQuery }: { query: string; setQuery: (q: string) => void }) {
  const { t } = useT();
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        ref.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return (
    <div
      role="search"
      className="border-input bg-background focus-within:ring-ring flex h-9 items-center gap-2 rounded-lg border px-2.5 focus-within:ring-2"
    >
      <span aria-hidden="true" className="text-muted-foreground">
        <Icon name="search" size={16} />
      </span>
      <input
        ref={ref}
        type="search"
        aria-label={t('docs.search')}
        placeholder={t('docs.searchPlaceholder')}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => e.key === 'Escape' && setQuery('')}
        className="text-foreground placeholder:text-muted-foreground min-w-0 flex-1 bg-transparent text-sm outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {query ? (
        <button
          type="button"
          aria-label={t('docs.clear')}
          title={t('docs.clear')}
          onClick={() => setQuery('')}
          className="text-muted-foreground hover:bg-accent hover:text-foreground inline-flex size-6 items-center justify-center rounded-full"
        >
          <Icon name="close" size={14} />
        </button>
      ) : (
        <kbd className="border-border text-muted-foreground hidden rounded border px-1.5 font-mono text-[11px] xl:inline">
          Ctrl K
        </kbd>
      )}
    </div>
  );
}

function Pane({ entry, entries }: { entry: DocEntry; entries: DocEntry[] }) {
  const { t, locale } = useT();
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  // After a choice in the list, the entry's title takes the focus and the page goes back to the top.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [entry.id]);
  const siblings = entries.filter((e) => e.category === entry.category);
  const i = siblings.indexOf(entry);
  const prev = siblings[i - 1];
  const next = siblings[i + 1];
  const page = entry.widget ? t(entry.widget.pageName) : '';
  return (
    <article aria-labelledby="doc-title" className="max-w-3xl">
      {entry.category !== 'start' && (
        <Link
          href={docHash(entry.category)}
          className="text-muted-foreground hover:text-foreground mb-3 inline-flex items-center gap-1 text-sm xl:hidden"
        >
          <Icon name="prev" size={16} />
          {t('docs.backTo', { category: t(catKey(entry.category)) })}
        </Link>
      )}
      {entry.category !== 'start' && (
        <p className="text-muted-foreground mb-1 text-sm">
          {/* Below xl the back link above already names the category. */}
          <span className="max-xl:hidden">
            <Link href={docHash(entry.category)} className="text-primary hover:underline">
              {t(catKey(entry.category))}
            </Link>
            {entry.group !== entry.title && ' / '}
          </span>
          {entry.group !== entry.title && entry.group}
        </p>
      )}
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2
          id="doc-title"
          ref={heading}
          tabIndex={-1}
          className="text-foreground flex items-center gap-2.5 text-2xl font-semibold tracking-tight text-balance outline-none"
        >
          {entry.algo && <AlgoChip id={entry.algo} />}
          {entry.title}
        </h2>
        {entry.widget && (
          <Link
            href={widgetHref(entry.widget)}
            className="text-primary text-sm whitespace-nowrap hover:underline"
          >
            {t('docs.openWidget', { page })} ↗
          </Link>
        )}
      </div>
      {entry.topic && (
        <p className="text-muted-foreground mt-2 max-w-[62ch] text-base leading-relaxed">
          <Rich text={entry.topic.lead} />
        </p>
      )}
      {entry.category === 'start' && <Overview entries={entries} />}
      {entry.topic && <TopicBody text={entry.topic} />}
      {entry.widget && <WidgetBody text={entry.widget.text?.[locale]} />}
      {(prev || next) && (
        <nav
          aria-label={t('docs.pager')}
          className="border-border mt-8 flex flex-wrap gap-4 border-t pt-4 text-sm"
        >
          {prev && (
            <Link href={docHash(prev.id)} className="text-primary hover:underline">
              {t('docs.previous', { title: prev.title })}
            </Link>
          )}
          {next && (
            <Link href={docHash(next.id)} className="text-primary ml-auto hover:underline">
              {t('docs.next', { title: next.title })}
            </Link>
          )}
        </nav>
      )}
    </article>
  );
}

export function DocsView() {
  const { t } = useT();
  const entries = useEntries();
  const hash = useHash();
  const { category, entry } = resolve(hash, entries);
  const [query, setQuery] = useState('');
  // A category link leaves the search; so does any choice below `xl`, where results and entry share one screen.
  const [seenHash, setSeenHash] = useState(hash);
  if (hash !== seenHash) {
    setSeenHash(hash);
    if (entry === null || !window.matchMedia('(min-width: 80rem)').matches) setQuery('');
  }
  const shown = entry ?? entries.find((e) => e.category === category)!;
  // Phones show the list until an entry is chosen; Start here has its overview as the entry.
  const reading = entry !== null || category === 'start';
  return (
    <div className="xl:grid xl:grid-cols-[8.5rem_16rem_minmax(0,1fr)] xl:items-start">
      <nav
        aria-label={t('docs.categories')}
        className={`-mx-4 mb-4 flex gap-1.5 overflow-x-auto px-4 pb-1 xl:sticky xl:top-24 xl:mx-0 xl:mb-0 xl:flex-col xl:gap-0.5 xl:overflow-visible xl:px-0 xl:pr-3 ${reading && category !== 'start' ? 'max-xl:hidden' : ''}`}
      >
        {DOC_CATEGORIES.map((c) => (
          <Link
            key={c}
            href={docHash(c)}
            aria-current={c === category ? 'true' : undefined}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm whitespace-nowrap xl:rounded-md xl:border-0 xl:px-2.5 ${
              c === category
                ? 'bg-foreground text-background border-foreground xl:bg-accent xl:text-foreground font-medium'
                : 'border-border text-muted-foreground hover:bg-accent hover:text-foreground'
            }`}
          >
            {t(catKey(c))}
          </Link>
        ))}
      </nav>

      <div
        className={`xl:border-border xl:sticky xl:top-24 xl:max-h-[calc(100dvh-7rem)] xl:overflow-y-auto xl:border-x xl:px-2 ${
          reading && !query ? 'max-xl:hidden' : ''
        }`}
      >
        <div className="bg-background sticky top-0 z-10 pb-2">
          <SearchField query={query} setQuery={setQuery} />
        </div>
        <nav aria-label={t('docs.entries', { category: t(catKey(category)) })}>
          {query.trim() ? (
            <Results query={query} entries={entries} current={shown.id} />
          ) : (
            <EntryList key={category} category={category} entries={entries} current={shown.id} />
          )}
        </nav>
      </div>

      <div className={`xl:pl-8 ${reading && !query ? '' : 'max-xl:hidden'}`}>
        <Pane entry={shown} entries={entries} />
      </div>
    </div>
  );
}
