import { useStore } from '../../store/useStore'
import { statusColor, statusLabel } from '../../lib/status'
import { currentFault, type FaultPhase } from '../../services/faultEngine'

const PHASE_LABEL: Record<FaultPhase, string> = {
  rising: 'Đang tăng',
  peak: 'Cảnh báo',
  recovering: 'Đang phục hồi',
}

// Live read-out of the automatic fault engine — sensor values cross thresholds on their
// own, so this panel reports what is happening rather than triggering it.
export function SimulatorPanel() {
  const view = useStore((s) => s.view)
  const tickCount = useStore((s) => s.tickCount)
  const running = useStore((s) => s.running)
  const sensors = useStore((s) => s.model.sensors)
  const zones = useStore((s) => s.model.zones)
  const toggleRunning = useStore((s) => s.toggleRunning)
  if (view !== 'site') return null

  const fault = currentFault(tickCount)
  const sensor = fault.active ? sensors.find((s) => s.id === fault.sensorId) : undefined
  const zoneName = sensor ? zones.find((z) => z.id === sensor.zoneId)?.name : undefined

  return (
    <div className="pointer-events-auto absolute bottom-3 left-3 z-20 w-[260px] rounded-card bg-surface-grouped/85 p-3 shadow-card backdrop-blur-xl">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-[13px] font-semibold text-ink">Mô phỏng IoT</h3>
        <button onClick={toggleRunning} className="text-[11px] font-medium text-sys-blue">
          {running ? 'Tạm dừng' : 'Tiếp tục'}
        </button>
      </div>

      {sensor ? (
        <div className="rounded-lg border border-sys-orange/30 bg-white p-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[12px] font-semibold text-ink">{sensor.name}</span>
            <span
              className="shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold"
              style={{ color: statusColor[sensor.status], background: `${statusColor[sensor.status]}1A` }}
            >
              {fault.phase ? PHASE_LABEL[fault.phase] : statusLabel[sensor.status]}
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-[11px] text-ink-tertiary">{zoneName}</span>
            <span className="text-[13px] font-bold tabular-nums" style={{ color: statusColor[sensor.status] }}>
              {sensor.type === 'door' ? String(sensor.value) : `${sensor.value} ${sensor.unit}`}
            </span>
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-separator bg-white p-2.5">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full" style={{ background: statusColor.normal }} />
            <span className="text-[12px] font-medium text-ink">Hệ thống ổn định</span>
          </div>
          {fault.nextInTicks != null && (
            <div className="mt-1 text-[11px] text-ink-tertiary">Sự kiện tiếp theo: ~{fault.nextInTicks}s</div>
          )}
        </div>
      )}
    </div>
  )
}
