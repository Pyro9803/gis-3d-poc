import { useStore, selectedZone } from '../../store/useStore'
import { ZoneDashboard } from './ZoneDashboard'

// Left-docked analytics: month/quarter sensor data for the selected zone. The right
// dock keeps the live/current readings; this panel holds the historical aggregates.
export function ZoneAnalyticsPanel() {
  const view = useStore((s) => s.view)
  const zone = useStore(selectedZone)
  if (view !== 'site' || !zone) return null

  return (
    <aside className="pointer-events-auto absolute left-3 top-20 bottom-[132px] z-20 w-[420px] max-w-[calc(100vw-24px)] overflow-y-auto rounded-sheet bg-surface-grouped/80 p-3 shadow-sheet backdrop-blur-xl">
      <ZoneDashboard zone={zone} />
    </aside>
  )
}
