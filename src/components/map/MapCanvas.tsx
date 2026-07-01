import { useEffect, useRef } from 'react'
import { Map as MTMap, MapStyle, Marker, config } from '@maptiler/sdk'
import { useStore } from '../../store/useStore'
import type { AppState } from '../../store/useStore'
import { MAPTILER_KEY, OVERVIEW, SITE_CAMERA, HAS_KEY } from '../../config'
import { statusColor } from '../../lib/status'
import {
  buildAssetPin,
  buildSensorPin,
  buildSitePin,
  updateAssetPin,
  updateSensorPin,
  updateSitePin,
} from './markers'

config.apiKey = MAPTILER_KEY

const ZONE_SRC = 'factory-zones'
const BOUNDARY_SRC = 'factory-boundary'
const SENSOR_LINK_SRC = 'sensor-links'

type Entry = { marker: Marker; el: HTMLDivElement }

export function MapCanvas() {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MTMap | null>(null)
  const siteMarkers = useRef<Record<string, Entry>>({})
  const assetMarkers = useRef<Record<string, Entry>>({})
  const sensorMarkers = useRef<Record<string, Entry>>({})
  const readyRef = useRef(false)

  useEffect(() => {
    if (!containerRef.current || !HAS_KEY) return
    const map = new MTMap({
      container: containerRef.current,
      style: MapStyle.STREETS,
      center: OVERVIEW.center,
      zoom: OVERVIEW.zoom,
      pitch: OVERVIEW.pitch,
      bearing: OVERVIEW.bearing,
      maxPitch: 70,
      navigationControl: false,
      geolocateControl: false,
    })
    mapRef.current = map

    map.on('load', () => {
      readyRef.current = true
      const state = useStore.getState()
      addBoundary(map)
      addZoneChoropleth(map)
      addSensorLinks(map, state)

      // Site markers (overview).
      for (const site of state.model.sites) {
        const el = buildSitePin()
        el.addEventListener('click', (e) => {
          e.stopPropagation()
          if (site.detailed) useStore.getState().enterSite(site.id)
        })
        const marker = new Marker({ element: el, anchor: 'bottom' }).setLngLat([site.lng, site.lat]).addTo(map)
        siteMarkers.current[site.id] = { marker, el }
      }

      // Asset + sensor markers (detailed site).
      for (const a of state.model.assets) {
        const el = buildAssetPin()
        el.addEventListener('click', (e) => {
          e.stopPropagation()
          useStore.getState().selectAsset(a.id)
        })
        const marker = new Marker({ element: el }).setLngLat([a.lng, a.lat]).addTo(map)
        assetMarkers.current[a.id] = { marker, el }
      }
      for (const s of state.model.sensors) {
        const pos = sensorPosition(s.id, state)
        if (!pos) continue
        const el = buildSensorPin()
        el.addEventListener('click', (e) => {
          e.stopPropagation()
          useStore.getState().selectSensor(s.id)
        })
        const marker = new Marker({ element: el }).setLngLat(pos).addTo(map)
        sensorMarkers.current[s.id] = { marker, el }
      }

      map.on('click', `${ZONE_SRC}-fill`, (e) => {
        if (useStore.getState().view !== 'site') return
        const id = (e.features?.[0]?.properties as { id?: string } | undefined)?.id
        if (id) useStore.getState().selectZone(id)
      })
      // Double-click a zone → open the 3D scene (preventDefault stops map zoom).
      map.on('dblclick', `${ZONE_SRC}-fill`, (e) => {
        if (useStore.getState().view !== 'site') return
        e.preventDefault()
        const id = (e.features?.[0]?.properties as { id?: string } | undefined)?.id
        if (id) useStore.getState().selectZone(id)
        useStore.getState().open3D()
      })
      map.on('mouseenter', `${ZONE_SRC}-fill`, () => {
        if (useStore.getState().view === 'site') map.getCanvas().style.cursor = 'pointer'
      })
      map.on('mouseleave', `${ZONE_SRC}-fill`, () => {
        map.getCanvas().style.cursor = ''
      })

      syncAll(map, useStore.getState(), { siteMarkers, assetMarkers, sensorMarkers })
    })

    map.on('click', () => {
      const st = useStore.getState()
      if (st.view === 'site') st.selectZone(null)
    })

    return () => {
      map.remove()
      mapRef.current = null
      siteMarkers.current = {}
      assetMarkers.current = {}
      sensorMarkers.current = {}
      readyRef.current = false
    }
  }, [])

  // Repaint markers + layers on every state change (live tick, selection, toggles, view).
  useEffect(() => {
    const unsub = useStore.subscribe((state) => {
      const map = mapRef.current
      if (!readyRef.current || !map) return
      syncAll(map, state, { siteMarkers, assetMarkers, sensorMarkers })
    })
    return unsub
  }, [])

  // Camera: enter site / back to overview.
  useEffect(() => {
    const unsub = useStore.subscribe((state, prev) => {
      const map = mapRef.current
      if (!readyRef.current || !map || state.view === prev.view) return
      if (state.view === 'site') {
        const site = state.model.sites.find((s) => s.id === state.selectedSiteId)
        const center = site ? ([site.lng, site.lat] as [number, number]) : SITE_CAMERA.center
        map.flyTo({ center, zoom: SITE_CAMERA.zoom, pitch: SITE_CAMERA.pitch, bearing: SITE_CAMERA.bearing, duration: 1600, essential: true })
      } else {
        const sites = state.model.sites
        map.fitBounds(boundsOf(sites.map((s) => [s.lng, s.lat])), {
          padding: 90,
          pitch: 0,
          bearing: 0,
          duration: 1400,
        })
      }
    })
    return unsub
  }, [])

  // Frame a selected zone.
  useEffect(() => {
    const unsub = useStore.subscribe((state, prev) => {
      const map = mapRef.current
      if (!readyRef.current || !map) return
      if (state.selectedZoneId === prev.selectedZoneId || !state.selectedZoneId) return
      const zone = state.model.zones.find((z) => z.id === state.selectedZoneId)
      if (zone) map.fitBounds(boundsOf(zone.polygon), { padding: rightPad(), pitch: 40, duration: 1000 })
    })
    return unsub
  }, [])

  if (!HAS_KEY) return <MissingKeyNotice />

  return <div ref={containerRef} className="absolute inset-0 h-full w-full" />
}

// A sensor sits on its asset (if any), else nudged inside its zone centroid.
function sensorPosition(sensorId: string, state: AppState): [number, number] | null {
  const sensor = state.model.sensors.find((s) => s.id === sensorId)
  if (!sensor) return null
  if (sensor.assetId) {
    const asset = state.model.assets.find((a) => a.id === sensor.assetId)
    if (asset) return jitterAround([asset.lng, asset.lat], sensorId)
  }
  const zone = state.model.zones.find((z) => z.id === sensor.zoneId)
  if (zone) return jitterAround(centroid(zone.polygon), sensorId)
  return null
}

// Spread co-located sensors a few meters apart so they don't fully overlap.
function jitterAround([lng, lat]: [number, number], seed: string): [number, number] {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0
  const a = (h % 360) * (Math.PI / 180)
  const r = 0.00012
  return [lng + Math.cos(a) * r, lat + Math.sin(a) * r]
}

function centroid(ring: [number, number][]): [number, number] {
  const n = ring.length
  return [ring.reduce((s, p) => s + p[0], 0) / n, ring.reduce((s, p) => s + p[1], 0) / n]
}

interface MarkerRefs {
  siteMarkers: React.RefObject<Record<string, Entry>>
  assetMarkers: React.RefObject<Record<string, Entry>>
  sensorMarkers: React.RefObject<Record<string, Entry>>
}

function show(el: HTMLDivElement, visible: boolean) {
  el.style.display = visible ? '' : 'none'
}

function syncAll(map: MTMap, state: AppState, refs: MarkerRefs) {
  const site = state.view === 'site'
  const { layers } = state

  // Sites: visible only in overview.
  for (const s of state.model.sites) {
    const entry = refs.siteMarkers.current[s.id]
    if (!entry) continue
    show(entry.el, !site)
    updateSitePin(entry.el, s, s.id === state.selectedSiteId)
  }

  // Assets — only the drilled-in site's.
  for (const a of state.model.assets) {
    const entry = refs.assetMarkers.current[a.id]
    if (!entry) continue
    show(entry.el, site && layers.assets && a.siteId === state.selectedSiteId)
    updateAssetPin(entry.el, a, a.id === state.selectedAssetId, layers.alerts)
  }

  // Sensors — only the drilled-in site's.
  for (const s of state.model.sensors) {
    const entry = refs.sensorMarkers.current[s.id]
    if (!entry) continue
    show(entry.el, site && layers.sensors && s.siteId === state.selectedSiteId)
    const owner = s.assetId ? state.model.assets.find((a) => a.id === s.assetId)?.name : undefined
    updateSensorPin(entry.el, s, s.id === state.selectedSensorId, layers.alerts, owner)
  }

  syncBoundary(map, state)
  syncZones(map, state)
  syncSensorLinks(map, state)
}

// Leader lines tying each sensor to its parent device, so the device→sensor
// relationship is legible on the map. Positions are static, so build them once.
function addSensorLinks(map: MTMap, state: AppState) {
  if (map.getSource(SENSOR_LINK_SRC)) return
  const features = []
  for (const s of state.model.sensors) {
    if (!s.assetId) continue
    const asset = state.model.assets.find((a) => a.id === s.assetId)
    const end = sensorPosition(s.id, state)
    if (!asset || !end) continue
    features.push({
      type: 'Feature' as const,
      properties: {},
      geometry: { type: 'LineString' as const, coordinates: [[asset.lng, asset.lat], end] },
    })
  }
  map.addSource(SENSOR_LINK_SRC, { type: 'geojson', data: { type: 'FeatureCollection', features } })
  map.addLayer({
    id: `${SENSOR_LINK_SRC}-line`,
    type: 'line',
    source: SENSOR_LINK_SRC,
    layout: { visibility: 'none', 'line-cap': 'round' },
    paint: { 'line-color': '#1c1c1e', 'line-width': 1, 'line-opacity': 0.32 },
  })
}

function syncSensorLinks(map: MTMap, state: AppState) {
  const id = `${SENSOR_LINK_SRC}-line`
  if (!map.getLayer(id)) return
  const vis = state.view === 'site' && state.layers.sensors && state.layers.assets ? 'visible' : 'none'
  map.setLayoutProperty(id, 'visibility', vis)
}

function boundaryFeature(ring: [number, number][]) {
  return {
    type: 'Feature' as const,
    properties: {},
    geometry: { type: 'Polygon' as const, coordinates: [[...ring, ring[0] ?? [0, 0]]] },
  }
}

function addBoundary(map: MTMap) {
  if (map.getSource(BOUNDARY_SRC)) return
  const first = useStore.getState().model.sites.find((s) => s.boundary)
  map.addSource(BOUNDARY_SRC, { type: 'geojson', data: boundaryFeature(first?.boundary ?? []) })
  map.addLayer({
    id: `${BOUNDARY_SRC}-line`,
    type: 'line',
    source: BOUNDARY_SRC,
    layout: { visibility: 'none', 'line-join': 'round' },
    paint: { 'line-color': '#1c1c1e', 'line-width': 2.5, 'line-dasharray': [2, 1.5], 'line-opacity': 0.7 },
  })
}

// The boundary source shows one factory at a time — swap its ring when the drilled-in
// site changes (not every tick).
let boundarySiteId: string | null = null
function syncBoundary(map: MTMap, state: AppState) {
  const id = `${BOUNDARY_SRC}-line`
  if (!map.getLayer(id)) return
  if (state.selectedSiteId !== boundarySiteId) {
    boundarySiteId = state.selectedSiteId
    const site = state.model.sites.find((s) => s.id === state.selectedSiteId)
    const src = map.getSource(BOUNDARY_SRC) as { setData?: (d: unknown) => void } | undefined
    src?.setData?.(boundaryFeature(site?.boundary ?? []))
  }
  const vis = state.view === 'site' && state.layers.boundary ? 'visible' : 'none'
  map.setLayoutProperty(id, 'visibility', vis)
}

function addZoneChoropleth(map: MTMap) {
  if (map.getSource(ZONE_SRC)) return
  const zones = useStore.getState().model.zones
  map.addSource(ZONE_SRC, {
    type: 'geojson',
    data: {
      type: 'FeatureCollection',
      features: zones.map((z) => ({
        type: 'Feature' as const,
        properties: { id: z.id, name: z.name },
        geometry: { type: 'Polygon' as const, coordinates: [[...z.polygon, z.polygon[0]]] },
      })),
    },
  })
  map.addLayer({
    id: `${ZONE_SRC}-fill`,
    type: 'fill-extrusion',
    source: ZONE_SRC,
    layout: { visibility: 'none' },
    paint: {
      'fill-extrusion-color': '#8e8e93',
      'fill-extrusion-opacity': 0.92,
      'fill-extrusion-height': 40,
      'fill-extrusion-base': 0,
    },
  })
  // Neutral roof cap sitting on top of the status-colored walls — adds building
  // massing on the map without the detail of the 3D interior.
  map.addLayer({
    id: `${ZONE_SRC}-roof`,
    type: 'fill-extrusion',
    source: ZONE_SRC,
    layout: { visibility: 'none' },
    paint: {
      'fill-extrusion-color': '#dadde2',
      'fill-extrusion-opacity': 0.96,
      'fill-extrusion-height': 46,
      'fill-extrusion-base': 40,
    },
  })
  map.addLayer({
    id: `${ZONE_SRC}-line`,
    type: 'line',
    source: ZONE_SRC,
    layout: { visibility: 'none', 'line-join': 'round' },
    paint: { 'line-color': '#ffffff', 'line-width': 1.5, 'line-opacity': 0.8 },
  })
}

// Per-kind base massing so zones read as distinct buildings on the map.
const KIND_H: Record<string, number> = { production: 46, warehouse: 62, operation: 34 }
const ROOF_CAP = 6

function syncZones(map: MTMap, state: AppState) {
  const fill = `${ZONE_SRC}-fill`
  const roof = `${ZONE_SRC}-roof`
  const line = `${ZONE_SRC}-line`
  if (!map.getLayer(fill)) return
  const visible = state.view === 'site' && state.layers.zones
  const vis = visible ? 'visible' : 'none'
  map.setLayoutProperty(fill, 'visibility', vis)
  map.setLayoutProperty(roof, 'visibility', vis)
  map.setLayoutProperty(line, 'visibility', vis)
  if (!visible) return

  // Color each extruded zone block by its rolled-up status.
  const colorExpr: (string | string[])[] = ['match', ['get', 'id']]
  for (const z of state.model.zones) colorExpr.push(z.id, statusColor[z.status])
  colorExpr.push('#8e8e93')
  map.setPaintProperty(fill, 'fill-extrusion-color', colorExpr as unknown as string)

  // Wall heights = per-kind base, raised for the selected zone (or alerting zones
  // when the alerts layer is on). The roof cap rides on top of each wall height.
  const wallExpr: (string | string[] | number)[] = ['match', ['get', 'id']]
  const capExpr: (string | string[] | number)[] = ['match', ['get', 'id']]
  for (const z of state.model.zones) {
    let h = KIND_H[z.kind] ?? 45
    if (state.selectedZoneId === z.id) h += 34
    else if (state.layers.alerts && z.status !== 'normal') h += 16
    wallExpr.push(z.id, h)
    capExpr.push(z.id, h + ROOF_CAP)
  }
  wallExpr.push(45)
  capExpr.push(45 + ROOF_CAP)
  map.setPaintProperty(fill, 'fill-extrusion-height', wallExpr as unknown as number)
  map.setPaintProperty(roof, 'fill-extrusion-base', wallExpr as unknown as number)
  map.setPaintProperty(roof, 'fill-extrusion-height', capExpr as unknown as number)

  const sel = state.selectedZoneId
  map.setPaintProperty(
    line,
    'line-width',
    sel ? (['case', ['==', ['get', 'id'], sel], 3, 1.2] as unknown as number) : 1.4,
  )
}

function boundsOf(ring: [number, number][]): [[number, number], [number, number]] {
  const lngs = ring.map((p) => p[0])
  const lats = ring.map((p) => p[1])
  return [
    [Math.min(...lngs), Math.min(...lats)],
    [Math.max(...lngs), Math.max(...lats)],
  ]
}

// Pad right so framed content lands left of the docked detail panel.
function rightPad() {
  const w = Math.min(window.innerWidth * 0.42, 460)
  return { top: 80, bottom: 80, left: 40, right: Math.round(w) + 24 }
}

function MissingKeyNotice() {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-surface-grouped p-6">
      <div className="material-thick max-w-md rounded-card p-6 shadow-card">
        <h2 className="text-lg font-semibold text-ink">MapTiler key needed</h2>
        <p className="mt-2 text-sm text-ink-secondary">
          Create a free key at{' '}
          <a className="text-sys-blue underline" href="https://www.maptiler.com/" target="_blank" rel="noreferrer">
            maptiler.com
          </a>{' '}
          (Account → API keys), then add a <code className="rounded bg-surface-grouped px-1">.env</code> file:
        </p>
        <pre className="mt-3 overflow-x-auto rounded-card bg-ink p-3 text-xs text-white">
          VITE_MAPTILER_KEY=your_key_here
        </pre>
        <p className="mt-2 text-xs text-ink-tertiary">Then restart the dev server.</p>
      </div>
    </div>
  )
}
