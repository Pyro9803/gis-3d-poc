import { useStore } from '../../store/useStore'
import { NetworkDashboard } from './NetworkDashboard'

// Left-docked analytics for the all-factories overview. The right dock keeps the live
// site list; this panel holds the network-wide month/quarter aggregates.
export function OverviewAnalyticsPanel() {
  const view = useStore((s) => s.view)
  if (view !== 'overview') return null

  return (
    <aside className="pointer-events-auto absolute left-3 top-20 bottom-3 z-20 w-[420px] max-w-[calc(100vw-24px)] overflow-y-auto rounded-sheet bg-surface-grouped/80 p-3 shadow-sheet backdrop-blur-xl">
      <NetworkDashboard />
    </aside>
  )
}
