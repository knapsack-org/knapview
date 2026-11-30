import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { PALETTES } from '@/state/palette-boot';

const src = fileURLToPath(new URL('../../src', import.meta.url));
const css = readFileSync(join(src, 'globals.css'), 'utf8');
const theme = /@theme \{([^}]*)\}/.exec(css)![1];

const ROLES =
  'background|foreground|card|popover|primary|secondary|muted|accent|highlight|destructive|success|warning|info|border|input|ring|sidebar';
const UTILITY = new RegExp(
  String.raw`(?<![\w-])(?:bg|text|border|ring|fill|stroke|outline|divide|decoration)-((?:${ROLES})(?:-[a-z]+)*)(?![\w-])`,
  'g',
);

/** WCAG contrast ratio of two #rrggbb colours. */
function contrast(a: string, b: string): number {
  const luminance = (hex: string) => {
    const [red, green, blue] = [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('colour tokens', () => {
  it('every colour utility has its token: Tailwind draws nothing for an unknown one', () => {
    const files = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.tsx'));
    const missing = new Set<string>();
    let used = 0;
    for (const file of files)
      for (const [, token] of readFileSync(join(src, file), 'utf8').matchAll(UTILITY)) {
        used++;
        if (!theme.includes(`--color-${token}:`)) missing.add(`${token} (${file})`);
      }
    expect(used).toBeGreaterThan(100); // the pattern still finds the utilities
    expect([...missing]).toEqual([]);
  });

  it('the Delete button (background on destructive) reads at 4.5:1 or more in every palette', () => {
    for (const id of PALETTES) {
      const start = css.indexOf(`\n[data-palette='${id}'] {`);
      const block = start < 0 ? '' : css.slice(start, css.indexOf('}', start));
      const of = (name: string) => {
        const value = new RegExp(`--color-${name}: (#[0-9a-fA-F]{6})`);
        return (value.exec(block) ?? value.exec(theme))![1];
      };
      expect(contrast(of('background'), of('destructive')), id).toBeGreaterThanOrEqual(4.5);
    }
  });
});
