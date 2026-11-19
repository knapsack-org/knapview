'use client';

import { Fragment } from 'react';
import { PageTitle } from '@/components/bits';
import { Icon } from '@/components/Icon';
import { WIDGET_DOCS, widgetHref, type WidgetDoc, type WidgetDocText } from '@/docs/widgets';
import { useT } from '@/i18n/useT';
import { Link } from '@/lib/nav';

// Scroll margin clears the sticky top bar (taller on phones, where it wraps) when an entry is opened by its #id.
const card = 'max-w-4xl scroll-mt-44 rounded-xl md:scroll-mt-24 border border-border bg-card p-6 shadow-sm';
const heading = 'mt-5 mb-2 text-sm font-semibold text-foreground';

/** Doc text with `code` spans between backticks. */
function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split('`').map((part, i) =>
        i % 2 ? (
          <code key={i} className="bg-muted text-foreground rounded-sm px-1 font-mono text-[0.85em]">
            {part}
          </code>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}

function Entry({ doc }: { doc: WidgetDoc }) {
  const { t, locale } = useT();
  const text = doc.text?.[locale];
  const page = t(doc.pageName);
  const back = t('docs.back', { id: doc.id, page });
  return (
    <article id={doc.id} aria-labelledby={`doc-${doc.id}-title`} className={card}>
      <header className="flex items-start gap-3">
        <Link
          href={widgetHref(doc)}
          aria-label={back}
          title={back}
          className="border-border bg-background text-foreground hover:bg-accent inline-flex size-8 shrink-0 items-center justify-center rounded-md border"
        >
          <Icon name="back" size={16} />
        </Link>
        <div className="min-w-0">
          <h2 id={`doc-${doc.id}-title`} className="text-foreground text-xl font-semibold tracking-tight">
            {t(doc.title)}{' '}
            <span className="text-muted-foreground ml-2 font-mono text-sm font-medium tracking-normal">
              {doc.id}
            </span>
          </h2>
          <p className="text-muted-foreground mt-1 text-sm">{t('docs.onPage', { page })}</p>
        </div>
      </header>

      {text ? <Body text={text} /> : <Scaffold />}
    </article>
  );
}

/** Container of an entry not written yet: the three sections, each marked as to be written. */
function Scaffold() {
  const { t } = useT();
  return (
    <>
      {(['docs.goal', 'docs.parameters', 'docs.representation'] as const).map((k) => (
        <Fragment key={k}>
          <h3 className={heading}>{t(k)}</h3>
          <p className="border-border text-muted-foreground rounded-md border border-dashed px-3 py-2 text-sm">
            {t('docs.todo')}
          </p>
        </Fragment>
      ))}
    </>
  );
}

function Body({ text }: { text: WidgetDocText }) {
  const { t } = useT();
  return (
    <>
      <h3 className={heading}>{t('docs.goal')}</h3>
      <p className="text-foreground text-sm">
        <Rich text={text.goal} />
      </p>

      <h3 className={heading}>{t('docs.parameters')}</h3>
      <div className="border-border overflow-x-auto rounded-md border">
        <table className="w-full border-collapse text-sm">
          <thead className="bg-muted">
            <tr>
              <th
                scope="col"
                className="border-border text-foreground border-b px-3 py-1.5 text-left font-semibold"
              >
                {t('docs.parameter')}
              </th>
              <th
                scope="col"
                className="border-border text-foreground border-b px-3 py-1.5 text-left font-semibold"
              >
                {t('docs.value')}
              </th>
            </tr>
          </thead>
          <tbody>
            {text.parameters.map((p) => (
              <tr key={p.name} className="odd:bg-background align-top">
                <th
                  scope="row"
                  className="border-border text-foreground w-1/3 border-b px-3 py-1.5 text-left font-medium sm:w-44"
                >
                  {p.name}
                </th>
                <td className="border-border text-muted-foreground border-b px-3 py-1.5">
                  <Rich text={p.value} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 className={heading}>{t('docs.representation')}</h3>
      <ul className="text-foreground list-disc space-y-1.5 pl-5 text-sm">
        {text.representation.map((r) => (
          <li key={r}>
            <Rich text={r} />
          </li>
        ))}
      </ul>
    </>
  );
}

/** Documentation page: one entry per widget (see src/docs/widgets.ts), contents grouped by page. Needs no run. */
export function DocsView() {
  const { t } = useT();
  const pages = [...new Set(WIDGET_DOCS.map((d) => d.pageName))];
  return (
    <div className="space-y-6">
      <PageTitle intro={t('page.docs.intro')} hint={t('page.docs.hint')} />
      <nav aria-labelledby="docs-contents" className="max-w-4xl space-y-3">
        <h2 id="docs-contents" className="text-foreground text-sm font-semibold">
          {t('docs.contents')}
        </h2>
        {pages.map((p) => (
          <div key={p}>
            <h3 className="text-muted-foreground mb-1.5 text-sm">{t(p)}</h3>
            <ul className="flex flex-wrap gap-2">
              {WIDGET_DOCS.filter((d) => d.pageName === p).map((d) => (
                <li key={d.id}>
                  <a
                    href={`#${d.id}`}
                    className={`bg-background text-foreground hover:bg-accent inline-flex h-8 items-center gap-2 rounded-md border px-3 text-sm font-medium ${d.text ? 'border-border' : 'border-border border-dashed'}`}
                  >
                    <span className="text-muted-foreground font-mono">{d.id}</span> {t(d.title)}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      {WIDGET_DOCS.map((d) => (
        <Entry key={d.id} doc={d} />
      ))}
    </div>
  );
}
