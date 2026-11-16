/** Theme ids and the pre-paint script; no React here, so the root layout (a server component) can import it. */
export const PALETTES = ['zinc-minimal', 'ocean-blue', 'graphite-dev', 'nordic-frost', 'high-contrast-ink'] as const;
export type Palette = (typeof PALETTES)[number];
export const DEFAULT_PALETTE: Palette = 'zinc-minimal';

export const PALETTE_KEY = 'kbv.palette';

/** Runs in <head> before first paint so a saved theme never flashes the default colours. */
export const PALETTE_BOOT_SCRIPT = `try{var p=localStorage.getItem('${PALETTE_KEY}');if(${JSON.stringify(PALETTES)}.indexOf(p)>=0)document.documentElement.dataset.palette=p}catch(e){}`;
