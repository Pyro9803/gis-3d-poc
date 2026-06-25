import { useStore, selectedSensor } from '../../store/useStore'
import { LineChart } from '../charts/LineChart'
import { statusColor } from '../../lib/status'
import { StatusPill } from './parts'
import { relativeTime } from './format'

export function SensorPanel() {
  const sensor = useStore(selectedSensor)
  const asset = useStore((s) => s.model.assets.find((a) => a.id === sensor?.assetId))
  const zone = useStore((s) => s.model.zones.find((z) => z.id === sensor?.zoneId))
  const back = useStore((s) => s.selectSensor)
  if (!sensor) return null

  const color = statusColor[sensor.status]
  const t = sensor.threshold
  const isDoor = sensor.type === 'door'

  return (
    <div className="flex flex-col gap-3">
      <button onClick={() => back(null)} className="self-start text-[13px] font-medium text-sys-blue">
        ‹ Quay lại
      </button>

      <div className="rounded-card border border-separator bg-white p-4 shadow-sm">
        <div className="flex items-start justify-between gap-2">
          <h2 className="text-[15px] font-semibold text-ink">{sensor.name}</h2>
          <StatusPill status={sensor.status} />
        </div>
        <div className="mt-3 flex items-baseline gap-1">
          <span className="text-[40px] font-bold tabular-nums leading-none" style={{ color }}>
            {sensor.value}
          </span>
          {!isDoor && <span className="text-[15px] text-ink-tertiary">{sensor.unit}</span>}
        </div>
        <p className="mt-1 text-[11px] text-ink-tertiary">Cập nhật {relativeTime(sensor.lastUpdate)}</p>
      </div>

      {sensor.history.length > 1 && (
        <div className="rounded-card border border-separator bg-white p-3 shadow-sm">
          <h3 className="mb-1 text-[13px] font-semibold text-ink">
            {isDoor ? 'Diễn biến trạng thái' : 'Diễn biến gần đây'}
          </h3>
          <LineChart
            points={sensor.history.map((y, x) => ({ x, y }))}
            yUnit={isDoor ? 'Mở/Đóng' : sensor.unit}
            color={color}
            height={130}
          />
          {isDoor && <p className="mt-1 text-[11px] text-ink-tertiary">1 = Mở · 0 = Đóng</p>}
        </div>
      )}

      <div className="rounded-card border border-separator bg-white p-3 text-[13px] shadow-sm">
        <Row label="Loại cảm biến" value={sensor.type} />
        {zone && <Row label="Khu vực" value={zone.name} />}
        {asset && <Row label="Thiết bị" value={asset.name} />}
        {t.kind === 'numeric' && (
          <Row
            label="Ngưỡng"
            value={`⚠ ${t.warnAbove ?? '—'} · ⛔ ${t.critAbove ?? '—'} ${sensor.unit}`}
          />
        )}
        {t.kind === 'discrete' && <Row label="Trạng thái chuẩn" value={t.normalValue} />}
      </div>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b border-separator py-1.5 last:border-0">
      <span className="text-ink-tertiary">{label}</span>
      <span className="font-medium text-ink">{value}</span>
    </div>
  )
}
