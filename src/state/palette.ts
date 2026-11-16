'use client';

import { useSyncExternalStore } from 'react';
import { DEFAULT_PALETTE, PALETTE_KEY, PALETTES, type Palette } from './palette-boot';

/** Colour themes offered on the Settings page; their colours live in app/globals.css. */
export { PALETTES, type Palette };

const isPalette = (v: unknown): v is Palette => PALETTES.includes(v as Palette);

function read(): Palette {
  const p = document.documentElement.dataset.palette;
  return isPalette(p) ? p : DEFAULT_PALETTE;
}

function subscribe(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-palette'] });
  return () => observer.disconnect();
}

/** The current palette, read from <html data-palette> (the default while prerendering). */
export function usePalette(): Palette {
  return useSyncExternalStore(subscribe, read, () => DEFAULT_PALETTE);
}

export function setPalette(p: Palette): void {
  document.documentElement.dataset.palette = p;
  try {
    localStorage.setItem(PALETTE_KEY, p);
  } catch {
    /* private mode or blocked storage: the theme still applies for this visit */
  }
}
