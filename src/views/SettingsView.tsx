'use client';

import { PageTitle } from '@/components/bits';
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
  'graphite-dev': { name: 'Graphite Dev', description: 'theme.graphite-dev' },
  'nordic-frost': { name: 'Nordic Frost', description: 'theme.nordic-frost' },
  'high-contrast-ink': { name: 'High Contrast Ink', description: 'theme.high-contrast-ink' },
};

const option = (selected: boolean) =>
  `flex cursor-pointer gap-3 rounded-lg border px-4 hover:bg-muted has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring ${selected ? 'border-primary' : 'border-border'}`;
const card = 'max-w-4xl rounded-xl border border-border bg-card p-6 shadow-sm';
const radio = 'size-4 shrink-0 accent-primary outline-none';

/** Settings page: application preferences, saved in this browser. */
export function SettingsView() {
  const { t, locale, setLocale } = useT();
  const palette = usePalette();
  return (
    <div className="space-y-6">
      <PageTitle intro={t('page.settings.intro')} />

      <section aria-labelledby="settings-theme" className={card}>
        <h2 id="settings-theme" className="text-xl font-semibold tracking-tight text-foreground">
          {t('theme.label')}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{t('theme.description')}</p>
        <fieldset className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] gap-3">
          <legend className="sr-only">{t('theme.label')}</legend>
          {PALETTES.map((p) => (
            <label key={p} className={`${option(palette === p)} items-start py-3.5`}>
              <input type="radio" name="theme" value={p} checked={palette === p} onChange={() => setPalette(p)} className={`${radio} mt-0.5`} />
              <span className="flex min-w-0 flex-col gap-2 text-sm">
                <span>
                  <span className="block font-semibold text-foreground">{THEMES[p].name}</span>
                  <span className="block text-muted-foreground">{t(THEMES[p].description)}</span>
                </span>
                {/* The swatches take their colours from the palette itself, scoped to this element. */}
                <span aria-hidden="true" data-palette={p} className="flex gap-1">
                  <span className="h-5 w-7 rounded-sm border border-border bg-background" />
                  {/* The side menu and widget headers use the dark variant. */}
                  <span className="dark h-5 w-7 rounded-sm border border-border bg-sidebar" />
                  <span className="h-5 w-7 rounded-sm bg-primary" />
                  <span className="h-5 w-7 rounded-sm bg-highlight" />
                </span>
              </span>
            </label>
          ))}
        </fieldset>
      </section>

      <section aria-labelledby="settings-language" className={card}>
        <h2 id="settings-language" className="text-xl font-semibold tracking-tight text-foreground">
          {t('lang.label')}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{t('lang.description')}</p>
        <fieldset className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] gap-3">
          <legend className="sr-only">{t('lang.label')}</legend>
          {LANGUAGES.map((l) => (
            <label key={l.value} lang={l.value} className={`${option(locale === l.value)} min-h-14 items-center`}>
              <input type="radio" name="language" value={l.value} checked={locale === l.value} onChange={() => setLocale(l.value)} className={radio} />
              <span className="flex flex-col text-sm">
                <span className="font-semibold text-foreground">{l.name}</span>
                <span className="text-muted-foreground">{l.code}</span>
              </span>
            </label>
          ))}
        </fieldset>
      </section>
    </div>
  );
}
