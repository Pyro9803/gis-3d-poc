import { AnimatePresence, motion } from 'framer-motion'
import { useStore, selectedAsset } from '../../store/useStore'
import { FactoryScene } from './FactoryScene'
import { Sparkline } from '../charts/Sparkline'
import { statusColor } from '../../lib/status'
import { StatusPill } from '../panels/parts'
import { sensorValueText } from '../panels/format'

export function FactoryModal() {
  const show3D = useStore((s) => s.show3D)
  const close3D = useStore((s) => s.close3D)
  const site = useStore((s) => s.model.sites.find((x) => x.id === s.selectedSiteId))
  const asset = useStore(selectedAsset)
  const sensors = useStore((s) => s.model.sensors).filter((x) => x.assetId === asset?.id)

  return (
    <AnimatePresence>
      {show3D && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="absolute inset-0 z-50 overflow-hidden bg-gradient-to-b from-[#dbe6f2] to-[#c4d2e2]"
        >
          <FactoryScene />

          <motion.div
            initial={{ y: -16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.15 }}
            className="pointer-events-none absolute left-5 top-5"
          >
            <div className="material flex flex-col rounded-card px-4 py-2.5 shadow-card">
              <h2 className="text-[20px] font-bold tracking-tight text-ink">{site?.name ?? 'Nhà máy'}</h2>
              <p className="text-[13px] text-ink-secondary">
                Digital Twin 3D · {site?.sensorCount ?? 0} cảm biến · {site?.alertCount ?? 0} cảnh báo
              </p>
            </div>
          </motion.div>

          <button
            onClick={close3D}
            className="material absolute right-5 top-5 flex h-11 items-center gap-2 rounded-full px-4 text-[14px] font-semibold text-ink shadow-card transition-colors hover:bg-white"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M11 18l-6-6 6-6" />
            </svg>
            Bản đồ
          </button>

          <div className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-white/70 px-3 py-1 text-[12px] text-ink-tertiary backdrop-blur">
            Kéo để xoay · cuộn để zoom · bấm vào thiết bị
          </div>

          <motion.aside
            initial={{ x: 340, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 26, delay: 0.1 }}
            className="material-thick absolute bottom-5 right-5 top-[88px] flex w-[320px] flex-col overflow-hidden rounded-card border border-white/60 shadow-card"
          >
            {asset ? (
              <>
                <div className="flex items-center justify-between border-b border-separator px-4 py-3">
                  <div>
                    <h3 className="text-[15px] font-semibold text-ink">{asset.name}</h3>
                    <p className="text-[12px] text-ink-tertiary">{asset.type} · {sensors.length} cảm biến</p>
                  </div>
                  <StatusPill status={asset.status} />
                </div>
                <div className="flex-1 space-y-2 overflow-y-auto p-3">
                  {sensors.length === 0 && (
                    <p className="text-[12px] text-ink-tertiary">Thiết bị chưa gắn cảm biến.</p>
                  )}
                  {sensors.map((s) => (
                    <div key={s.id} className="rounded-card border border-separator p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[13px] font-medium text-ink">{s.name}</span>
                        <span className="text-[13px] font-semibold tabular-nums" style={{ color: statusColor[s.status] }}>
                          {sensorValueText(s)}
                        </span>
                      </div>
                      {s.type !== 'door' && s.history.length > 1 && (
                        <div className="mt-1.5">
                          <Sparkline values={s.history} height={30} color={statusColor[s.status]} />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex flex-1 items-center justify-center p-6 text-center text-[13px] text-ink-tertiary">
                Bấm vào một thiết bị trong không gian 3D để xem cảm biến.
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
