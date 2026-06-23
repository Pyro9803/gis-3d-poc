import { useEffect } from 'react'
import { useStore } from './store/useStore'
import { MapCanvas } from './components/map/MapCanvas'
import { TopBar } from './components/shell/TopBar'
import { DetailPanel } from './components/panels/DetailPanel'
import { ZoneAnalyticsPanel } from './components/panels/ZoneAnalyticsPanel'
import { LayerControl } from './components/layers/LayerControl'
import { SimulatorPanel } from './components/iot/SimulatorPanel'
import { FactoryModal } from './components/site3d/FactoryModal'

export default function App() {
  const tick = useStore((s) => s.tick)

  // Real-time IoT loop.
  useEffect(() => {
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [tick])

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-surface-grouped">
      <MapCanvas />
      <TopBar />
      <DetailPanel />
      <ZoneAnalyticsPanel />
      <LayerControl />
      <SimulatorPanel />
      <FactoryModal />
    </div>
  )
}
