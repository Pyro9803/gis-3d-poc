import type { Status } from '../../types'
import { statusColor, statusLabel } from '../../lib/status'

export function StatusPill({ status }: { status: Status }) {
  const c = statusColor[status]
  return (
    <span
      className="rounded-full px-2 py-0.5 text-[11px] font-semibold"
      style={{ color: c, background: `${c}1A` }}
    >
      {statusLabel[status]}
    </span>
  )
}

export function StatusDot({ status }: { status: Status }) {
  return <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: statusColor[status] }} />
}
