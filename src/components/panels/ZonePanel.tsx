import { useStore, selectedZone } from '../../store/useStore'
import { statusColor } from '../../lib/status'
import { StatusPill, StatusDot } from './parts'
import { sensorValueText } from './format'

const KIND_LABEL = { production: 'Khu sản xuất', warehouse: 'Nhà kho', operation: 'Tòa nhà vận hành' } as const

export function ZonePanel() {
  const zone = useStore(selectedZone)
  const siteName = useStore((s) => s.model.sites.find((x) => x.id === s.selectedSiteId)?.name)
  const assets = useStore((s) => s.model.assets).filter((a) => a.zoneId === zone?.id)
  const allZoneSensors = useStore((s) => s.model.sensors).filter((x) => x.zoneId === zone?.id)
  const zoneSensors = allZoneSensors.filter((x) => x.assetId === null)
  const selectAsset = useStore((s) => s.selectAsset)
  const selectSensor = useStore((s) => s.selectSensor)
  const back = useStore((s) => s.selectZone)
  if (!zone) return null

  const normalCount = allZoneSensors.filter((x) => x.status === 'normal').length
  const health = allZoneSensors.length ? Math.round((normalCount / allZoneSensors.length) * 100) : 100

  return (
    <div className="flex flex-col gap-3">
      <button onClick={() => back(null)} className="self-start text-[13px] font-medium text-sys-blue">
        ‹ {siteName ?? 'Nhà máy'}
      </button>

      <div className="rounded-card border border-separator bg-white p-4 shadow-sm">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-[16px] font-semibold text-ink">{zone.name}</h2>
            <p className="text-[12px] text-ink-tertiary">{KIND_LABEL[zone.kind]}</p>
          </div>
          <StatusPill status={zone.status} />
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-separator pt-2.5">
          <span className="text-[12px] text-ink-tertiary">Sức khỏe khu vực</span>
          <span className="text-[13px] font-semibold tabular-nums" style={{ color: statusColor[zone.status] }}>
            {health}% bình thường · {allZoneSensors.length} cảm biến
          </span>
        </div>
      </div>

      {assets.length > 0 && (
        <div className="rounded-card border border-separator bg-white p-3 shadow-sm">
          <h3 className="mb-2 text-[13px] font-semibold text-ink">Thiết bị ({assets.length})</h3>
          <div className="flex flex-col gap-1">
            {assets.map((a) => (
              <button
                key={a.id}
                onClick={() => selectAsset(a.id)}
                className="flex items-center gap-2.5 rounded-lg px-2 py-2 text-left transition-colors hover:bg-black/[0.03]"
              >
                <StatusDot status={a.status} />
                <span className="flex-1 text-[13px] font-medium text-ink">{a.name}</span>
                <span className="text-[11px] text-ink-tertiary">{a.sensorIds.length} cảm biến ›</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {zoneSensors.length > 0 && (
        <div className="rounded-card border border-separator bg-white p-3 shadow-sm">
          <h3 className="mb-2 text-[13px] font-semibold text-ink">Cảm biến khu vực ({zoneSensors.length})</h3>
          <div className="flex flex-col gap-1">
            {zoneSensors.map((s) => (
              <button
                key={s.id}
                onClick={() => selectSensor(s.id)}
                className="flex items-center gap-2.5 rounded-lg px-2 py-2 text-left transition-colors hover:bg-black/[0.03]"
              >
                <StatusDot status={s.status} />
                <span className="flex-1 truncate text-[13px] font-medium text-ink">{s.name}</span>
                <span className="text-[12px] font-semibold tabular-nums" style={{ color: statusColor[s.status] }}>
                  {sensorValueText(s)}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
