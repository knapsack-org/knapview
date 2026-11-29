import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { PALETTE_BOOT_SCRIPT } from './src/state/palette-boot.ts';

export default defineConfig({
  plugins: [
    react(),
    // Sets data-palette on <html> before first paint, so a saved theme never flashes the default colours.
    {
      name: 'palette-boot',
      transformIndexHtml: () => [{ tag: 'script', children: PALETTE_BOOT_SCRIPT, injectTo: 'head-prepend' }],
    },
  ],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // Libraries in their own chunk: it keeps its hash (and the browser cache) across app-only deploys. three stays out:
  // only the lazy 3D scene uses it (ADR 0031).
  build: {
    rolldownOptions: {
      output: { codeSplitting: { groups: [{ name: 'vendor', test: /node_modules[\\/](?!three[\\/])/ }] } },
    },
  },
  // Port 3000: knapsack-server's local CORS origin and the mock OIDC callbacks expect it.
  server: { port: 3000, strictPort: true },
  preview: { port: 3001, strictPort: true },
});
