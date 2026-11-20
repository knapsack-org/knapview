'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { makeFormat, type Format, type Locale } from '@/domain/format';
import { en, type Key } from './en';
import { fr } from './fr';

const DICTIONARIES: Record<Locale, Record<Key, string>> = { en, fr };
const LOCALE_KEY = 'kbv.locale';

export type Translate = (key: Key, params?: Record<string, string | number>) => string;

export function translate(locale: Locale, key: Key, params?: Record<string, string | number>): string {
  const template = DICTIONARIES[locale][key] ?? en[key] ?? key;
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (m, name: string) => (name in params ? String(params[name]) : m));
}

interface I18nValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: Translate;
  /** Locale-aware number, duration and date formatting (X-7). */
  f: Format;
  /** Translated name of an instance family; unknown families are shown as written in the file. */
  family: (id: string) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

export function makeI18n(locale: Locale, setLocale: (l: Locale) => void = () => {}): I18nValue {
  const t: Translate = (key, params) => translate(locale, key, params);
  return {
    locale,
    setLocale,
    t,
    f: makeFormat(locale),
    family: (id) => {
      const key = `family.${id}`;
      return key in en ? t(key as Key) : id;
    },
  };
}

function readSaved(): Locale | null {
  try {
    const saved = localStorage.getItem(LOCALE_KEY);
    return saved === 'en' || saved === 'fr' ? saved : null;
  } catch {
    return null;
  }
}

const noSubscribe = () => () => {};

export function LanguageProvider({ children, initial = 'en' }: { children: ReactNode; initial?: Locale }) {
  // Saved language: null while prerendering and hydrating, so server and client markup match.
  const saved = useSyncExternalStore(noSubscribe, readSaved, () => null);
  const [chosen, setLocaleState] = useState<Locale | null>(null);
  const locale = chosen ?? saved ?? initial;

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    try {
      localStorage.setItem(LOCALE_KEY, l);
    } catch {
      /* ignore */
    }
  }, []);

  const value = useMemo(() => makeI18n(locale, setLocale), [locale, setLocale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useT(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useT must be used inside <LanguageProvider>');
  return ctx;
}
