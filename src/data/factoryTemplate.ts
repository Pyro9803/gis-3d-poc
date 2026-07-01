import {
  ASSET_SEEDS,
  SENSOR_SEEDS,
  ZONE_SEEDS,
  type AssetSeed,
  type SensorSeed,
  type ZoneSeed,
} from './bacninh'

// Rearranges Bắc Ninh's blueprint (zones/assets/sensors) onto a clean grid at a new
// origin, so Hải Phòng and HCM reuse the exact same content in a different spatial order.
// Zones become uniform cells; each machine keeps its normalized position within its zone.

export type Cell = { col: number; row: number }
export type Arrangement = Record<string, Cell>

export type SiteZoneSeed = ZoneSeed & { siteId: string }
export type SiteAssetSeed = AssetSeed & { siteId: string }
export type SiteSensorSeed = SensorSeed & { siteId: string }

export interface BuiltFactory {
  zones: SiteZoneSeed[]
  assets: SiteAssetSeed[]
  sensors: SiteSensorSeed[]
  boundary: [number, number][]
}

const CELL_W = 0.0016 // zone width in degrees lng (~165 m)
const CELL_H = 0.0012 // zone height in degrees lat (~133 m)
const GAP = 0.0004 // spacing between zone cells
const MARGIN = 0.14 // keep machines this fraction inside the zone walls
const PAD = 0.0003 // boundary margin around the grid

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

function bbox(ring: [number, number][]) {
  const xs = ring.map((p) => p[0])
  const ys = ring.map((p) => p[1])
  const minX = Math.min(...xs)
  const minY = Math.min(...ys)
  return { minX, minY, w: Math.max(...xs) - minX, h: Math.max(...ys) - minY }
}

export function buildFactory(siteId: string, origin: [number, number], arrangement: Arrangement): BuiltFactory {
  const cells = Object.values(arrangement)
  const cols = Math.max(...cells.map((c) => c.col)) + 1
  const rows = Math.max(...cells.map((c) => c.row)) + 1
  const pitchX = CELL_W + GAP
  const pitchY = CELL_H + GAP
  const [ox, oy] = origin
  const pid = (id: string) => `${siteId}::${id}`

  // Grid centered on origin; row 0 sits north (higher latitude).
  const center = (cell: Cell): [number, number] => [
    ox + (cell.col - (cols - 1) / 2) * pitchX,
    oy + ((rows - 1) / 2 - cell.row) * pitchY,
  ]

  const zoneCenter = new Map<string, [number, number]>()

  const zones: SiteZoneSeed[] = ZONE_SEEDS.map((z) => {
    const [cx, cy] = center(arrangement[z.id] ?? { col: 0, row: 0 })
    zoneCenter.set(z.id, [cx, cy])
    const hw = CELL_W / 2
    const hh = CELL_H / 2
    const polygon: [number, number][] = [
      [cx - hw, cy - hh],
      [cx + hw, cy - hh],
      [cx + hw, cy + hh],
      [cx - hw, cy + hh],
    ]
    return { ...z, id: pid(z.id), siteId, polygon }
  })

  const assets: SiteAssetSeed[] = ASSET_SEEDS.map((a) => {
    const src = bbox(ZONE_SEEDS.find((z) => z.id === a.zoneId)!.polygon)
    const fx = clamp((a.lng - src.minX) / src.w, MARGIN, 1 - MARGIN)
    const fy = clamp((a.lat - src.minY) / src.h, MARGIN, 1 - MARGIN)
    const [cx, cy] = zoneCenter.get(a.zoneId)!
    return {
      ...a,
      id: pid(a.id),
      siteId,
      zoneId: pid(a.zoneId),
      lng: cx - CELL_W / 2 + fx * CELL_W,
      lat: cy - CELL_H / 2 + fy * CELL_H,
    }
  })

  const sensors: SiteSensorSeed[] = SENSOR_SEEDS.map((s) => ({
    ...s,
    id: pid(s.id),
    siteId,
    zoneId: pid(s.zoneId),
    assetId: s.assetId ? pid(s.assetId) : null,
  }))

  const xs = zones.flatMap((z) => z.polygon.map((p) => p[0]))
  const ys = zones.flatMap((z) => z.polygon.map((p) => p[1]))
  const [minX, maxX] = [Math.min(...xs) - PAD, Math.max(...xs) + PAD]
  const [minY, maxY] = [Math.min(...ys) - PAD, Math.max(...ys) + PAD]
  const boundary: [number, number][] = [
    [minX, minY],
    [maxX, minY],
    [maxX, maxY],
    [minX, maxY],
  ]

  return { zones, assets, sensors, boundary }
}
