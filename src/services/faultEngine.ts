// Deterministic fault scheduler. Drives selected sensors organically across their
// thresholds over time so warnings/criticals appear on their own — no manual trigger.
// The 1 Hz tick mean-reverts each numeric sensor toward its baseline; here we hand the
// tick an envelope p∈[0,1] and a target, and it lerps the effective baseline toward the
// target (and back), so the live value climbs smoothly into alert range, holds, recovers.

export interface FaultDef {
  sensorId: string
  target: number | string
  rise: number // ticks ramping up
  hold: number // ticks held at the fault target
  fall: number // ticks ramping back down
  gap: number // idle ticks after recovery, before the next fault begins
}

// Curated faults laid one-at-a-time on a single timeline (clear which sensor alerts).
// Targets are chosen relative to each sensor's thresholds in data/bacninh.ts.
export const FAULTS: FaultDef[] = [
  { sensorId: 's-za-temp', target: 52, rise: 16, hold: 16, fall: 14, gap: 10 }, // critical (warn 45 / crit 50)
  { sensorId: 's-mota01-vib', target: 6.2, rise: 12, hold: 16, fall: 12, gap: 10 }, // warning (warn 4.5 / crit 7)
  { sensorId: 's-wh-door', target: 'Open', rise: 4, hold: 18, fall: 4, gap: 12 }, // discrete warning
  { sensorId: 's-presc01-pres', target: 188, rise: 14, hold: 14, fall: 12, gap: 10 }, // warning (warn 180 / crit 200)
  { sensorId: 's-mota01-cur', target: 23, rise: 12, hold: 16, fall: 12, gap: 12 }, // critical (warn 18 / crit 22)
]

interface Slot {
  def: FaultDef
  start: number
  dur: number
}

const SCHEDULE: Slot[] = (() => {
  const slots: Slot[] = []
  let cursor = 0
  for (const def of FAULTS) {
    const dur = def.rise + def.hold + def.fall
    slots.push({ def, start: cursor, dur })
    cursor += dur + def.gap
  }
  return slots
})()

export const masterPeriod = SCHEDULE.reduce((a, s) => a + s.dur + s.def.gap, 0)

// Trapezoid envelope: 0→1 over rise, 1 across hold, 1→0 over fall.
function envelope(localTick: number, def: FaultDef): number {
  if (localTick < def.rise) return localTick / def.rise
  if (localTick < def.rise + def.hold) return 1
  return Math.max(0, 1 - (localTick - def.rise - def.hold) / def.fall)
}

export interface FaultModulation {
  p: number // envelope 0..1
  target: number | string
}

// Per-tick modulations: which sensors are mid-fault and how far along (p) toward target.
export function faultSchedule(tickCount: number): Map<string, FaultModulation> {
  const t = ((tickCount % masterPeriod) + masterPeriod) % masterPeriod
  const map = new Map<string, FaultModulation>()
  for (const slot of SCHEDULE) {
    const local = t - slot.start
    if (local < 0 || local >= slot.dur) continue
    const p = envelope(local, slot.def)
    if (p <= 0) continue
    map.set(slot.def.sensorId, { p, target: slot.def.target })
  }
  return map
}

export type FaultPhase = 'rising' | 'peak' | 'recovering'

export interface FaultStatus {
  active: boolean
  sensorId?: string
  phase?: FaultPhase
  nextInTicks?: number // when idle: ticks until the next fault starts
}

// Drives the live-status panel: the currently faulting sensor + phase, or idle + countdown.
export function currentFault(tickCount: number): FaultStatus {
  const t = ((tickCount % masterPeriod) + masterPeriod) % masterPeriod
  for (const slot of SCHEDULE) {
    const local = t - slot.start
    if (local < 0 || local >= slot.dur) continue
    const phase: FaultPhase =
      local < slot.def.rise ? 'rising' : local < slot.def.rise + slot.def.hold ? 'peak' : 'recovering'
    return { active: true, sensorId: slot.def.sensorId, phase }
  }
  let next = masterPeriod
  for (const slot of SCHEDULE) {
    const d = ((slot.start - t) % masterPeriod + masterPeriod) % masterPeriod
    if (d > 0) next = Math.min(next, d)
  }
  return { active: false, nextInTicks: next }
}
