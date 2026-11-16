'use client';

import { Fragment } from 'react';
import { PageTitle } from '@/components/bits';
import { Icon } from '@/components/Icon';
import { WIDGET_DOCS, widgetHref, type WidgetDoc } from '@/docs/widgets';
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
          <code key={i} className="rounded-sm bg-muted px-1 font-mono text-[0.85em] text-foreground">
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
  const text = doc.text[locale];
  const page = t(doc.pageName);
  const back = t('docs.back', { id: doc.id, page });
  return (
    <article id={doc.id} aria-labelledby={`doc-${doc.id}-title`} className={card}>
      <header className="flex items-start gap-3">
        <Link
          href={widgetHref(doc)}
          aria-label={back}
          title={back}
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-background text-foreground hover:bg-accent"
        >
          <Icon name="back" size={16} />
        </Link>
        <div className="min-w-0">
          <h2 id={`doc-${doc.id}-title`} className="text-xl font-semibold tracking-tight text-foreground">
            {t(doc.title)} <span className="ml-2 font-mono text-sm font-medium tracking-normal text-muted-foreground">{doc.id}</span>
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{t('docs.onPage', { page })}</p>
        </div>
      </header>

      <h3 className={heading}>{t('docs.goal')}</h3>
      <p className="text-sm text-foreground">
        <Rich text={text.goal} />
      </p>

      <h3 className={heading}>{t('docs.parameters')}</h3>
      <div className="overflow-x-auto rounded-md border border-border">
        <table className="w-full border-collapse text-sm">
          <thead className="bg-muted">
            <tr>
              <th scope="col" className="border-b border-border px-3 py-1.5 text-left font-semibold text-foreground">
                {t('docs.parameter')}
              </th>
              <th scope="col" className="border-b border-border px-3 py-1.5 text-left font-semibold text-foreground">
                {t('docs.value')}
              </th>
            </tr>
          </thead>
          <tbody>
            {text.parameters.map((p) => (
              <tr key={p.name} className="align-top odd:bg-background">
                <th scope="row" className="w-1/3 border-b border-border px-3 py-1.5 text-left font-medium text-foreground sm:w-44">
                  {p.name}
                </th>
                <td className="border-b border-border px-3 py-1.5 text-muted-foreground">
                  <Rich text={p.value} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 className={heading}>{t('docs.representation')}</h3>
      <ul className="list-disc space-y-1.5 pl-5 text-sm text-foreground">
        {text.representation.map((r) => (
          <li key={r}>
            <Rich text={r} />
          </li>
        ))}
      </ul>
    </article>
  );
}

/** Documentation page: one entry per documented widget (see src/docs/widgets.ts). Needs no run. */
export function DocsView() {
  const { t } = useT();
  return (
    <div className="space-y-6">
      <PageTitle intro={t('page.docs.intro')} />
      <nav aria-labelledby="docs-contents" className="max-w-4xl">
        <h2 id="docs-contents" className="mb-2 text-sm font-semibold text-foreground">
          {t('docs.contents')}
        </h2>
        <ul className="flex flex-wrap gap-2">
          {WIDGET_DOCS.map((d) => (
            <li key={d.id}>
              <a href={`#${d.id}`} className="inline-flex h-8 items-center gap-2 rounded-md border border-border bg-background px-3 text-sm font-medium text-foreground hover:bg-accent">
                <span className="font-mono text-muted-foreground">{d.id}</span> {t(d.title)}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      {WIDGET_DOCS.map((d) => (
        <Entry key={d.id} doc={d} />
      ))}
    </div>
  );
}
