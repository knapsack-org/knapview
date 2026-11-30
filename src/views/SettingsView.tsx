import type { KeyboardEvent, ReactNode } from 'react';
import { useAuth } from '@/auth/AuthProvider';
import { Select } from '@/components/bits';
import type { Locale } from '@/domain/format';
import type { Key } from '@/i18n/en';
import { useT } from '@/i18n/useT';
import { ROUTES, useNavigate, useQueryParam } from '@/lib/nav';
import { PALETTES, setPalette, usePalette, type Palette } from '@/state/palette';

/** Each language is named in itself, so it can be found whatever the current language. */
const LANGUAGES: { value: Locale; name: string }[] = [
  { value: 'en', name: 'English' },
  { value: 'fr', name: 'Français' },
];

/** Palette names are the design system's names, the same in every language. */
const THEMES: Record<Palette, string> = {
  'zinc-minimal': 'Zinc Minimal',
  'ocean-blue': 'Ocean Blue',
  'midnight-indigo': 'Midnight Indigo',
  'violet-haze': 'Violet Haze',
  'teal-lagoon': 'Teal Lagoon',
  'emerald-calm': 'Emerald Calm',
  'sunset-orange': 'Sunset Orange',
  'amber-honey': 'Amber Honey',
  'rose-quartz': 'Rose Quartz',
  'magenta-pop': 'Magenta Pop',
  'navy-banking': 'Navy Banking',
  'sky-fresh': 'Sky Fresh',
  'mocha-earth': 'Mocha Earth',
  'sage-garden': 'Sage Garden',
  'lavender-mist': 'Lavender Mist',
  'high-contrast-ink': 'High Contrast Ink',
  'cyber-neon': 'Cyber Neon',
  'graphite-dev': 'Graphite Dev',
  'nordic-frost': 'Nordic Frost',
  'espresso-gold': 'Espresso Gold',
};

const isPalette = (v: string): v is Palette => (PALETTES as readonly string[]).includes(v);

/** One setting: what it is on the left, its control on the right (below it on a narrow screen). */
function SettingsRow({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="grid grid-cols-1 gap-x-8 gap-y-3 px-4 py-4 md:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] md:items-center md:px-5"
    >
      <div>
        <h2 id={id} className="text-foreground text-sm font-semibold">
          {title}
        </h2>
        <p className="text-muted-foreground mt-0.5 text-sm">{description}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

/** A tab with nothing to set yet. */
function TabEmpty({ tab }: { tab: 'simulation' | 'upgrade' | 'about' }) {
  const { t } = useT();
  return (
    <div className="px-6 py-12 text-center">
      <p className="text-foreground text-sm font-semibold">{t(`settings.empty.${tab}.title`)}</p>
      <p className="text-muted-foreground mt-1 text-sm">{t(`settings.empty.${tab}.text`)}</p>
    </div>
  );
}

/** ADR 0028: the account type and this week's credits (signed in), or that this is a guest visit. */
function AccountSection() {
  const { t, f, locale } = useT();
  const auth = useAuth();
  if (!auth.enabled) return null;
  const account = auth.account;
  const facts: [Key, string][] = !auth.user
    ? [['account.label', t('account.guest')]]
    : account
      ? [
          ['account.label', t(`account.type.${account.type}` as Key)],
          [
            'account.credits',
            !account.rules
              ? t('account.credits.none')
              : account.credits === null
                ? t('account.credits.unlimited')
                : t('account.credits.used', {
                    used: f.int(account.credits.used),
                    weekly: f.int(account.credits.weekly),
                    left: f.int(account.credits.remaining),
                  }),
          ],
          ...(account.credits
            ? [
                [
                  'account.resets',
                  new Date(account.credits.resetsAt).toLocaleString(locale, {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                    hour: '2-digit',
                    minute: '2-digit',
                  }),
                ] as [Key, string],
              ]
            : []),
        ]
      : [];
  return (
    <SettingsRow
      id="settings-account"
      title={t('account.title')}
      description={t(auth.user ? 'account.description' : 'account.guestDescription')}
    >
      <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-1 text-sm">
        {facts.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-muted-foreground">{t(k)}</dt>
            <dd className="text-foreground font-medium">{v}</dd>
          </div>
        ))}
      </dl>
    </SettingsRow>
  );
}

function General() {
  const { t, locale, setLocale } = useT();
  return (
    <div className="divide-border divide-y">
      <AccountSection />
      <SettingsRow id="settings-language" title={t('lang.label')} description={t('lang.description')}>
        <fieldset className="flex flex-wrap gap-x-6 gap-y-1">
          <legend className="sr-only">{t('lang.label')}</legend>
          {LANGUAGES.map((l) => (
            <label
              key={l.value}
              lang={l.value}
              className="text-foreground flex min-h-10 cursor-pointer items-center gap-2 text-sm"
            >
              <input
                type="radio"
                name="language"
                value={l.value}
                checked={locale === l.value}
                onChange={() => setLocale(l.value)}
                className="accent-primary size-4 shrink-0"
              />
              {l.name}
            </label>
          ))}
        </fieldset>
      </SettingsRow>
    </div>
  );
}

function Appearance() {
  const { t } = useT();
  const palette = usePalette();
  return (
    <SettingsRow id="settings-theme" title={t('theme.label')} description={t('theme.description')}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Select
          label={t('theme.select')}
          value={palette}
          options={PALETTES.map((p) => ({ value: p, label: THEMES[p] }))}
          onChange={(v) => isPalette(v) && setPalette(v)}
        />
        {/* The chosen palette's own colours; the side menu and widget headers use its dark variant. */}
        <span aria-hidden="true" data-palette={palette} className="flex gap-1">
          <span className="border-border bg-background h-5 w-7 rounded-sm border" />
          <span className="dark border-border bg-sidebar h-5 w-7 rounded-sm border" />
          <span className="bg-primary h-5 w-7 rounded-sm" />
          <span className="bg-highlight h-5 w-7 rounded-sm" />
        </span>
      </div>
    </SettingsRow>
  );
}

const TABS = ['general', 'appearance', 'simulation', 'upgrade', 'about'] as const;
type Tab = (typeof TABS)[number];

/** The tab of `/settings?tab=…`; an unknown or missing one opens General. */
export const settingsTab = (v: string | null): Tab => TABS.find((tab) => tab === v) ?? 'general';

/** The tab a key moves to from `tab` (the arrows wrap around), or null for any other key. */
export function tabForKey(tab: Tab, key: string): Tab | null {
  const i = TABS.indexOf(tab);
  const n = TABS.length;
  if (key === 'ArrowRight') return TABS[(i + 1) % n];
  if (key === 'ArrowLeft') return TABS[(i + n - 1) % n];
  if (key === 'Home') return TABS[0];
  if (key === 'End') return TABS[n - 1];
  return null;
}

/**
 * Settings (backlog T1): one card of tabs. The tab is in the address, so reload, Back and links keep it. The account
 * (ADR 0028) is in General; the preferences are saved in this browser.
 */
export function SettingsView() {
  const { t } = useT();
  const navigate = useNavigate();
  const current = settingsTab(useQueryParam('tab'));
  const open = (tab: Tab) => {
    if (tab !== current) navigate(`${ROUTES.settings}?tab=${tab}`);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const to = tabForKey(current, e.key);
    if (!to) return;
    e.preventDefault();
    open(to);
    document.getElementById(`settings-tab-${to}`)?.focus(); // focus follows the tab, not its content
  };
  return (
    <div className="border-border bg-card max-w-4xl overflow-hidden rounded-xl border shadow-sm">
      {/* On a narrow screen the tabs scroll in their own row, not the page. */}
      <div
        role="tablist"
        aria-label={t('settings.tabs')}
        className="border-border flex overflow-x-auto border-b px-1"
      >
        {TABS.map((tab) => {
          const on = tab === current;
          return (
            <button
              key={tab}
              id={`settings-tab-${tab}`}
              type="button"
              role="tab"
              aria-selected={on}
              aria-controls={on ? 'settings-panel' : undefined}
              tabIndex={on ? 0 : -1}
              onClick={() => open(tab)}
              onKeyDown={onKeyDown}
              className={`h-11 shrink-0 px-4 text-sm font-medium whitespace-nowrap focus-visible:-outline-offset-2 ${on ? 'text-foreground shadow-[inset_0_-2px_0_var(--color-primary)]' : 'text-muted-foreground hover:text-foreground'}`}
            >
              {t(`settings.tab.${tab}`)}
            </button>
          );
        })}
      </div>
      <div
        id="settings-panel"
        role="tabpanel"
        aria-labelledby={`settings-tab-${current}`}
        tabIndex={0}
        className="focus-visible:-outline-offset-2"
      >
        {current === 'general' ? (
          <General />
        ) : current === 'appearance' ? (
          <Appearance />
        ) : (
          <TabEmpty tab={current} />
        )}
      </div>
    </div>
  );
}
