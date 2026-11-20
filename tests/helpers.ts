import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseRun, type LoadedRun } from '@/data/load';

/** Reference runs of 2026-11-18, schema_version set to 4 until plan P8 regenerates them (see docs: benchmark-viewer specification, section 10). */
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
