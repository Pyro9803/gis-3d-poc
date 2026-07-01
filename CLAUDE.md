# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

**Factory Twin** — a GIS + 3D digital-twin web dashboard for factory IoT monitoring. An
overview map shows 3 factories (Bắc Ninh, Hải Phòng, HCM); drilling into **Bắc Ninh** reveals
its GIS layout — boundary, 5 zones (3 production + warehouse + operation building), ~10
assets, ~18 sensors. Sensor values update live (auto-jitter + an automatic fault engine that
drives sensors across thresholds on their own), and threshold-based status rolls up
**sensor → asset → zone → site**. Clicking a zone opens a month/quarter analytics dashboard.

Stack: React 19 + TypeScript + Vite 8, Tailwind v3, MapTiler SDK (MapLibre GL), React Three
Fiber (Three.js), Zustand, Framer Motion.

> This app was pivoted from an EV-charging twin to a factory twin (see `docs/gis-factory-plan.pdf`).
> If you find any lingering EV-domain references (stations/stalls/charging), they are stragglers to remove.

## Commands

`npm run dev` / `npm run build` **fail on this Windows machine** (`vite` not resolved on PATH). Invoke binaries via node directly:

```bash
node node_modules/vite/bin/vite.js              # dev server → :5173 (or next free port)
node node_modules/vite/bin/vite.js build        # production bundle
node node_modules/typescript/bin/tsc -b         # type-check
node node_modules/eslint/bin/eslint.js src      # lint
```

There is **no test runner**. The verification gate is: clean `tsc -b` + clean eslint + a
successful vite build. For data-flow logic you can transpile the pure modules
(`services/*`, `lib/*`, `data/*` — none import `import.meta`) with
`tsc <files> --outDir /tmp/x --module esnext --moduleResolution bundler --skipLibCheck --ignoreConfig`,
append `.js` to the emitted relative imports, and exercise `createModel/tickModel(model, tickCount)` in Node.

For visual checks of the 3D twin, `node scripts/shot3d.cjs <out.png>` drives Chrome via
`playwright-core` — it opens the app, enters Bắc Ninh, clicks **Xem 3D**, and screenshots.
Note the hardcoded `URL`/port (`:5199`) and Chrome path — adjust to your running dev server.

Gotchas:
- Vite 8 uses the `rolldown` bundler; its win32 native binding can be missing (npm optional-deps bug → "Cannot find native binding"). Fix: `npm install @rolldown/binding-win32-x64-msvc@<version> --no-save` matching `node_modules/rolldown/package.json`. Durable fix: clean reinstall.
- MapTiler SDK occasionally logs a non-fatal `migrateProjection` TypeError on map load — safe to ignore.

## Config & environment

- `src/config.ts`: `MAPTILER_KEY` from `VITE_MAPTILER_KEY` (`.env`), plus `OVERVIEW` and
  `SITE_CAMERA` camera presets and `HAS_KEY`.
- Without a key the map shows a setup notice (`MissingKeyNotice`); panels, simulator, and 3D still run from the store.

## Architecture — the load-bearing ideas

**Single Zustand store + one 1 Hz tick** (`src/store/useStore.ts`). `App.tsx` runs
`setInterval(store.tick, 1000)` — the only clock. Map markers, zone choropleth, panels, and
the 3D twin all render from this store. Each `tick` recomputes `model`, `kpis`
(`computeKpis`), and `alerts` (`deriveAlerts`) together — never derive these ad hoc in a
component. Backend-swap seam: replace the jitter in `tickModel()` (which calls
`recomputeStatuses()` internally) with a real feed. `tickets`/`setTicketStatus` (seeded from
`services/operatorData.ts`) back a maintenance-ticket operator console — currently store-only
scaffolding, not yet rendered.

**Domain model is Site → Zone → Asset → Sensor** (`src/types/index.ts`). Sensors carry a
`value`, `unit`, `threshold`, and a `baseline` (sim setpoint). `lib/thresholds.ts:evaluate()`
maps a value to a `Status` (`normal|warning|critical|offline`); `lib/status.ts:rollup()`
takes the worst child status (a live warning/critical outranks offline; empty ⇒ normal so
unmonitored assets stay neutral). `services/mockData.ts:recomputeStatuses()` re-derives
asset/zone/site status from sensors on every change — **never store rolled-up status as a
seed**; derive it.

**Two randomness regimes — keep them separate.** `tickModel()` uses `Math.random` for live
jitter, mean-reverting each numeric sensor toward its `baseline`. Historical/chart series use
the *deterministic* seeded RNG in `lib/seed.ts` (`mulberry32`/`hashSeed`) so sparklines don't
flicker. Never put `Math.random` into a seeded/charted path.

**Alerts arise organically via an automatic fault engine** (`services/faultEngine.ts`). A
deterministic `tickCount`-driven timeline (`masterPeriod` ticks, one fault active at a time)
hands `tickModel(model, tickCount)` an envelope `p∈[0,1]` + target per faulting sensor; the
tick lerps the *effective* baseline toward the target, so mean-reversion pulls the live value
smoothly across its threshold and back (door sensors are forced Open mid-window). No clicks —
`SimulatorPanel` is a read-only live status (`currentFault(tickCount)`). The brief's three
demos are encoded as faults in `FAULTS` (motor vibration, zone overheat, warehouse door).

**Two-dock panel layout** (both wired in `App.tsx`, plus `shell/KpiHeader` top strip and
`shell/TopBar`). The **right dock** is `panels/DetailPanel` — a selection-driven switch
(`OverviewPanel` in overview view; else `SensorPanel`/`AssetPanel`/`ZonePanel`/`SitePanel` by
deepest current selection). The **left dock** is analytics, gated by `view`:
`OverviewAnalyticsPanel` → `NetworkDashboard` (all-factories) in overview, and
`ZoneAnalyticsPanel` → `ZoneDashboard` (selected zone) in site view.

**Analytics dashboards are deterministic synthetic aggregates.** Live `history` is only ~48
ticks, so month/quarter (`Granularity`) series come from seeded generators (`lib/seed.ts`,
never `Math.random`): `services/zoneAnalytics.ts` for the zone dashboard and
`services/networkAnalytics.ts` for the network dashboard. Both render the shared chart kit in
`components/charts/` (`LineChart`, `Donut`, `RankBars`, `Sparkline`, `Gauge`, `HeatGrid`) plus
`components/analytics/` tiles — current per-factory numbers stay live from the store, only the
history is seeded.

**Map updates imperatively, outside React** (`src/components/map/MapCanvas.tsx`). Mount the
map once, then `useStore.subscribe(...)` callbacks diff state and repaint. `syncAll()` runs
every state change: site/asset/sensor markers are **DOM markers** (`map/markers.ts`, shown/
hidden by `view` + `layers`); the factory boundary and zone choropleth are **GL polygon
layers** toggled via `setLayoutProperty('visibility', …)` and colored by `statusColor[status]`.
Two `view` states: `overview` (3 site markers) and `site` (Bắc Ninh layout). Camera flies
between them.

**Layer toggles** (`layers/LayerControl.tsx` → `store.layers`) drive both GL-layer visibility
and marker `display`. The Alerts layer pulses non-normal markers and emphasizes alerting zones.

## Coordinates & conventions

- Coordinates are `[lng, lat]` everywhere (MapLibre order) — watch for swaps.
- In 3D (`site3d/FactoryScene.tsx`), `[lng,lat]` is projected to local scene XZ via
  meters-per-degree at the site latitude, scaled `1 unit ≈ 10 m`, north = `-z`.
- Status colors (single enum, spec §8): normal green `#16a34a`, warning amber `#f59e0b`,
  critical red `#dc2626`, offline gray `#6b7280` — defined once in `lib/status.ts`.
- UI strings are Vietnamese (matches the brief). Tailwind tokens (`text-sys-blue`,
  `bg-surface-grouped`, `material`, `console`) live in `tailwind.config.js` / `index.css`.
- Comment sparingly, in English — only for non-obvious logic.
- ESLint enforces `react-refresh/only-export-components`: keep non-component helpers out of
  `.tsx` component files (e.g. `panels/format.ts` vs `panels/parts.tsx`).
