import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { parseRun, type LoadedRun, type LoadResult } from '@/data/load';
import { SLOTS, type Slot } from '@/data/normalize';
import { loadSaved, removeSaved, saveRun } from '@/data/persist';
import type { Run } from '@/data/schema';

type Runs = Partial<Record<Slot, LoadedRun>>;

interface RunsContextValue {
  /** False until the runs remembered in the browser have been restored. */
  ready: boolean;
  /** The loaded runs, with every algorithm. */
  runs: Runs;
  /** The loaded runs restricted to the algorithms selected in W-14. */
  shown: Runs;
  activeSlot: Slot | null;
  /** The active run restricted to the selected algorithms: what the analysis pages show. */
  active: LoadedRun | null;
  /** The active run with every algorithm (W-14 lists them all, W-30 checks the summary on it). */
  activeFull: LoadedRun | null;
  /** Slots holding the active dataset: the same server run as the active slot (CLI files, without one, count as one). */
  datasetSlots: Slot[];
  /** Every environment holds the active dataset, so Compare Environments has two runs of it to compare. */
  comparable: boolean;
  /** Algorithm ids left out of the analysis pages, the same for both runs. */
  hidden: ReadonlySet<string>;
  setShown: (algo: string, shown: boolean) => void;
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

const HIDDEN_KEY = 'kbv.hidden';

const readHidden = (): Set<string> => {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(HIDDEN_KEY) ?? '[]');
    return new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
};

const writeHidden = (hidden: Set<string>) => {
  try {
    localStorage.setItem(HIDDEN_KEY, JSON.stringify([...hidden]));
  } catch {
    /* ignore */
  }
};

/** Server run id in the name `fetchRunFiles` gives a run opened from W-10 or W-13 (`run-<id>-<env>.json`). */
const OPENED_ID = /^run-([0-9A-HJKMNP-TV-Z]{26})-/;

/**
 * The dataset a loaded run belongs to: the W-10 row it was opened from (uploads included, ADR 0022), else the server
 * run in its own `server` block; a CLI file loaded in W-15 has none (null).
 */
export const datasetOf = (r: LoadedRun | null | undefined): string | null =>
  r ? (OPENED_ID.exec(r.fileName)?.[1] ?? r.run.server?.run_id ?? null) : null;

/** Active slot after opening a run held in `slots`: the current one when the run has it, else the run's first. */
export const slotAfterOpen = (active: Slot | null, slots: Slot[]): Slot | null =>
  active && slots.includes(active) ? active : (slots[0] ?? null);

/** The run without the hidden algorithms; the reference algorithm always stays. */
export function showOnly(run: Run, hidden: ReadonlySet<string>): Run {
  const algorithms = run.algorithms.filter((a) => !hidden.has(a) || a === run.reference_algorithm);
  return algorithms.length === run.algorithms.length ? run : { ...run, algorithms };
}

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
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());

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
      setHidden(readHidden());
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [initial]);

  // Saved in one place, once the remembered runs are restored (before that, null would erase the saved slot).
  // Writing it inside the state updaters below ran out of order with setActive, so a reload brought back the old slot.
  useEffect(() => {
    if (ready) writeActive(activeSlot);
  }, [ready, activeSlot]);

  const setActive = useCallback((slot: Slot) => setActiveSlot(slot), []);

  const loadText = useCallback((text: string, fileName: string): LoadResult => {
    const result = parseRun(text, fileName);
    if (result.ok) {
      const { loaded } = result;
      setRuns((current) => ({ ...current, [loaded.slot]: loaded }));
      setActiveSlot((current) => current ?? loaded.slot);
      void saveRun({ slot: loaded.slot, fileName, text });
    }
    return result;
  }, []);

  const remove = useCallback((slot: Slot) => {
    setRuns((current) => {
      const next = { ...current };
      delete next[slot];
      setActiveSlot((active) =>
        active === slot ? (SLOTS.find((s) => s !== slot && next[s]) ?? null) : active,
      );
      return next;
    });
    void removeSaved(slot);
  }, []);

  const setShown = useCallback((algo: string, shown: boolean) => {
    setHidden((current) => {
      const next = new Set(current);
      if (shown) next.delete(algo);
      else next.add(algo);
      writeHidden(next);
      return next;
    });
  }, []);

  const shown = useMemo<Runs>(
    () =>
      Object.fromEntries(
        Object.entries(runs).map(([slot, r]) => [slot, { ...r, run: showOnly(r.run, hidden) }]),
      ),
    [runs, hidden],
  );

  const datasetSlots = useMemo(() => {
    const active = activeSlot ? runs[activeSlot] : undefined;
    if (!active) return [];
    return SLOTS.filter((s) => runs[s] && datasetOf(runs[s]) === datasetOf(active));
  }, [runs, activeSlot]);

  const value = useMemo<RunsContextValue>(
    () => ({
      ready,
      runs,
      shown,
      activeSlot,
      active: activeSlot ? (shown[activeSlot] ?? null) : null,
      activeFull: activeSlot ? (runs[activeSlot] ?? null) : null,
      datasetSlots,
      comparable: datasetSlots.length === SLOTS.length,
      hidden,
      setShown,
      setActive,
      loadText,
      remove,
    }),
    [ready, runs, shown, activeSlot, datasetSlots, hidden, setShown, setActive, loadText, remove],
  );

  return <RunsContext.Provider value={value}>{children}</RunsContext.Provider>;
}

export function useRuns(): RunsContextValue {
  const ctx = useContext(RunsContext);
  if (!ctx) throw new Error('useRuns must be used inside <RunsProvider>');
  return ctx;
}
