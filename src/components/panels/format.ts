import type { Sensor } from '../../types'

export function sensorValueText(s: Sensor): string {
  return s.type === 'door' ? String(s.value) : `${s.value} ${s.unit}`
}

export function relativeTime(ts: number): string {
  const sec = Math.max(0, Math.round((Date.now() - ts) / 1000))
  if (sec < 60) return `${sec}s trước`
  return `${Math.round(sec / 60)}m trước`
}
