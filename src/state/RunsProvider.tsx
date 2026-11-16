'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { parseRun, type LoadedRun, type LoadResult } from '@/data/load';
import { SLOTS, type Slot } from '@/data/normalize';
import { loadSaved, removeSaved, saveRun } from '@/data/persist';

type Runs = Partial<Record<Slot, LoadedRun>>;

interface RunsContextValue {
  /** False until the runs remembered in the browser have been restored. */
  ready: boolean;
  runs: Runs;
  activeSlot: Slot | null;
  active: LoadedRun | null;
  setActive: (slot: Slot) => void;
  /** Validate a file's text and, when valid, store it in its project's slot (FR-01 to FR-03). */
  loadText: (text: string, fileName: string) => LoadResult;
  remove: (slot: Slot) => void;
}

const RunsContext = createContext<RunsContextValue | null>(null);

const ACTIVE_KEY = 'kbv.active';

const readActive = (): Slot | null => {
  try {
    const v = localStorage.getItem(ACTIVE_KEY);
    return v === 'matlab' || v === 'python' ? v : null;
  } catch {
    return null;
  }
};

const writeActive = (slot: Slot | null) => {
  try {
    if (slot) localStorage.setItem(ACTIVE_KEY, slot);
    else localStorage.removeItem(ACTIVE_KEY);
  } catch {
    /* ignore */
  }
};

export function RunsProvider({ children, initial }: { children: ReactNode; initial?: LoadedRun[] }) {
  const [runs, setRuns] = useState<Runs>(() => Object.fromEntries((initial ?? []).map((r) => [r.slot, r])));
  const [activeSlot, setActiveSlot] = useState<Slot | null>(initial?.[0]?.slot ?? null);
  const [ready, setReady] = useState(initial !== undefined);

  // FR-09: restore the files remembered in IndexedDB (client only, after hydration).
  useEffect(() => {
    if (initial !== undefined) return;
    let cancelled = false;
    void loadSaved().then((saved) => {
      if (cancelled) return;
      const restored: Runs = {};
      for (const s of saved) {
        const result = parseRun(s.text, s.fileName);
        if (result.ok) restored[result.loaded.slot] = result.loaded;
        else void removeSaved(s.slot); // e.g. a file saved before the viewer dropped schema_version 1
      }
      setRuns((current) => ({ ...restored, ...current }));
      setActiveSlot((current) => {
        if (current) return current;
        const wanted = readActive();
        if (wanted && restored[wanted]) return wanted;
        return SLOTS.find((s) => restored[s]) ?? null;
      });
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [initial]);

  const setActive = useCallback((slot: Slot) => {
    setActiveSlot(slot);
    writeActive(slot);
  }, []);

  const loadText = useCallback((text: string, fileName: string): LoadResult => {
    const result = parseRun(text, fileName);
    if (result.ok) {
      const { loaded } = result;
      setRuns((current) => ({ ...current, [loaded.slot]: loaded }));
      setActiveSlot((current) => {
        const next = current ?? loaded.slot;
        writeActive(next);
        return next;
      });
      void saveRun({ slot: loaded.slot, fileName, text });
    }
    return result;
  }, []);

  const remove = useCallback((slot: Slot) => {
    setRuns((current) => {
      const next = { ...current };
      delete next[slot];
      setActiveSlot((active) => {
        const fallback = active === slot ? (SLOTS.find((s) => s !== slot && next[s]) ?? null) : active;
        writeActive(fallback);
        return fallback;
      });
      return next;
    });
    void removeSaved(slot);
  }, []);

  const value = useMemo<RunsContextValue>(
    () => ({
      ready,
      runs,
      activeSlot,
      active: activeSlot ? (runs[activeSlot] ?? null) : null,
      setActive,
      loadText,
      remove,
    }),
    [ready, runs, activeSlot, setActive, loadText, remove],
  );

  return <RunsContext.Provider value={value}>{children}</RunsContext.Provider>;
}

export function useRuns(): RunsContextValue {
  const ctx = useContext(RunsContext);
  if (!ctx) throw new Error('useRuns must be used inside <RunsProvider>');
  return ctx;
}
