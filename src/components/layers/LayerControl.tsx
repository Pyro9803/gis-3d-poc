import { useStore } from '../../store/useStore'
import type { LayerKey } from '../../store/useStore'

const LAYERS: { key: LayerKey; label: string }[] = [
  { key: 'boundary', label: 'Ranh giới' },
  { key: 'zones', label: 'Khu vực' },
  { key: 'assets', label: 'Thiết bị' },
  { key: 'sensors', label: 'Cảm biến' },
  { key: 'alerts', label: 'Cảnh báo' },
]

export function LayerControl() {
  const view = useStore((s) => s.view)
  const layers = useStore((s) => s.layers)
  const toggleLayer = useStore((s) => s.toggleLayer)
  if (view !== 'site') return null

  return (
    <div className="pointer-events-auto absolute bottom-3 left-1/2 z-20 -translate-x-1/2 rounded-full bg-surface-grouped/85 px-2 py-1.5 shadow-card backdrop-blur-xl">
      <div className="flex items-center gap-1">
        {LAYERS.map((l) => {
          const on = layers[l.key]
          return (
            <button
              key={l.key}
              onClick={() => toggleLayer(l.key)}
              className={`rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors ${
                on ? 'bg-sys-blue text-white' : 'text-ink-secondary hover:bg-black/[0.05]'
              }`}
            >
              {l.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
