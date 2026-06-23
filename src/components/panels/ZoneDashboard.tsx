import { useMemo, useState } from 'react'
import type { Zone } from '../../types'
import { useStore } from '../../store/useStore'
import { statusColor } from '../../lib/status'
import { zoneSeries, type Granularity } from '../../services/zoneAnalytics'
import { StatTile } from '../analytics/StatTile'
import { LineChart } from '../charts/LineChart'
import { Sparkline } from '../charts/Sparkline'
import { Donut } from '../charts/Donut'
import { RankBars } from '../charts/RankBars'

const GRAN: { id: Granularity; label: string }[] = [
  { id: 'month', label: 'Tháng' },
  { id: 'quarter', label: 'Quý' },
]

// Analytics dashboard for a zone: month/quarter trends + health, from synthetic seeded series.
export function ZoneDashboard({ zone }: { zone: Zone }) {
  const sensors = useStore((s) => s.model.sensors)
  const selectSensor = useStore((s) => s.selectSensor)
  const [gran, setGran] = useState<Granularity>('month')

  const a = useMemo(() => zoneSeries(zone, sensors, gran), [zone, sensors, gran])
  const tone = (st: typeof zone.status) => statusColor[st]

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h3 className="text-[13px] font-semibold text-ink">Bảng dữ liệu cảm biến</h3>
        <div className="flex rounded-full bg-black/[0.05] p-0.5">
          {GRAN.map((g) => (
            <button
              key={g.id}
              onClick={() => setGran(g.id)}
              className={`rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                gran === g.id ? 'bg-white text-ink shadow-sm' : 'text-ink-tertiary'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <StatTile label="Cảm biến" value={String(a.kpis.sensorCount)} unit="" tone="#1c1c1e" />
        <StatTile label="Cảnh báo" value={String(a.kpis.totalAlerts)} unit="kỳ" tone={tone('warning')} />
        <StatTile label="Kỳ đỉnh" value={a.kpis.peakPeriod} unit="" tone={tone('critical')} />
        <StatTile label="Ổn định" value={String(a.kpis.uptimePct)} unit="%" tone={tone('normal')} />
      </div>

      {a.headline && (
        <div className="rounded-card border border-separator bg-white p-3 shadow-sm">
          <div className="mb-1 flex items-baseline justify-between">
            <h3 className="text-[13px] font-semibold text-ink">{a.headline.name}</h3>
            <span className="text-[11px] text-ink-tertiary">đỉnh {a.headline.peak}{a.headline.unit}</span>
          </div>
          <LineChart
            points={a.headline.avg.map((y, x) => ({ x, y }))}
            color={statusColor[a.headline.status]}
            yUnit={a.headline.unit}
            xLabel={a.periods[a.periods.length - 1]}
          />
        </div>
      )}

      <div className="rounded-card border border-separator bg-white p-3 shadow-sm">
        <h3 className="mb-2 text-[13px] font-semibold text-ink">Cảnh báo theo {gran === 'month' ? 'tháng' : 'quý'}</h3>
        <RankBars
          rows={a.periods.map((label, i) => ({
            id: label,
            label,
            value: a.alertsPerPeriod[i],
            highlight: a.alertsPerPeriod[i] > 0,
          }))}
        />
      </div>

      <div className="flex gap-3">
        <div className="flex flex-col items-center rounded-card border border-separator bg-white p-3 shadow-sm">
          <Donut
            size={104}
            segments={[
              { label: 'Normal', value: a.statusBreakdown.normal, color: statusColor.normal },
              { label: 'Warning', value: a.statusBreakdown.warning, color: statusColor.warning },
              { label: 'Critical', value: a.statusBreakdown.critical, color: statusColor.critical },
            ]}
            centerLabel={`${a.kpis.uptimePct}%`}
            centerSub="Ổn định"
          />
        </div>
        <div className="flex-1 rounded-card border border-separator bg-white p-3 shadow-sm">
          <h3 className="mb-2 text-[13px] font-semibold text-ink">Cảm biến nhiều cảnh báo</h3>
          {a.topOffenders.length > 0 ? (
            <RankBars unit=" kỳ" color={statusColor.warning} rows={a.topOffenders} onSelect={selectSensor} />
          ) : (
            <p className="text-[12px] text-ink-tertiary">Không có cảnh báo trong kỳ.</p>
          )}
        </div>
      </div>

      {a.perSensor.length > 0 && (
        <div className="rounded-card border border-separator bg-white p-3 shadow-sm">
          <h3 className="mb-2 text-[13px] font-semibold text-ink">Xu hướng cảm biến</h3>
          <div className="flex flex-col gap-2">
            {a.perSensor.map((ss) => (
              <button
                key={ss.id}
                onClick={() => selectSensor(ss.id)}
                className="flex items-center gap-2 rounded-lg px-1.5 py-1 text-left transition-colors hover:bg-black/[0.03]"
              >
                <span className="w-24 shrink-0 truncate text-[12px] font-medium text-ink">{ss.name}</span>
                <span className="flex-1">
                  <Sparkline values={ss.avg} color={statusColor[ss.status]} height={28} />
                </span>
                <span
                  className="w-14 shrink-0 text-right text-[11px] font-semibold tabular-nums"
                  style={{ color: statusColor[ss.status] }}
                >
                  {ss.peak}
                  {ss.unit}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
