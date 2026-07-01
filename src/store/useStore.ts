import { create } from 'zustand'
import type { Alert, Asset, FactoryModel, Sensor, SiteKpis, Ticket, TicketStatus, Zone } from '../types'
import { computeKpis, createModel, deriveAlerts, tickModel } from '../services/mockData'
import { INITIAL_TICKETS } from '../services/operatorData'

export type View = 'overview' | 'site'

export interface LayerState {
  boundary: boolean
  zones: boolean
  assets: boolean
  sensors: boolean
  alerts: boolean
}

export type LayerKey = keyof LayerState

export interface AppState {
  model: FactoryModel
  kpis: SiteKpis
  alerts: Alert[]
  tickets: Ticket[]

  view: View
  selectedSiteId: string | null
  selectedZoneId: string | null
  selectedAssetId: string | null
  selectedSensorId: string | null

  layers: LayerState

  show3D: boolean
  running: boolean
  tickCount: number

  // actions
  tick: () => void
  enterSite: (id: string) => void
  backToOverview: () => void
  selectZone: (id: string | null) => void
  selectAsset: (id: string | null) => void
  selectSensor: (id: string | null) => void
  toggleLayer: (key: LayerKey) => void
  open3D: () => void
  close3D: () => void
  toggleRunning: () => void
  setTicketStatus: (id: string, status: TicketStatus) => void
}

const initialModel = createModel()

export const useStore = create<AppState>((set, get) => ({
  model: initialModel,
  kpis: computeKpis(initialModel),
  alerts: deriveAlerts(initialModel),
  tickets: INITIAL_TICKETS,

  view: 'overview',
  selectedSiteId: null,
  selectedZoneId: null,
  selectedAssetId: null,
  selectedSensorId: null,

  layers: { boundary: true, zones: true, assets: true, sensors: true, alerts: true },

  show3D: false,
  running: true,
  tickCount: 0,

  tick: () => {
    if (!get().running) return
    const tickCount = get().tickCount
    const model = tickModel(get().model, tickCount)
    set({ model, kpis: computeKpis(model), alerts: deriveAlerts(model), tickCount: tickCount + 1 })
  },

  enterSite: (id) => {
    const site = get().model.sites.find((s) => s.id === id)
    if (!site?.detailed) return // only detailed sites drill down
    set({ view: 'site', selectedSiteId: id, selectedZoneId: null, selectedAssetId: null, selectedSensorId: null })
  },
  backToOverview: () =>
    set({ view: 'overview', selectedZoneId: null, selectedAssetId: null, selectedSensorId: null, show3D: false }),

  selectZone: (id) => set({ selectedZoneId: id, selectedAssetId: null, selectedSensorId: null }),
  selectAsset: (id) => {
    const asset = get().model.assets.find((a) => a.id === id)
    set({ selectedAssetId: id, selectedZoneId: asset?.zoneId ?? get().selectedZoneId, selectedSensorId: null })
  },
  selectSensor: (id) => {
    const sensor = get().model.sensors.find((s) => s.id === id)
    set({
      selectedSensorId: id,
      selectedAssetId: sensor?.assetId ?? null,
      selectedZoneId: sensor?.zoneId ?? get().selectedZoneId,
    })
  },

  toggleLayer: (key) => set((s) => ({ layers: { ...s.layers, [key]: !s.layers[key] } })),

  open3D: () => set({ show3D: true }),
  close3D: () => set({ show3D: false }),
  toggleRunning: () => set({ running: !get().running }),

  setTicketStatus: (id, status) =>
    set((s) => ({ tickets: s.tickets.map((t) => (t.id === id ? { ...t, status } : t)) })),
}))

// Selectors
export const selectedZone = (s: AppState): Zone | null =>
  s.model.zones.find((z) => z.id === s.selectedZoneId) ?? null
export const selectedAsset = (s: AppState): Asset | null =>
  s.model.assets.find((a) => a.id === s.selectedAssetId) ?? null
export const selectedSensor = (s: AppState): Sensor | null =>
  s.model.sensors.find((x) => x.id === s.selectedSensorId) ?? null
