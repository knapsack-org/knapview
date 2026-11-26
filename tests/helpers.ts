import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseRun, type LoadedRun } from '@/data/load';

/** Reference runs of 2026-11-26 (11 algorithms, ADR 0023): local Octave 11.3 and Python 3.14 runs of the default configuration. */
export const FIXTURES = { matlab: 'run-matlab.json', python: 'run-python.json' } as const;

export function fixtureText(slot: keyof typeof FIXTURES): string {
  return readFileSync(fileURLToPath(new URL(`./fixtures/${FIXTURES[slot]}`, import.meta.url)), 'utf8');
}

export function fixtureObject(slot: keyof typeof FIXTURES): Record<string, unknown> {
  return JSON.parse(fixtureText(slot)) as Record<string, unknown>;
}

export function loadFixture(slot: keyof typeof FIXTURES): LoadedRun {
  const result = parseRun(fixtureText(slot), FIXTURES[slot]);
  if (!result.ok) throw new Error(`fixture ${slot} failed to load: ${JSON.stringify(result.issues)}`);
  return result.loaded;
}
