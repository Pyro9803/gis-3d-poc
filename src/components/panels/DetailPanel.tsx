import { useStore } from '../../store/useStore'
import { OverviewPanel } from './OverviewPanel'
import { SitePanel } from './SitePanel'
import { ZonePanel } from './ZonePanel'
import { AssetPanel } from './AssetPanel'
import { SensorPanel } from './SensorPanel'

// Right-docked panel. Picks content from the current view + selection.
export function DetailPanel() {
  const view = useStore((s) => s.view)
  const selectedSensorId = useStore((s) => s.selectedSensorId)
  const selectedAssetId = useStore((s) => s.selectedAssetId)
  const selectedZoneId = useStore((s) => s.selectedZoneId)

  let content
  if (view === 'overview') content = <OverviewPanel />
  else if (selectedSensorId) content = <SensorPanel />
  else if (selectedAssetId) content = <AssetPanel />
  else if (selectedZoneId) content = <ZonePanel />
  else content = <SitePanel />

  return (
    <aside className="pointer-events-auto absolute right-3 top-20 bottom-3 z-20 w-[400px] max-w-[calc(100vw-24px)] overflow-y-auto rounded-sheet bg-surface-grouped/80 p-3 shadow-sheet backdrop-blur-xl">
      {content}
    </aside>
  )
}
