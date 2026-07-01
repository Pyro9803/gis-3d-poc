// ---- Factory GIS digital twin domain ----
// Hierarchy: Site → Zone → Asset → Sensor. Status rolls up from sensors.

export type Status = 'normal' | 'warning' | 'critical' | 'offline'

export type SensorType =
  | 'vibration'
  | 'temperature'
  | 'current'
  | 'humidity'
  | 'power'
  | 'pressure'
  | 'door'
  | 'co2'

export type SensorUnit = '°C' | '%' | 'mm/s' | 'A' | 'kW' | 'bar' | 'ppm' | 'Open/Closed'

// Numeric sensors breach thresholds; discrete sensors (door) match a normal value.
export interface NumericThreshold {
  kind: 'numeric'
  warnAbove?: number
  critAbove?: number
  warnBelow?: number
  critBelow?: number
}

export interface DiscreteThreshold {
  kind: 'discrete'
  normalValue: string // e.g. "Closed"; anything else ⇒ warning
}

export type Threshold = NumericThreshold | DiscreteThreshold

export interface Sensor {
  id: string
  name: string
  type: SensorType
  unit: SensorUnit
  value: number | string
  baseline: number // sim setpoint the live value mean-reverts toward (the fault engine ramps it)
  status: Status
  threshold: Threshold
  siteId: string
  assetId: string | null // attached to an asset…
  zoneId: string // …and always belongs to a zone (directly or via its asset)
  history: number[] // recent numeric readings (empty for discrete)
  lastUpdate: number // epoch ms
}

export type AssetType =
  | 'motor'
  | 'conveyor'
  | 'robot'
  | 'press'
  | 'forklift'
  | 'cabinet'
  | 'tempArea'

export interface Asset {
  id: string
  name: string
  type: AssetType
  siteId: string
  zoneId: string
  lng: number
  lat: number
  status: Status // derived from its sensors
  sensorIds: string[]
}

export type ZoneKind = 'production' | 'warehouse' | 'operation'

export interface Zone {
  id: string
  name: string
  kind: ZoneKind
  siteId: string
  color: string // base hex for legend
  polygon: [number, number][] // [lng, lat] ring, closed implicitly
  status: Status // derived from assets + zone-direct sensors
  assetIds: string[]
  sensorIds: string[] // sensors attached directly to the zone (not an asset)
}

export interface Site {
  id: string
  name: string
  lng: number
  lat: number
  detailed: boolean // Bắc Ninh is the drill-down demo site
  status: Status // derived from zones (detailed site) or seeded (others)
  sensorCount: number
  alertCount: number
  boundary?: [number, number][] // factory outline (detailed site only)
}

// The full live model across all detailed sites (flat arrays, filter by siteId).
export interface FactoryModel {
  sites: Site[]
  zones: Zone[]
  assets: Asset[]
  sensors: Sensor[]
}

export interface SiteKpis {
  totalSensors: number
  normal: number
  warning: number
  critical: number
  offline: number
  uptime: number // % of sensors online (not offline)
  alertCount: number
}

// ---- Alerts & maintenance ----
export type AlertSeverity = 'critical' | 'warning' | 'info'

export interface Alert {
  id: string
  severity: AlertSeverity
  title: string
  zoneId: string
  zoneName: string
  detail: string
}

export type TicketStatus = 'open' | 'in_progress' | 'resolved'

export interface Ticket {
  id: string
  title: string
  zoneName: string
  priority: 'high' | 'medium' | 'low'
  status: TicketStatus
  assignee: string
  age: string
}

