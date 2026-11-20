export type Locale = 'en' | 'fr';

const TAG: Record<Locale, string> = { en: 'en-GB', fr: 'fr-FR' };

export interface Format {
  /** Text shown for a missing value (N-4). */
  na: string;
  num(v: number | null | undefined, maxDigits?: number): string;
  int(v: number | null | undefined): string;
  pct(v: number | null | undefined, digits?: number): string;
  /** Duration given in seconds, with an adaptive unit (X-3). */
  dur(seconds: number | null | undefined): string;
  bytes(v: number | null | undefined): string;
  ratio(v: number | null | undefined): string;
  date(iso: string): string;
}

const ok = (v: number | null | undefined): v is number => typeof v === 'number' && Number.isFinite(v);

export function makeFormat(locale: Locale): Format {
  const tag = TAG[locale];
  const na = locale === 'fr' ? 'n/d' : 'n/a';
  const nf = (max: number, min = 0) =>
    new Intl.NumberFormat(tag, { maximumFractionDigits: max, minimumFractionDigits: min });
  const sig = new Intl.NumberFormat(tag, { maximumSignificantDigits: 3 });
  const sp = locale === 'fr' ? ' ' : ' ';

  return {
    na,
    num: (v, maxDigits = 2) => (ok(v) ? nf(maxDigits).format(v) : na),
    int: (v) => (ok(v) ? nf(0).format(v) : na),
    pct: (v, digits = 2) => (ok(v) ? `${nf(digits, digits).format(v)}${sp}%` : na),
    dur: (s) => {
      if (!ok(s)) return na;
      const a = Math.abs(s);
      if (a === 0) return `0${sp}s`;
      if (a < 1e-6) return `${sig.format(s * 1e9)}${sp}ns`;
      if (a < 1e-3) return `${sig.format(s * 1e6)}${sp}µs`;
      if (a < 1) return `${sig.format(s * 1e3)}${sp}ms`;
      return `${sig.format(s)}${sp}s`;
    },
    bytes: (v) => {
      if (!ok(v)) return na;
      const a = Math.abs(v);
      const units = locale === 'fr' ? ['o', 'ko', 'Mo', 'Go'] : ['B', 'kB', 'MB', 'GB'];
      if (a < 1000) return `${nf(0).format(v)}${sp}${units[0]}`;
      if (a < 1e6) return `${sig.format(v / 1e3)}${sp}${units[1]}`;
      if (a < 1e9) return `${sig.format(v / 1e6)}${sp}${units[2]}`;
      return `${sig.format(v / 1e9)}${sp}${units[3]}`;
    },
    ratio: (v) => (ok(v) ? `×${sp}${sig.format(v)}` : na),
    date: (iso) => {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return iso;
      return new Intl.DateTimeFormat(tag, { dateStyle: 'medium', timeStyle: 'short' }).format(d);
    },
  };
}
