import type { Alert, Asset, FactoryModel, Sensor, SensorType, Site, SiteKpis, Status, Zone } from '../types'
import { evaluate } from '../lib/thresholds'
import { rollup } from '../lib/status'
import { mulberry32, hashSeed } from '../lib/seed'
import { faultSchedule } from './faultEngine'
import { ASSET_SEEDS, SENSOR_SEEDS, ZONE_SEEDS } from '../data/bacninh'
import { HAI_PHONG } from '../data/haiphong'
import { HCM } from '../data/hcm'
import { SITE_SEEDS } from '../data/sites'

// All three factories' seeds, each tagged with its siteId. Bắc Ninh is hand-authored
// (add its siteId here); Hải Phòng and HCM come pre-tagged from the builder.
const BN = 'bac-ninh'
const zoneSeeds = [...ZONE_SEEDS.map((z) => ({ ...z, siteId: BN })), ...HAI_PHONG.zones, ...HCM.zones]
const assetSeeds = [...ASSET_SEEDS.map((a) => ({ ...a, siteId: BN })), ...HAI_PHONG.assets, ...HCM.assets]
const sensorSeeds = [...SENSOR_SEEDS.map((s) => ({ ...s, siteId: BN })), ...HAI_PHONG.sensors, ...HCM.sensors]

const rand = (a: number, b: number) => Math.random() * (b - a) + a
const round = (n: number, d = 1) => {
  const f = 10 ** d
  return Math.round(n * f) / f
}

// Per-tick jitter amplitude by sensor type — small, so values breathe near baseline.
const JITTER: Record<SensorType, number> = {
  vibration: 0.18,
  temperature: 0.6,
  current: 0.4,
  humidity: 0.9,
  power: 7,
  pressure: 2.2,
  co2: 18,
  door: 0,
}

const HISTORY_CAP = 60 // ring buffer per sensor (spec §3: a few minutes of trend)

const NOW = () => Date.now()

// Door state mapped to a numeric step series for charting (spec §3): Closed→0, Open→1.
const doorToNum = (v: number | string) => (String(v) === 'Open' ? 1 : 0)

function seededHistory(id: string, value: number): number[] {
  const rng = mulberry32(hashSeed(id))
  return Array.from({ length: 24 }, () => round(value * (0.92 + rng() * 0.16), 2))
}

export function createModel(): FactoryModel {
  const now = NOW()

  const sensors: Sensor[] = sensorSeeds.map((s) => {
    const numeric = typeof s.value === 'number'
    return {
      id: s.id,
      name: s.name,
      type: s.type,
      unit: s.unit,
      value: s.value,
      baseline: numeric ? (s.value as number) : 0,
      status: evaluate(s.value, s.threshold),
      threshold: s.threshold,
      siteId: s.siteId,
      assetId: s.assetId,
      zoneId: s.zoneId,
      history: numeric ? seededHistory(s.id, s.value as number) : Array(24).fill(doorToNum(s.value)),
      lastUpdate: now,
    }
  })

  const assets: Asset[] = assetSeeds.map((a) => {
    const sensorIds = sensors.filter((s) => s.assetId === a.id).map((s) => s.id)
    return { ...a, sensorIds, status: 'normal' }
  })

  const zones: Zone[] = zoneSeeds.map((z) => ({
    ...z,
    assetIds: assets.filter((a) => a.zoneId === z.id).map((a) => a.id),
    sensorIds: sensors.filter((s) => s.zoneId === z.id && s.assetId === null).map((s) => s.id),
    status: 'normal',
  }))

  const sites: Site[] = SITE_SEEDS.map((s) => ({ ...s, sensorCount: 0, alertCount: 0 }))

  return recomputeStatuses({ sites, zones, assets, sensors })
}

// Re-derive asset → zone → site statuses, and per-site sensor/alert counts, from sensors.
export function recomputeStatuses(model: FactoryModel): FactoryModel {
  const byId = new Map(model.sensors.map((s) => [s.id, s]))

  const assets = model.assets.map((a) => ({
    ...a,
    status: rollup(a.sensorIds.map((id) => byId.get(id)!.status)),
  }))
  const assetById = new Map(assets.map((a) => [a.id, a]))

  const zones = model.zones.map((z) => {
    const children: Status[] = [
      ...z.assetIds.map((id) => assetById.get(id)!.status),
      ...z.sensorIds.map((id) => byId.get(id)!.status),
    ]
    return { ...z, status: rollup(children) }
  })

  const zoneStatusBySite = new Map<string, Status[]>()
  for (const z of zones) {
    const arr = zoneStatusBySite.get(z.siteId) ?? []
    arr.push(z.status)
    zoneStatusBySite.set(z.siteId, arr)
  }

  const sites = model.sites.map((s) => {
    const siteSensors = model.sensors.filter((x) => x.siteId === s.id)
    return {
      ...s,
      status: rollup(zoneStatusBySite.get(s.id) ?? []),
      sensorCount: siteSensors.length,
      alertCount: siteSensors.filter((x) => x.status !== 'normal').length,
    }
  })

  return { sites, zones, assets, sensors: model.sensors }
}

export function tickModel(model: FactoryModel, tickCount: number): FactoryModel {
  const now = NOW()
  const faults = faultSchedule(tickCount)
  const sensors = model.sensors.map((s) => {
    const mod = faults.get(s.id)

    if (typeof s.value !== 'number') {
      // Discrete (door): forced to the fault value mid-window, else restored to normal.
      // Push a 0/1 step point each tick so the state timeline stays live.
      const normal = s.threshold.kind === 'discrete' ? s.threshold.normalValue : String(s.value)
      const target = mod && mod.p > 0.5 ? String(mod.target) : normal
      return {
        ...s,
        value: target,
        status: evaluate(target, s.threshold),
        history: [...s.history, doorToNum(target)].slice(-HISTORY_CAP),
        lastUpdate: now,
      }
    }

    // Numeric: a fault lerps the effective baseline toward its target, so jitter pulls
    // the value organically across the threshold and back as the envelope rises and falls.
    const baseline = mod ? s.baseline + (Number(mod.target) - s.baseline) * mod.p : s.baseline
    const amp = JITTER[s.type]
    const pulled = s.value + rand(-amp, amp) + 0.12 * (baseline - s.value)
    const value = round(Math.max(0, pulled), 2)
    return {
      ...s,
      value,
      status: evaluate(value, s.threshold),
      history: [...s.history, value].slice(-HISTORY_CAP),
      lastUpdate: now,
    }
  })
  return recomputeStatuses({ ...model, sensors })
}

export function computeKpis(model: FactoryModel): SiteKpis {
  const s = model.sensors
  const by = (st: Status) => s.filter((x) => x.status === st).length
  const offline = by('offline')
  return {
    totalSensors: s.length,
    normal: by('normal'),
    warning: by('warning'),
    critical: by('critical'),
    offline,
    uptime: s.length ? round(((s.length - offline) / s.length) * 100, 0) : 100,
    alertCount: s.filter((x) => x.status !== 'normal').length,
  }
}

const SEV = { critical: 'critical', warning: 'warning' } as const

export function deriveAlerts(model: FactoryModel): Alert[] {
  const zoneName = new Map(model.zones.map((z) => [z.id, z.name]))
  const alerts: Alert[] = model.sensors
    .filter((s) => s.status === 'warning' || s.status === 'critical')
    .map((s) => ({
      id: `alert-${s.id}`,
      severity: SEV[s.status as 'warning' | 'critical'],
      title: alertTitle(s),
      zoneId: s.zoneId,
      zoneName: zoneName.get(s.zoneId) ?? s.zoneId,
      detail: `${s.name} · ${s.value}${s.type === 'door' ? '' : ' ' + s.unit}`,
    }))
  const order = { critical: 0, warning: 1, info: 2 }
  return alerts.sort((a, b) => order[a.severity] - order[b.severity])
}

function alertTitle(s: Sensor): string {
  if (s.type === 'door') return 'Cửa nhà kho đang mở'
  const word = s.status === 'critical' ? 'vượt ngưỡng nguy hiểm' : 'cao bất thường'
  return `${s.name} ${word}`
}
