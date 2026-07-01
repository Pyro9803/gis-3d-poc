import { useStore } from '../../store/useStore'
import { StatTile } from '../analytics/StatTile'
import { statusColor } from '../../lib/status'
import { StatusDot } from './parts'

export function SitePanel() {
  const selectedSiteId = useStore((s) => s.selectedSiteId)
  const site = useStore((s) => s.model.sites.find((x) => x.id === s.selectedSiteId))
  const allZones = useStore((s) => s.model.zones)
  const allSensors = useStore((s) => s.model.sensors)
  const allAlerts = useStore((s) => s.alerts)
  const selectZone = useStore((s) => s.selectZone)
  const open3D = useStore((s) => s.open3D)

  const zones = allZones.filter((z) => z.siteId === selectedSiteId)
  const sensors = allSensors.filter((x) => x.siteId === selectedSiteId)
  const zoneIds = new Set(zones.map((z) => z.id))
  const alerts = allAlerts.filter((a) => zoneIds.has(a.zoneId))
  const cnt = (st: string) => sensors.filter((x) => x.status === st).length
  const online = sensors.filter((x) => x.status !== 'offline').length
  const uptime = sensors.length ? Math.round((online / sensors.length) * 100) : 100

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-card border border-separator bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-[16px] font-semibold text-ink">{site?.name ?? 'Nhà máy'}</h2>
          <button onClick={open3D} className="rounded-full bg-ink px-3 py-1.5 text-[12px] font-semibold text-white">
            Xem 3D
          </button>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <StatTile label="Cảm biến" value={String(sensors.length)} unit="" tone="#1c1c1e" />
          <StatTile label="Hoạt động" value={`${uptime}`} unit="%" tone={statusColor.normal} />
          <StatTile label="Cảnh báo" value={String(cnt('warning'))} unit="" tone={statusColor.warning} />
          <StatTile label="Nguy hiểm" value={String(cnt('critical'))} unit="" tone={statusColor.critical} />
        </div>
      </div>

      <div className="rounded-card border border-separator bg-white p-3 shadow-sm">
        <h3 className="mb-2 text-[13px] font-semibold text-ink">Khu vực ({zones.length})</h3>
        <div className="flex flex-col gap-1">
          {zones.map((z) => (
            <button
              key={z.id}
              onClick={() => selectZone(z.id)}
              className="flex items-center gap-2.5 rounded-lg px-2 py-2 text-left transition-colors hover:bg-black/[0.03]"
            >
              <StatusDot status={z.status} />
              <span className="flex-1 text-[13px] font-medium text-ink">{z.name}</span>
              <span className="text-[11px] text-ink-tertiary">{z.assetIds.length} thiết bị ›</span>
            </button>
          ))}
        </div>
      </div>

      {alerts.length > 0 && (
        <div className="rounded-card border border-separator bg-white p-3 shadow-sm">
          <h3 className="mb-2 text-[13px] font-semibold text-ink">Cảnh báo ({alerts.length})</h3>
          <div className="flex flex-col gap-1.5">
            {alerts.map((a) => (
              <div key={a.id} className="flex items-start gap-2 rounded-lg bg-surface-grouped px-2.5 py-2">
                <span
                  className="mt-1 h-2 w-2 shrink-0 rounded-full"
                  style={{ background: a.severity === 'critical' ? statusColor.critical : statusColor.warning }}
                />
                <span className="min-w-0">
                  <span className="block text-[12px] font-semibold text-ink">{a.title}</span>
                  <span className="block text-[11px] text-ink-tertiary">{a.zoneName} · {a.detail}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
