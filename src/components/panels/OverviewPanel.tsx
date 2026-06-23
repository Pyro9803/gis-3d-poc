import { useStore } from '../../store/useStore'
import { statusColor, statusLabel } from '../../lib/status'
import { StatusDot } from './parts'

export function OverviewPanel() {
  const sites = useStore((s) => s.model.sites)
  const enterSite = useStore((s) => s.enterSite)

  const totalSensors = sites.reduce((n, s) => n + s.sensorCount, 0)
  const totalAlerts = sites.reduce((n, s) => n + s.alertCount, 0)

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-card border border-separator bg-white p-4 shadow-sm">
        <h2 className="text-[16px] font-semibold text-ink">Tổng quan nhà máy</h2>
        <p className="text-[12px] text-ink-tertiary">{sites.length} nhà máy · {totalSensors} cảm biến · {totalAlerts} cảnh báo</p>
      </div>

      <div className="rounded-card border border-separator bg-white p-3 shadow-sm">
        <div className="flex flex-col gap-1">
          {sites.map((s) => (
            <button
              key={s.id}
              onClick={() => enterSite(s.id)}
              disabled={!s.detailed}
              className="flex items-center gap-3 rounded-lg px-2.5 py-3 text-left transition-colors enabled:hover:bg-black/[0.03] disabled:cursor-default"
            >
              <StatusDot status={s.status} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold text-ink">{s.name}</span>
                <span className="block text-[11px] text-ink-tertiary">
                  {s.sensorCount} cảm biến · {s.alertCount} cảnh báo
                </span>
              </span>
              <span className="text-[11px] font-medium" style={{ color: statusColor[s.status] }}>
                {statusLabel[s.status]}
              </span>
              {s.detailed && <span className="text-[12px] text-sys-blue">Chi tiết ›</span>}
            </button>
          ))}
        </div>
      </div>

      <p className="px-1 text-[11px] text-ink-tertiary">
        Chọn <span className="font-semibold">Nhà máy Bắc Ninh</span> để xem layout GIS chi tiết.
      </p>
    </div>
  )
}
