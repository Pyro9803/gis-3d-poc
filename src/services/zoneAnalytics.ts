import type { NumericThreshold, Sensor, Status, Zone } from '../types'
import { evaluate } from '../lib/thresholds'
import { mulberry32, hashSeed, gaussPeak, dayIndex } from '../lib/seed'

// Live history is only ~48 ticks, so month/quarter views are deterministic synthetic
// aggregates seeded from each sensor's id (mulberry32 — never Math.random) so the charts
// are stable across renders. Each series breathes around the sensor's baseline with mild
// seasonal variation plus an "incident" bump that crosses the threshold, giving the alert
// bars and status breakdown real content.

export type Granularity = 'month' | 'quarter'

export interface SensorSeries {
  id: string
  name: string
  unit: string
  status: Status // status at the series peak (worst period), for coloring
  avg: number[]
  min: number[]
  max: number[]
  peak: number
  alertPeriods: number // count of periods in warning/critical
  periodStatus: Status[] // status per period (heatmap cell color)
  intensity: number[] // 0..1 per period (heatmap cell opacity)
}

export interface ZoneAnalytics {
  periods: string[]
  perSensor: SensorSeries[]
  headline: SensorSeries | null
  alertsPerPeriod: number[]
  statusBreakdown: { normal: number; warning: number; critical: number }
  topOffenders: { id: string; label: string; value: number; sub: string }[]
  kpis: { sensorCount: number; totalAlerts: number; peakPeriod: string; uptimePct: number }
}

const round = (n: number, d = 1) => {
  const f = 10 ** d
  return Math.round(n * f) / f
}

const MONTHS = Array.from({ length: 12 }, (_, i) => `Th${i + 1}`)
const QUARTERS = ['Q1', 'Q2', 'Q3', 'Q4']

function monthlySeries(sensor: Sensor): { avg: number[]; min: number[]; max: number[] } {
  const base = sensor.baseline || (typeof sensor.value === 'number' ? sensor.value : 1)
  const t = sensor.threshold as NumericThreshold
  const warn = t.warnAbove ?? base * 1.3
  const crit = t.critAbove ?? base * 1.7

  const rng = mulberry32(hashSeed(sensor.id, dayIndex()))
  const phase = rng() * Math.PI * 2
  const incident = Math.floor(rng() * 12)
  const goesCritical = rng() > 0.5
  const peakTarget = (goesCritical ? crit : warn) * (1 + rng() * 0.06)
  const noise = Array.from({ length: 12 }, () => rng() - 0.5)

  const avg: number[] = []
  const min: number[] = []
  const max: number[] = []
  for (let m = 0; m < 12; m++) {
    const seasonal = base * (1 + 0.05 * Math.sin((m / 12) * 2 * Math.PI + phase))
    const bump = (peakTarget - base) * gaussPeak(m, incident, 1.1)
    const v = Math.max(0, seasonal + bump + base * 0.03 * noise[m])
    const band = base * 0.06 + Math.abs(bump) * 0.1
    avg.push(round(v, 1))
    min.push(round(Math.max(0, v - band), 1))
    max.push(round(v + band, 1))
  }
  return { avg, min, max }
}

// Fold 12 monthly points into 4 quarters (mean of each quarter's 3 months).
function toQuarters(monthly: number[]): number[] {
  return [0, 1, 2, 3].map((q) => round((monthly[q * 3] + monthly[q * 3 + 1] + monthly[q * 3 + 2]) / 3, 1))
}

export function zoneSeries(zone: Zone, allSensors: Sensor[], granularity: Granularity): ZoneAnalytics {
  const zoneSensors = allSensors.filter((s) => s.zoneId === zone.id)
  const numeric = zoneSensors.filter((s) => typeof s.value === 'number')
  const periods = granularity === 'month' ? MONTHS : QUARTERS
  const n = periods.length

  const perSensor: SensorSeries[] = numeric.map((s) => {
    const mo = monthlySeries(s)
    const avg = granularity === 'month' ? mo.avg : toQuarters(mo.avg)
    const min = granularity === 'month' ? mo.min : toQuarters(mo.min)
    const max = granularity === 'month' ? mo.max : toQuarters(mo.max)
    const peak = Math.max(...avg)
    const periodStatus = avg.map((v) => evaluate(v, s.threshold))
    const alertPeriods = periodStatus.filter((st) => st !== 'normal').length
    const t = s.threshold as NumericThreshold
    const base = s.baseline || (typeof s.value === 'number' ? s.value : 1)
    return {
      id: s.id,
      name: s.name,
      unit: s.unit,
      status: evaluate(peak, s.threshold),
      avg,
      min,
      max,
      peak: round(peak, 1),
      alertPeriods,
      periodStatus,
      intensity: avg.map((v, p) => bandIntensity(periodStatus[p], v, t, base)),
    }
  })

  const alertsPerPeriod = Array.from({ length: n }, (_, p) =>
    perSensor.reduce((acc, ss) => acc + (evaluate(ss.avg[p], numericThreshold(numeric, ss.id)) !== 'normal' ? 1 : 0), 0),
  )

  const breakdown = { normal: 0, warning: 0, critical: 0 }
  for (const ss of perSensor) {
    const th = numericThreshold(numeric, ss.id)
    for (const v of ss.avg) {
      const st = evaluate(v, th)
      if (st === 'critical') breakdown.critical++
      else if (st === 'warning') breakdown.warning++
      else breakdown.normal++
    }
  }

  const topOffenders = [...perSensor]
    .filter((ss) => ss.alertPeriods > 0)
    .sort((a, b) => b.alertPeriods - a.alertPeriods)
    .slice(0, 5)
    .map((ss) => ({ id: ss.id, label: ss.name, value: ss.alertPeriods, sub: `đỉnh ${ss.peak}${ss.unit}` }))

  const headline =
    perSensor.length === 0
      ? null
      : perSensor.reduce((best, ss) => (peakRatio(ss, numeric) > peakRatio(best, numeric) ? ss : best))

  const totalPeriods = perSensor.length * n || 1
  const peakIdx = alertsPerPeriod.indexOf(Math.max(...alertsPerPeriod, 0))
  return {
    periods,
    perSensor,
    headline,
    alertsPerPeriod,
    statusBreakdown: breakdown,
    topOffenders,
    kpis: {
      sensorCount: zoneSensors.length,
      totalAlerts: alertsPerPeriod.reduce((a, b) => a + b, 0),
      peakPeriod: alertsPerPeriod[peakIdx] > 0 ? periods[peakIdx] : '—',
      uptimePct: round((breakdown.normal / totalPeriods) * 100, 0),
    },
  }
}

function numericThreshold(sensors: Sensor[], id: string) {
  return sensors.find((s) => s.id === id)!.threshold
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

// Map a period value to a 0..1 heat intensity, anchored to its status band so normal
// periods stay faint and critical periods saturate (drives heatmap cell opacity).
function bandIntensity(st: Status, v: number, t: NumericThreshold, base: number): number {
  const warn = t.warnAbove ?? base * 1.3
  const crit = t.critAbove ?? base * 1.7
  if (st === 'critical') return clamp(0.85 + 0.15 * ((v - crit) / (crit * 0.2 || 1)), 0.85, 1)
  if (st === 'warning') return 0.6 + 0.2 * clamp((v - warn) / (crit - warn || 1), 0, 1)
  return clamp(0.12 + 0.23 * (v / (warn || 1)), 0.12, 0.35)
}

function peakRatio(ss: SensorSeries, sensors: Sensor[]): number {
  const t = numericThreshold(sensors, ss.id) as NumericThreshold
  const warn = t.warnAbove ?? ss.peak
  return ss.peak / (warn || 1)
}
