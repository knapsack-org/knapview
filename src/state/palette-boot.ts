/** Theme ids and the pre-paint script; no React here, so the root layout (a server component) can import it. */
/** The 20 GB palettes, in the design system's order (app/globals.css holds their light and dark colours). */
export const PALETTES = [
  'zinc-minimal',
  'ocean-blue',
  'midnight-indigo',
  'violet-haze',
  'teal-lagoon',
  'emerald-calm',
  'sunset-orange',
  'amber-honey',
  'rose-quartz',
  'magenta-pop',
  'navy-banking',
  'sky-fresh',
  'mocha-earth',
  'sage-garden',
  'lavender-mist',
  'high-contrast-ink',
  'cyber-neon',
  'graphite-dev',
  'nordic-frost',
  'espresso-gold',
] as const;
export type Palette = (typeof PALETTES)[number];
export const DEFAULT_PALETTE: Palette = 'zinc-minimal';

export const PALETTE_KEY = 'kbv.palette';

/** Runs in <head> before first paint so a saved theme never flashes the default colours. */
export const PALETTE_BOOT_SCRIPT = `try{var p=localStorage.getItem('${PALETTE_KEY}');if(${JSON.stringify(PALETTES)}.indexOf(p)>=0)document.documentElement.dataset.palette=p}catch(e){}`;
