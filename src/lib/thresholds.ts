import type { Status, Threshold } from '../types'

// Map a live sensor reading to a status via its threshold. Critical takes
// precedence over warning; an offline sensor is handled by the tick, not here.
export function evaluate(value: number | string, t: Threshold): Status {
  if (t.kind === 'discrete') {
    return String(value) === t.normalValue ? 'normal' : 'warning'
  }
  const v = Number(value)
  if (t.critAbove !== undefined && v >= t.critAbove) return 'critical'
  if (t.critBelow !== undefined && v <= t.critBelow) return 'critical'
  if (t.warnAbove !== undefined && v >= t.warnAbove) return 'warning'
  if (t.warnBelow !== undefined && v <= t.warnBelow) return 'warning'
  return 'normal'
}
