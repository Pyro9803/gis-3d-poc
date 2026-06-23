import { useStore } from '../../store/useStore'

export function TopBar() {
  const view = useStore((s) => s.view)
  const running = useStore((s) => s.running)
  const toggleRunning = useStore((s) => s.toggleRunning)
  const backToOverview = useStore((s) => s.backToOverview)

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-3 p-3">
      <div className="pointer-events-auto flex items-center gap-2.5">
        <div className="material flex h-11 items-center gap-2.5 rounded-full px-3.5 shadow-pill">
          <img src="/blueoc_logo.webp" alt="BlueOC" className="h-7 w-7 rounded-full object-contain" />
          <div className="flex flex-col leading-none">
            <span className="text-[15px] font-semibold tracking-tight text-ink">Factory Twin</span>
            <span className="text-[10px] font-medium tracking-wide text-ink-secondary">by BlueOC</span>
          </div>
        </div>

        {view === 'site' && (
          <button
            onClick={backToOverview}
            className="material flex h-11 items-center gap-1.5 rounded-full px-4 text-[13px] font-medium text-ink-secondary shadow-pill"
          >
            ‹ Tổng quan
          </button>
        )}
      </div>

      <div className="pointer-events-auto flex items-center gap-2">
        <button
          onClick={toggleRunning}
          title={running ? 'Pause live data' : 'Resume live data'}
          className="material flex h-11 items-center gap-1.5 rounded-full px-3.5 shadow-pill"
        >
          <span className="h-2 w-2 rounded-full" style={{ background: running ? '#34c759' : '#ff9500' }} />
          <span className="text-[13px] font-medium text-ink-secondary">{running ? 'Live' : 'Paused'}</span>
        </button>
      </div>
    </div>
  )
}
