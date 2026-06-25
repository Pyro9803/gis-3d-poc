import type { Status } from '../types'

// Single status → color enum (spec §8). Used consistently for markers, polygons,
// panels and icons — change a status color here and it propagates everywhere.
export const statusColor: Record<Status, string> = {
  normal: '#16a34a', // green
  warning: '#f59e0b', // amber
  critical: '#dc2626', // red
  offline: '#6b7280', // gray
}

export const statusLabel: Record<Status, string> = {
  normal: 'Normal',
  warning: 'Warning',
  critical: 'Critical',
  offline: 'Offline',
}

const SEVERITY: Record<Status, number> = { normal: 0, offline: 1, warning: 2, critical: 3 }

// Roll a parent status up from its children — worst wins, but a live fault
// (warning/critical) outranks a merely offline child. Unmonitored (empty) ⇒ normal.
export function rollup(children: Status[]): Status {
  return children.reduce((worst, s) => (SEVERITY[s] > SEVERITY[worst] ? s : worst), 'normal' as Status)
}
