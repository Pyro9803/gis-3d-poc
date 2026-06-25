import { useStore } from '../../store/useStore'
import { statusColor } from '../../lib/status'
import { relativeTime } from '../panels/format'

// Header KPI strip (spec §5): live active-critical / active-warning / offline counts
// + last event time for the detailed site. Recomputes on every tick from the store.
export function KpiHeader() {
  const view = useStore((s) => s.view)
  const kpis = useStore((s) => s.kpis)
  const sensors = useStore((s) => s.model.sensors)
  if (view !== 'site') return null

  const lastEvent = sensors.reduce((m, s) => Math.max(m, s.lastUpdate), 0)

  return (
    <div className="pointer-events-auto absolute left-1/2 top-3 z-30 flex -translate-x-1/2 items-center gap-0.5 rounded-full bg-surface-grouped/85 px-1.5 py-1 shadow-card backdrop-blur-xl">
      <Chip color={statusColor.critical} label="Nguy hiểm" value={kpis.critical} />
      <Chip color={statusColor.warning} label="Cảnh báo" value={kpis.warning} />
      <Chip color={statusColor.offline} label="Offline" value={kpis.offline} />
      <span className="px-2 text-[11px] text-ink-tertiary">Cập nhật {relativeTime(lastEvent)}</span>
    </div>
  )
}

function Chip({ color, label, value }: { color: string; label: string; value: number }) {
  return (
    <span className="flex items-center gap-1.5 rounded-full px-2.5 py-1">
      <span className="h-2 w-2 rounded-full" style={{ background: color }} />
      <span className="text-[13px] font-bold tabular-nums" style={{ color }}>
        {value}
      </span>
      <span className="text-[11px] font-medium text-ink-secondary">{label}</span>
    </span>
  )
}
