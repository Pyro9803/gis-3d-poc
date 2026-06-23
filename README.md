# Factory Twin — GIS & 3D Digital Twin for Factory IoT

A web dashboard that visualizes a manufacturing network as a **GIS map + live IoT digital
twin**. Built as a capability demo: an overview map of **3 factories** (Bắc Ninh, Hải Phòng,
HCM), drilling into the **Bắc Ninh** site for a full GIS layout — factory boundary,
production zones, warehouse, operation building, ~10 assets, and ~18 sensors — with
threshold-based status that rolls up **sensor → asset → zone → site** in real time.

## What it does

- **Overview** — 3 factory markers with rolled-up status (Normal / Warning / Critical),
  sensor count and alert count. Bắc Ninh is the detailed demo site.
- **Site layout (Bắc Ninh)** — GIS map with the factory boundary polygon, 5 zones (3
  production + warehouse + operation building), asset markers placed in zones, and sensor
  markers. Toggle the **Boundary / Zones / Assets / Sensors / Alerts** layers.
- **Detail panels** — click any zone, asset, or sensor for a panel with live value, unit,
  status, last-update, related asset/zone, and a short trend chart.
- **IoT simulator** — buttons trigger the 3 demo scenarios; sensor → asset → zone → site
  status, marker colors, zone highlights, alerts, and trends all update live. A gentle
  auto-tick keeps numeric sensors breathing between scenarios.
- **3D twin** — a stylized 3D view of the Bắc Ninh layout: extruded zone blocks and simple
  per-type machine primitives, status-colored and clickable.

### Demo scenarios

1. **Motor A01 high vibration** — 2.8 → 6.2 mm/s ⇒ vibration sensor + Motor A01 + Zone A → Warning.
2. **Zone A overheat** — 38 → 52 °C ⇒ temp sensor + Zone A + Bắc Ninh site → Critical, zone highlighted.
3. **Warehouse door open** — Closed → Open ⇒ door sensor + warehouse → Warning ("Cửa nhà kho đang mở"); send Closed to clear.

## Tech Stack

| Concern   | Choice                                              |
| --------- | --------------------------------------------------- |
| Framework | React 19 + TypeScript + Vite                        |
| Styling   | Tailwind CSS v3 (Apple system tokens)               |
| Map / GIS | MapTiler SDK (MapLibre GL) — Streets style + 3D     |
| 3D twin   | React Three Fiber + drei (Three.js)                 |
| State     | Zustand (single store, 1 Hz tick)                   |
| Animation | Framer Motion (3D modal transitions)                |

## Getting Started

```bash
npm install

# Add your free MapTiler key (https://www.maptiler.com/ → Account → API keys)
cp .env.example .env
# edit .env → VITE_MAPTILER_KEY=your_key_here

npm run dev      # http://localhost:5173
npm run build    # type-check + production bundle
```

> The map needs a MapTiler key. Without one the app shows a setup notice; the panels,
> simulator, and 3D twin still run.

## Architecture

```
src/
├─ config.ts                 # MapTiler key + overview/site camera presets
├─ types/                    # Site, Zone, Asset, Sensor, Threshold, SiteKpis, Alert…
├─ data/
│  ├─ sites.ts               # 3 factory seeds (real coordinates)
│  └─ bacninh.ts             # boundary + 5 zones + ~10 assets + ~18 sensor seeds
├─ lib/
│  ├─ status.ts              # status colors + rollup(children)
│  ├─ thresholds.ts          # evaluate(value, threshold) → status
│  └─ seed.ts                # deterministic RNG for stable history
├─ services/
│  ├─ mockData.ts            # createModel, tickModel, recomputeStatuses, computeKpis, deriveAlerts
│  ├─ scenarios.ts           # applyScenario / resetScenarios (the 3 demos)
│  └─ operatorData.ts        # seed maintenance tickets
├─ store/useStore.ts         # model, view, selection, layers, scenarios, 1 Hz tick
└─ components/
   ├─ map/                    # MapCanvas (overview + site layout) + markers (site/asset/sensor)
   ├─ shell/TopBar.tsx        # brand, back-to-overview, live toggle
   ├─ panels/                 # Detail/Overview/Site/Zone/Asset/Sensor panels
   ├─ layers/LayerControl.tsx # 5 layer toggles
   ├─ iot/SimulatorPanel.tsx  # 3 scenario buttons + reset
   ├─ charts/                 # SVG chart primitives (Sparkline, LineChart, Gauge, Donut…)
   └─ site3d/                 # FactoryModal (R3F scene) + Machine primitives
```

**Data flow:** `App` runs `setInterval(tick, 1000)` → `store.tick()` jitters each numeric
sensor toward its baseline, re-evaluates each sensor's status against its threshold, then
rolls status up sensor → asset → zone → site and recomputes KPIs + alerts. The map markers,
zone choropleth, panels, and 3D twin all subscribe to the same store — one source of truth.

## Wiring a real backend

Replace the jitter in `tickModel()` with a WebSocket / MQTT feed pushing real sensor values
into the model, then call `recomputeStatuses()`. Every view already renders from the store,
so no UI changes are needed.
