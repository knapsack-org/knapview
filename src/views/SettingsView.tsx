import { useAuth } from '@/auth/AuthProvider';
import { PageTitle, Select } from '@/components/bits';
import type { Locale } from '@/domain/format';
import type { Key } from '@/i18n/en';
import { useT } from '@/i18n/useT';
import { PALETTES, setPalette, usePalette, type Palette } from '@/state/palette';

/** Each language is named in itself, so it can be found whatever the current language. */
const LANGUAGES: { value: Locale; name: string; code: string }[] = [
  { value: 'en', name: 'English', code: 'EN' },
  { value: 'fr', name: 'Français', code: 'FR' },
];

/** Palette names are the design system's names, the same in every language. */
const THEMES: Record<Palette, { name: string; description: Key }> = {
  'zinc-minimal': { name: 'Zinc Minimal', description: 'theme.zinc-minimal' },
  'ocean-blue': { name: 'Ocean Blue', description: 'theme.ocean-blue' },
  'midnight-indigo': { name: 'Midnight Indigo', description: 'theme.midnight-indigo' },
  'violet-haze': { name: 'Violet Haze', description: 'theme.violet-haze' },
  'teal-lagoon': { name: 'Teal Lagoon', description: 'theme.teal-lagoon' },
  'emerald-calm': { name: 'Emerald Calm', description: 'theme.emerald-calm' },
  'sunset-orange': { name: 'Sunset Orange', description: 'theme.sunset-orange' },
  'amber-honey': { name: 'Amber Honey', description: 'theme.amber-honey' },
  'rose-quartz': { name: 'Rose Quartz', description: 'theme.rose-quartz' },
  'magenta-pop': { name: 'Magenta Pop', description: 'theme.magenta-pop' },
  'navy-banking': { name: 'Navy Banking', description: 'theme.navy-banking' },
  'sky-fresh': { name: 'Sky Fresh', description: 'theme.sky-fresh' },
  'mocha-earth': { name: 'Mocha Earth', description: 'theme.mocha-earth' },
  'sage-garden': { name: 'Sage Garden', description: 'theme.sage-garden' },
  'lavender-mist': { name: 'Lavender Mist', description: 'theme.lavender-mist' },
  'high-contrast-ink': { name: 'High Contrast Ink', description: 'theme.high-contrast-ink' },
  'cyber-neon': { name: 'Cyber Neon', description: 'theme.cyber-neon' },
  'graphite-dev': { name: 'Graphite Dev', description: 'theme.graphite-dev' },
  'nordic-frost': { name: 'Nordic Frost', description: 'theme.nordic-frost' },
  'espresso-gold': { name: 'Espresso Gold', description: 'theme.espresso-gold' },
};

const isPalette = (v: string): v is Palette => (PALETTES as readonly string[]).includes(v);

const option = (selected: boolean) =>
  `flex cursor-pointer gap-3 rounded-lg border px-4 hover:bg-muted has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring ${selected ? 'border-primary' : 'border-border'}`;
const card = 'max-w-4xl rounded-xl border border-border bg-card p-6 shadow-sm';
const radio = 'size-4 shrink-0 accent-primary outline-none';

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
    <section aria-labelledby="settings-account" className={card}>
      <h2 id="settings-account" className="text-foreground text-xl font-semibold tracking-tight">
        {t('account.title')}
      </h2>
      <p className="text-muted-foreground mt-1 text-sm">
        {t(auth.user ? 'account.description' : 'account.guestDescription')}
      </p>
      <dl className="mt-4 grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2 text-sm">
        {facts.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-muted-foreground">{t(k)}</dt>
            <dd className="text-foreground font-medium">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Settings page: the account (ADR 0028), then application preferences saved in this browser. */
export function SettingsView() {
  const { t, locale, setLocale } = useT();
  const palette = usePalette();
  return (
    <div className="space-y-6">
      <PageTitle intro={t('page.settings.intro')} hint={t('page.settings.hint')} />
      <AccountSection />

      <section aria-labelledby="settings-theme" className={card}>
        <h2 id="settings-theme" className="text-foreground text-xl font-semibold tracking-tight">
          {t('theme.label')}
        </h2>
        <p className="text-muted-foreground mt-1 text-sm">{t('theme.description')}</p>
        <div className="mt-4">
          <Select
            label={t('theme.select')}
            value={palette}
            options={PALETTES.map((p) => ({ value: p, label: THEMES[p].name }))}
            onChange={(v) => isPalette(v) && setPalette(v)}
          />
        </div>
        {/* The chosen palette: its description and swatches, which take their colours from the palette itself. */}
        <div
          className="border-border mt-4 flex flex-col gap-2 rounded-lg border px-4 py-3.5 text-sm"
          aria-live="polite"
        >
          <span>
            <span className="text-foreground block font-semibold">{THEMES[palette].name}</span>
            <span className="text-muted-foreground block">{t(THEMES[palette].description)}</span>
          </span>
          <span aria-hidden="true" data-palette={palette} className="flex gap-1">
            <span className="border-border bg-background h-5 w-7 rounded-sm border" />
            {/* The side menu and widget headers use the dark variant. */}
            <span className="dark border-border bg-sidebar h-5 w-7 rounded-sm border" />
            <span className="bg-primary h-5 w-7 rounded-sm" />
            <span className="bg-highlight h-5 w-7 rounded-sm" />
          </span>
        </div>
      </section>

      <section aria-labelledby="settings-language" className={card}>
        <h2 id="settings-language" className="text-foreground text-xl font-semibold tracking-tight">
          {t('lang.label')}
        </h2>
        <p className="text-muted-foreground mt-1 text-sm">{t('lang.description')}</p>
        <fieldset className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] gap-3">
          <legend className="sr-only">{t('lang.label')}</legend>
          {LANGUAGES.map((l) => (
            <label
              key={l.value}
              lang={l.value}
              className={`${option(locale === l.value)} min-h-14 items-center`}
            >
              <input
                type="radio"
                name="language"
                value={l.value}
                checked={locale === l.value}
                onChange={() => setLocale(l.value)}
                className={radio}
              />
              <span className="flex flex-col text-sm">
                <span className="text-foreground font-semibold">{l.name}</span>
                <span className="text-muted-foreground">{l.code}</span>
              </span>
            </label>
          ))}
        </fieldset>
      </section>
    </div>
  );
}
