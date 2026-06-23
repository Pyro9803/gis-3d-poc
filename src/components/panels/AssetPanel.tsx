import { useStore, selectedAsset } from '../../store/useStore'
import { Sparkline } from '../charts/Sparkline'
import { statusColor } from '../../lib/status'
import { StatusPill, StatusDot } from './parts'
import { sensorValueText } from './format'

export function AssetPanel() {
  const asset = useStore(selectedAsset)
  const sensors = useStore((s) => s.model.sensors).filter((x) => x.assetId === asset?.id)
  const zone = useStore((s) => s.model.zones.find((z) => z.id === asset?.zoneId))
  const selectSensor = useStore((s) => s.selectSensor)
  const selectZone = useStore((s) => s.selectZone)
  if (!asset) return null

  return (
    <div className="flex flex-col gap-3">
      <button onClick={() => zone && selectZone(zone.id)} className="self-start text-[13px] font-medium text-sys-blue">
        ‹ {zone?.name ?? 'Quay lại'}
      </button>

      <div className="rounded-card border border-separator bg-white p-4 shadow-sm">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-[16px] font-semibold text-ink">{asset.name}</h2>
            <p className="text-[12px] text-ink-tertiary">{asset.type}</p>
          </div>
          <StatusPill status={asset.status} />
        </div>
      </div>

      <div className="rounded-card border border-separator bg-white p-3 shadow-sm">
        <h3 className="mb-2 text-[13px] font-semibold text-ink">Cảm biến ({sensors.length})</h3>
        {sensors.length === 0 && <p className="text-[12px] text-ink-tertiary">Thiết bị chưa gắn cảm biến.</p>}
        <div className="flex flex-col gap-1">
          {sensors.map((s) => (
            <button
              key={s.id}
              onClick={() => selectSensor(s.id)}
              className="flex items-center gap-2.5 rounded-lg px-2 py-2 text-left transition-colors hover:bg-black/[0.03]"
            >
              <StatusDot status={s.status} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium text-ink">{s.name}</span>
                <span className="text-[11px] tabular-nums" style={{ color: statusColor[s.status] }}>
                  {sensorValueText(s)}
                </span>
              </span>
              {s.type !== 'door' && s.history.length > 1 && (
                <span className="w-16">
                  <Sparkline values={s.history} height={26} color={statusColor[s.status]} />
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
