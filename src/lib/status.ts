import type { Status } from '../types'

export const statusColor: Record<Status, string> = {
  normal: '#34c759', // sys green
  warning: '#ff9500', // sys orange
  critical: '#ff3b30', // sys red
  offline: '#8e8e93', // sys gray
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
