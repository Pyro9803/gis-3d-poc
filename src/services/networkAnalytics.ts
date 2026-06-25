import type { Site, SiteKpis, Status } from '../types'
import { mulberry32, hashSeed, gaussPeak, dayIndex } from '../lib/seed'

// Network-level (all-factories) analytics. Current per-factory numbers come live from
// the store (the detailed site's kpis; others from their seeds); the month/quarter
// history is deterministic seeded (mulberry32 — never Math.random) so charts are stable.

export type Granularity = 'month' | 'quarter'

export interface FactorySeries {
  id: string
  name: string
  detailed: boolean
  status: Status
  sensors: number
  alerts: number // live alert count
  healthPct: number // % of sensors normal
  alertSeries: number[] // alerts per period (seeded history)
  cellStatus: Status[] // status per period for the heatmap
  intensity: number[] // 0..1 per period (heatmap opacity)
}

export interface NetworkAnalytics {
  periods: string[]
  perFactory: FactorySeries[]
  alertTrend: number[] // network alerts summed per period
  statusBreakdown: { normal: number; warning: number; critical: number; offline: number }
  topFactories: { id: string; label: string; value: number; sub: string }[]
  kpis: { factoryCount: number; totalSensors: number; activeAlerts: number; stabilityPct: number }
}

const MONTHS = Array.from({ length: 12 }, (_, i) => `Th${i + 1}`)
const QUARTERS = ['Q1', 'Q2', 'Q3', 'Q4']
const round = (n: number, d = 0) => {
  const f = 10 ** d
  return Math.round(n * f) / f
}

// Seeded monthly alert counts: a calm baseline with one Gaussian incident window.
function monthlyAlerts(siteId: string, base: number): number[] {
  const rng = mulberry32(hashSeed(siteId, dayIndex()))
  const incident = Math.floor(rng() * 12)
  const peak = Math.max(base + 1, Math.round(base + 2 + rng() * 3))
  return Array.from({ length: 12 }, (_, m) => {
    const bump = peak * gaussPeak(m, incident, 1)
    const blip = rng() < 0.2 ? 1 : 0
    return Math.max(0, Math.round(base * 0.4 + bump + blip))
  })
}

// Alerts roll up to quarters by summing the three months.
function toQuarters(monthly: number[]): number[] {
  return [0, 1, 2, 3].map((q) => monthly[q * 3] + monthly[q * 3 + 1] + monthly[q * 3 + 2])
}

const alertStatus = (count: number): Status => (count === 0 ? 'normal' : count <= 2 ? 'warning' : 'critical')

export function networkSeries(sites: Site[], detailedKpis: SiteKpis, granularity: Granularity): NetworkAnalytics {
  const periods = granularity === 'month' ? MONTHS : QUARTERS

  const breakdown = { normal: 0, warning: 0, critical: 0, offline: 0 }

  const base = sites.map((site) => {
    const live = site.detailed
      ? {
          sensors: detailedKpis.totalSensors,
          alerts: detailedKpis.alertCount,
          normal: detailedKpis.normal,
          warning: detailedKpis.warning,
          critical: detailedKpis.critical,
          offline: detailedKpis.offline,
        }
      : {
          sensors: site.sensorCount,
          alerts: site.alertCount,
          normal: Math.max(0, site.sensorCount - site.alertCount),
          warning: site.alertCount,
          critical: 0,
          offline: 0,
        }
    breakdown.normal += live.normal
    breakdown.warning += live.warning
    breakdown.critical += live.critical
    breakdown.offline += live.offline

    // History base is stable (not the live count) so the heatmap/trend never flicker.
    const monthly = monthlyAlerts(site.id, site.detailed ? 2 : site.alertCount)
    const alertSeries = granularity === 'month' ? monthly : toQuarters(monthly)
    return { site, live, alertSeries }
  })

  const maxCell = Math.max(1, ...base.flatMap((b) => b.alertSeries))

  const perFactory: FactorySeries[] = base.map(({ site, live, alertSeries }) => ({
    id: site.id,
    name: site.name,
    detailed: site.detailed,
    status: site.status,
    sensors: live.sensors,
    alerts: live.alerts,
    healthPct: live.sensors ? round((live.normal / live.sensors) * 100) : 100,
    alertSeries,
    cellStatus: alertSeries.map(alertStatus),
    intensity: alertSeries.map((c) => 0.12 + 0.88 * (c / maxCell)),
  }))

  const alertTrend = periods.map((_, p) => perFactory.reduce((acc, f) => acc + f.alertSeries[p], 0))

  const topFactories = [...perFactory]
    .map((f) => ({ f, total: f.alertSeries.reduce((a, b) => a + b, 0) }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 5)
    .map(({ f, total }) => ({ id: f.id, label: f.name, value: total, sub: `${f.sensors} cảm biến` }))

  const totalSensors = perFactory.reduce((n, f) => n + f.sensors, 0)
  return {
    periods,
    perFactory,
    alertTrend,
    statusBreakdown: breakdown,
    topFactories,
    kpis: {
      factoryCount: sites.length,
      totalSensors,
      activeAlerts: perFactory.reduce((n, f) => n + f.alerts, 0),
      stabilityPct: totalSensors ? round((breakdown.normal / totalSensors) * 100) : 100,
    },
  }
}
