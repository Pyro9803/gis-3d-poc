import { useMemo, useState } from 'react'
import { useStore } from '../../store/useStore'
import { statusColor } from '../../lib/status'
import { networkSeries, type Granularity } from '../../services/networkAnalytics'
import { StatTile } from '../analytics/StatTile'
import { LineChart } from '../charts/LineChart'
import { Donut } from '../charts/Donut'
import { RankBars } from '../charts/RankBars'
import { HeatGrid } from '../charts/HeatGrid'
import { StatusDot } from './parts'
import { relativeTime, sensorValueText } from './format'
import type { Status } from '../../types'

const GRAN: { id: Granularity; label: string }[] = [
  { id: 'month', label: 'Tháng' },
  { id: 'quarter', label: 'Quý' },
]

// All-factories analytics: live network KPIs + seeded month/quarter alert history.
export function NetworkDashboard() {
  const sites = useStore((s) => s.model.sites)
  const kpis = useStore((s) => s.kpis)
  const sensors = useStore((s) => s.model.sensors)
  const zones = useStore((s) => s.model.zones)
  const enterSite = useStore((s) => s.enterSite)
  const selectSensor = useStore((s) => s.selectSensor)
  const [gran, setGran] = useState<Granularity>('month')

  const a = useMemo(() => networkSeries(sites, kpis, gran), [sites, kpis, gran])

  // Live device warnings come from the monitored site's ticking sensor model.
  const zoneName = new Map(zones.map((z) => [z.id, z.name]))
  const detailedId = sites.find((s) => s.detailed)?.id
  const liveWarnings = sensors
    .filter((s) => s.status !== 'normal')
    .sort((x, y) => SEV[x.status] - SEV[y.status])
  const openSensor = (id: string) => {
    if (!detailedId) return
    enterSite(detailedId)
    selectSensor(id)
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h3 className="text-[13px] font-semibold text-ink">Phân tích mạng lưới</h3>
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
        <StatTile label="Nhà máy" value={String(a.kpis.factoryCount)} unit="" tone="#1c1c1e" />
        <StatTile label="Cảm biến" value={String(a.kpis.totalSensors)} unit="" tone="#1c1c1e" />
        <StatTile label="Cảnh báo" value={String(a.kpis.activeAlerts)} unit="" tone={statusColor.warning} />
        <StatTile label="Ổn định" value={String(a.kpis.stabilityPct)} unit="%" tone={statusColor.normal} />
      </div>

      <div className="rounded-card border border-separator bg-white p-3 shadow-sm">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-[13px] font-semibold text-ink">Cảnh báo thiết bị ({liveWarnings.length})</h3>
          <span className="flex items-center gap-1.5 text-[11px] font-medium text-ink-tertiary">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sys-blue opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-sys-blue" />
            </span>
            Trực tiếp
          </span>
        </div>
        {liveWarnings.length > 0 ? (
          <div className="flex flex-col gap-1">
            {liveWarnings.map((s) => (
              <button
                key={s.id}
                onClick={() => openSensor(s.id)}
                className="flex items-center gap-2.5 rounded-lg px-2 py-2 text-left transition-colors hover:bg-black/[0.03]"
              >
                <StatusDot status={s.status} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium text-ink">{s.name}</span>
                  <span className="block text-[11px] text-ink-tertiary">
                    {zoneName.get(s.zoneId) ?? s.zoneId} · {relativeTime(s.lastUpdate)}
                  </span>
                </span>
                <span className="shrink-0 text-[12px] font-semibold tabular-nums" style={{ color: statusColor[s.status] }}>
                  {sensorValueText(s)}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <p className="px-1 py-2 text-[12px] text-ink-tertiary">Không có cảnh báo — toàn bộ thiết bị đang ổn định.</p>
        )}
      </div>

      <div className="rounded-card border border-separator bg-white p-3 shadow-sm">
        <h3 className="mb-2 text-[13px] font-semibold text-ink">Nhà máy ({a.perFactory.length})</h3>
        <div className="flex flex-col gap-1">
          {a.perFactory.map((f) => (
            <button
              key={f.id}
              onClick={() => f.detailed && enterSite(f.id)}
              disabled={!f.detailed}
              className="flex items-center gap-2.5 rounded-lg px-2 py-2 text-left transition-colors enabled:hover:bg-black/[0.03] disabled:cursor-default"
            >
              <StatusDot status={f.status} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium text-ink">{shortName(f.name)}</span>
                <span className="block text-[11px] text-ink-tertiary">
                  {f.sensors} cảm biến · {f.alerts} cảnh báo
                </span>
              </span>
              <span className="text-[12px] font-semibold tabular-nums" style={{ color: statusColor[f.status] }}>
                {f.healthPct}%
              </span>
              {f.detailed && <span className="text-[12px] text-sys-blue">›</span>}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-card border border-separator bg-white p-3 shadow-sm">
        <h3 className="mb-1 text-[13px] font-semibold text-ink">Cảnh báo toàn mạng theo {gran === 'month' ? 'tháng' : 'quý'}</h3>
        <LineChart
          points={a.alertTrend.map((y, x) => ({ x, y }))}
          color={statusColor.warning}
          yUnit=" cảnh báo"
          xLabel={a.periods[a.periods.length - 1]}
        />
      </div>

      <div className="rounded-card border border-separator bg-white p-3 shadow-sm">
        <h3 className="mb-2 text-[13px] font-semibold text-ink">Cảnh báo theo nhà máy</h3>
        <HeatGrid
          rows={a.perFactory.map((f) => f.intensity)}
          rowLabels={a.perFactory.map((f) => shortName(f.name))}
          colLabels={a.periods}
          cell={gran === 'month' ? 15 : 26}
          gap={3}
          labelW={64}
          cellColor={(r, c) => statusColor[a.perFactory[r].cellStatus[c]]}
          onCellTitle={(r, c) =>
            `${shortName(a.perFactory[r].name)} · ${a.periods[c]}: ${a.perFactory[r].alertSeries[c]} cảnh báo`
          }
        />
        <div className="mt-2 flex items-center gap-3 text-[10px] text-ink-tertiary">
          <Legend color={statusColor.normal} label="Bình thường" />
          <Legend color={statusColor.warning} label="Cảnh báo" />
          <Legend color={statusColor.critical} label="Nguy hiểm" />
        </div>
      </div>

      <div className="flex gap-3">
        <div className="flex flex-col items-center rounded-card border border-separator bg-white p-3 shadow-sm">
          <Donut
            size={104}
            segments={[
              { label: 'Normal', value: a.statusBreakdown.normal, color: statusColor.normal },
              { label: 'Warning', value: a.statusBreakdown.warning, color: statusColor.warning },
              { label: 'Critical', value: a.statusBreakdown.critical, color: statusColor.critical },
              { label: 'Offline', value: a.statusBreakdown.offline, color: statusColor.offline },
            ]}
            centerLabel={`${a.kpis.stabilityPct}%`}
            centerSub="Ổn định"
          />
        </div>
        <div className="flex-1 rounded-card border border-separator bg-white p-3 shadow-sm">
          <h3 className="mb-2 text-[13px] font-semibold text-ink">Nhà máy nhiều cảnh báo</h3>
          <RankBars
            unit=""
            color={statusColor.warning}
            rows={a.topFactories.map((t) => ({ ...t, label: shortName(t.label) }))}
            onSelect={(id) => a.perFactory.find((f) => f.id === id)?.detailed && enterSite(id)}
          />
        </div>
      </div>
    </div>
  )
}

const SEV: Record<Status, number> = { critical: 0, warning: 1, offline: 2, normal: 3 }

function shortName(name: string): string {
  return name.replace(/^Nhà máy\s+/i, '')
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1">
      <span className="h-2 w-2 rounded-sm" style={{ background: color }} />
      {label}
    </span>
  )
}
