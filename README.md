# Knapview

Client-rendered web application (one `index.html`, React renders every page in the browser) that loads the JSON output of
[`knapsack-benchmark-matlab`](../knapsack-benchmark-matlab) and
[`knapsack-benchmark-python`](../knapsack-benchmark-python) and shows it as charts and tables.

It answers the two evaluation questions of the study from a run file: **how good** are the solutions
(gap to the optimum) and **how long** do they take, for the exact methods (`dp`, `bnb`, `ilp`) and the
QUBO variants (`qubo`, `qubo_chz`).

Run files are read in the browser and never uploaded. The optional server pages (Run benchmark,
Server runs, sign-in) talk to [knapsack-server](https://github.com/knapsack-org/knapsack-server) and
appear only when `VITE_API_BASE` is set (local stack: copy `.env.local.example` to `.env.local`).
The live site sets it (deploy workflow). With sign-in configured, `/` is a landing page open to all and the
dashboard (`/load` and every other page) needs sign-in; signing out returns to the landing page.

Specification: `C:\Vaults\knapsack\docs\shared\benchmark-viewer\specification.en.md` (also in French).

## Quick start

Requires Node.js 20 or later.

```
npm install
npm run dev        # http://localhost:3000
```

Then, on the **Load** page, drop (or choose) one run file from each project. A benchmark run writes raw
results; knapsack-server's `knapsack-output` turns them into the run file:

```
pnpm -C ..\knapsack-server knapsack-output ..\knapsack-benchmark-python\output\run-dd-mm-yy-hh-mm
```

With the server pages on, a finished server run is loaded with **Make active** (W-13) or opened from W-10 instead.

The `project` field of each file decides which slot it fills (MATLAB or Python). The switch in the top bar
chooses the **active run**; every page shows the active run only, except **Compare**, which needs both.
The loaded files are remembered in the browser (IndexedDB) until you remove them.

## Commands

| Command             | What it does                                                             |
| ------------------- | ------------------------------------------------------------------------ |
| `npm run dev`       | Vite development server with hot reload (port 3000)                      |
| `npm run build`     | Production build to `dist/` (`index.html`, `404.html`, hashed `assets/`) |
| `npm run preview`   | Serves `dist/` locally (Vite preview, port 3001)                         |
| `npm test`          | Unit and component tests (Vitest)                                        |
| `npm run typecheck` | TypeScript check                                                         |
| `npm run lint`      | ESLint                                                                   |
| `npm run format`    | Prettier                                                                 |

`dist/` needs a server that answers every page address with `index.html` (Vite preview does; on AWS the
CloudFront function rewrites extensionless paths to `/index.html`). It must be served over HTTP (not opened
as `file://`), because the page loads its scripts by absolute path.

## Deployment

Published at https://knapview.rafikadiche.com (`www.` redirects there): S3 + CloudFront in AWS,
created by the Terraform stack `knapview` of
[knapsack-org/infrastructure](https://github.com/knapsack-org/infrastructure).

- **Automatic:** `.github/workflows/deploy.yml` tests, builds and runs `scripts/deploy.sh` on every
  push to `main`, with AWS credentials from GitHub OIDC (no stored keys). It is skipped until the
  repository variables `AWS_DEPLOY_ROLE_ARN`, `AWS_REGION`, `KNAPVIEW_BUCKET` and
  `KNAPVIEW_DISTRIBUTION_ID` are set (values: `terraform output` of the stack).
- **By hand:** with AWS credentials and the same two `KNAPVIEW_*` variables exported,
  `npm run build && bash scripts/deploy.sh`.

## Pages

| Page                   | Route                        | Widgets           | Content                                                                               |
| ---------------------- | ---------------------------- | ----------------- | ------------------------------------------------------------------------------------- |
| Dataset › Create       | `/dataset/run`               | W-11 … W-13       | New run (signed in), live progress, result                                            |
| Dataset › Select       | `/dataset/select`            | W-10, W-15        | Server runs (signed in), load a result file                                           |
| Dataset › Active       | `/dataset/active`            | W-14, W-22        | Active dataset as W-11 shows it (environment and algorithm selection), instance sizes |
| Algorithms, Overview   | `/algorithms`                | W-20, W-30 … W-41 | Run summary, summary table, quality vs time, distributions, scaling, per family       |
| Algorithms, Details    | `/algorithms/details?id=bnb` | W-50 … W-55       | One algorithm across the instances                                                    |
| Instances, Overview    | `/instances`                 | W-62 … W-64       | Filters, instance × algorithm matrix, instance table                                  |
| Instances, Details     | `/instances/details?id=96`   | W-70 … W-76       | One instance: items, selections, results                                              |
| Instances, Correlation | `/instances/correlation`     | W-60, W-61        | Instance families, hardness check (total weight vs capacity)                          |
| Compare, Algorithms    | `/compare/algorithms`        | W-80 … W-89       | Head-to-head of the algorithms                                                        |
| Compare, Environments  | `/compare/environments`      | W-90 … W-95       | MATLAB vs Python: parity, differences, speed                                          |
| Documentation          | `/docs`                      | —                 | One entry per widget                                                                  |
| Settings               | `/settings`                  | —                 | Palette and interface language; Sign out is the menu entry below it                   |

Every chart has a tooltip, a **Show data** table, and **SVG / PNG / CSV** export. Charts with a time
axis have a **Log scale / Linear scale** toggle. The interface is available in English and French (choose on the **Settings** page). Navigation is a
collapsible side menu that becomes a drawer on phones.

## Structure

```
index.html           the one HTML page (palette boot script injected by vite.config.mts)
src/
  main.tsx           entry: fonts, globals.css (Tailwind theme tokens), router, providers
  routes.tsx         every page path → view (lazy-loaded per view)
  data/              schema.ts (zod), load.ts (parse + validate), normalize.ts, persist.ts (IndexedDB)
  domain/            selectors.ts, stats.ts, parity.ts, format.ts, colors.ts
  charts/            generic React + D3 charts: bar, box plot, histogram, scatter, line, heatmap
  components/        WidgetCard (export, data table), DataTable, Shell (side menu + top bar), small UI pieces
  views/             one file per page; each exports its widgets (W-xx) and the page view
  i18n/              en.ts, fr.ts, useT.tsx
  export/            svg.ts, png.ts, csv.ts
  state/             RunsProvider.tsx (loaded runs, active run)
  lib/               nav.tsx (the only file that imports from React Router besides main.tsx and routes.tsx)
tests/
  fixtures/          the two reference runs of 2026-11-14
  unit/              schema, loading, selectors, parity, statistics, formatting
  components/        every chart type and every page, rendered to static markup
```

Layer rule: `views → charts + components + domain → data`. Chart components know nothing about
knapsack; views know nothing about file parsing. D3 computes (scales, ticks, shapes, statistics) and
React renders every SVG element.

## Data rules worth knowing

- The list of algorithms and families is read from the file, never hard-coded. An algorithm id the
  viewer does not know gets a neutral colour and the generic widgets.
- `schema_version` must be `4`: `algorithms` lists objects
  `{id, label, description, short_label, exact, reference, config}` and `instance_config` gives the
  generator settings; server runs add a `server` block. A file whose `instance_set.file` is set has no weights or values: the server pages
  join them from the run's instance set before loading. Any other version (or a missing field) is
  rejected; re-run the benchmark to get a current file. Saved files that no longer load are
  forgotten on start-up.
- Array fields accept a scalar (MATLAB/Octave `jsonencode` collapses one-element arrays).
- Any numeric field may be `null`; it is shown as "n/a" and left out of the charts.
- `cost_ratio_vs_dp` in the run files is ignored (its CPU ratio is meaningless when CPU time is 0);
  time ratios are recomputed from `cost.wall_time_s`.
- Unknown keys of `details` are displayed as they are (Instance detail and Algorithm detail), so a
  modified `qubo_chz` that reports new fields needs no change in the viewer.

## Adding a widget

1. Put the calculation in `src/domain/` (with a unit test).
2. Write the widget in the page's file in `src/views/`, wrapped in `<WidgetCard id="W-xx" …>`, using
   a chart from `src/charts/`. Pass `data` so the widget gets its table view and CSV export.
3. Add the texts to `src/i18n/en.ts` and `src/i18n/fr.ts` (the compiler checks that both have every key).
