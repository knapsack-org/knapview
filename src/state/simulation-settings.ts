import { useState } from 'react';
import {
  COMPUTERS,
  DEFAULT_COMPUTER,
  ENVIRONMENTS,
  LIMITS,
  USE_CASES,
  type AccountRules,
  type ComputerId,
  type Environment,
  type UseCaseId,
} from '@/api/types';
import { useAuth } from '@/auth/AuthProvider';

/**
 * The numbers of simulations Settings offers. A Knapview rule: the server only checks the maximum (ADR 0034). No
 * account runs more than 100 (ADR 0033, 2026-12-03), so 500 and 1,000 are not offered.
 */
export const COUNT_CHOICES: readonly number[] = [10, 50, 100];

/** Algorithm settings that differ from the catalog's defaults, by algorithm. */
export type AlgorithmValues = Record<string, Record<string, number | boolean>>;

/**
 * What a user chose in Settings › Simulation (ADR 0034). It never gives access to anything: what the account, the
 * catalog or the use case does not allow is ignored when a run is planned, but stays saved.
 */
export interface SimulationSettings {
  count: number;
  /** null = every environment on offer. */
  environments: Environment[] | null;
  computers: Partial<Record<Environment, string>>;
  /** Deselected algorithms, so that a new one starts selected. */
  off: string[];
  config: AlgorithmValues;
}

export const DEFAULT_SETTINGS: SimulationSettings = {
  count: 100,
  environments: null,
  computers: {},
  off: [],
  config: {},
};

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Never fails: each part that cannot be read gets its default. */
export function parseSettings(raw: string | null): SimulationSettings {
  let v: unknown;
  try {
    v = JSON.parse(raw ?? '');
  } catch {
    return DEFAULT_SETTINGS;
  }
  if (!isObject(v)) return DEFAULT_SETTINGS;
  const environments = Array.isArray(v.environments)
    ? ENVIRONMENTS.filter((env) => (v.environments as unknown[]).includes(env))
    : [];
  const computers = isObject(v.computers) ? v.computers : {};
  return {
    count: COUNT_CHOICES.includes(v.count as number) ? (v.count as number) : DEFAULT_SETTINGS.count,
    environments: environments.length > 0 ? environments : null,
    computers: Object.fromEntries(
      ENVIRONMENTS.flatMap((env) => (typeof computers[env] === 'string' ? [[env, computers[env]]] : [])),
    ),
    off: Array.isArray(v.off) ? v.off.filter((id): id is string => typeof id === 'string') : [],
    config: isObject(v.config)
      ? Object.fromEntries(
          Object.entries(v.config).map(([id, values]) => [
            id,
            Object.fromEntries(
              Object.entries(isObject(values) ? values : {}).filter(
                (e): e is [string, number | boolean] => typeof e[1] === 'number' || typeof e[1] === 'boolean',
              ),
            ),
          ]),
        )
      : {},
  };
}

/** The choices the account and the use case allow, smallest first. */
export function countChoices(accountMax: number, useCase: UseCaseId | null): number[] {
  const rule = useCase ? USE_CASES[useCase].rules.count : undefined;
  return COUNT_CHOICES.filter(
    (n) =>
      n <= accountMax && (!rule || ('value' in rule ? n === rule.value : n >= rule.min && n <= rule.max)),
  );
}

/** The saved number if allowed, else the largest allowed choice below it, else the smallest; null = none is allowed. */
export function effectiveCount(saved: number, accountMax: number, useCase: UseCaseId | null): number | null {
  const allowed = countChoices(accountMax, useCase);
  if (allowed.includes(saved)) return saved;
  return allowed.filter((n) => n < saved).pop() ?? allowed[0] ?? null;
}

/** Without account rules (the server could not tell), only the server's own limit applies. */
export const accountMaxCount = (rules: AccountRules | null | undefined): number =>
  rules?.maxInstances ?? LIMITS.maxInstances;

/** The computers an account may ask for (ADR 0033). */
export const accountComputers = (rules: AccountRules | null | undefined) =>
  COMPUTERS.filter((c) => !rules || rules.computers.includes(c.id));

/** What the settings make of one run, once the account, the catalog and the use case have had their say. */
export interface RunPlan {
  /** null = no choice fits: the run cannot start. */
  count: number | null;
  environments: Environment[];
  /** One per environment of the run. */
  computers: Partial<Record<Environment, ComputerId>>;
}

/** `available`: the environments of the catalog the account may use. */
export function runPlan(
  settings: SimulationSettings,
  available: readonly Environment[],
  rules: AccountRules | null | undefined,
  useCase: UseCaseId | null,
): RunPlan {
  const chosen = available.filter((env) => settings.environments?.includes(env));
  const environments = chosen.length > 0 ? chosen : [...available];
  const offered = accountComputers(rules);
  return {
    count: effectiveCount(settings.count, accountMaxCount(rules), useCase),
    environments,
    computers: Object.fromEntries(
      environments.map((env) => [
        env,
        offered.find((c) => c.id === settings.computers[env])?.id ?? DEFAULT_COMPUTER,
      ]),
    ),
  };
}

const keyOf = (userId: string) => `kbv.simulation.${userId}`;
/** Settings this browser refused to store: they still hold until the page is reloaded. */
const unsaved = new Map<string, SimulationSettings>();

function read(userId: string | null): SimulationSettings {
  if (!userId) return DEFAULT_SETTINGS;
  try {
    return unsaved.get(userId) ?? parseSettings(localStorage.getItem(keyOf(userId)));
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function write(userId: string, settings: SimulationSettings) {
  try {
    localStorage.setItem(keyOf(userId), JSON.stringify(settings));
    unsaved.delete(userId);
  } catch {
    unsaved.set(userId, settings);
  }
}

/** The signed-in user's settings, and a change that is saved at once. Signed out: the defaults, and nothing is saved. */
export function useSimulationSettings(): [
  SimulationSettings,
  (change: (settings: SimulationSettings) => Partial<SimulationSettings>) => void,
] {
  const userId = useAuth().user?.profile.sub ?? null;
  const [state, setState] = useState(() => ({ userId, settings: read(userId) }));
  // Another user: read theirs during this render, so the previous user's settings never show.
  const current = state.userId === userId ? state : { userId, settings: read(userId) };
  if (current !== state) setState(current);
  const update = (change: (settings: SimulationSettings) => Partial<SimulationSettings>) => {
    if (!userId) return;
    // From storage, not from this render: two changes in a row (or another tab) must not undo each other.
    const before = read(userId);
    const settings = { ...before, ...change(before) };
    write(userId, settings);
    setState({ userId, settings });
  };
  return [current.settings, update];
}
