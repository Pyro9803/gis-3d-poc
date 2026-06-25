import type { AssetType, SensorType, SensorUnit, Threshold, ZoneKind } from '../types'

// Single source of truth for the Bắc Ninh demo-site location. The factory sits on
// open farmland south of QL.18 (Đường Trần Hưng Đạo), clear of the schools and
// village built-up area to the north, so the synthetic ~415m × 333m layout overlays
// empty ground. Everything below is expressed as a [lng,lat] offset from this origin
// via at(), so the whole factory relocates by editing one constant.
export const BAC_NINH_ORIGIN: [number, number] = [106.1712, 21.1377]

const at = (dx: number, dy: number): [number, number] => [BAC_NINH_ORIGIN[0] + dx, BAC_NINH_ORIGIN[1] + dy]

export const BAC_NINH_BOUNDARY: [number, number][] = [
  at(-0.002, -0.0015),
  at(0.002, -0.0015),
  at(0.002, 0.0015),
  at(-0.002, 0.0015),
]

export interface ZoneSeed {
  id: string
  name: string
  kind: ZoneKind
  color: string
  polygon: [number, number][]
}

export const ZONE_SEEDS: ZoneSeed[] = [
  {
    id: 'Z-A',
    name: 'Khu sản xuất A',
    kind: 'production',
    color: '#5856d6',
    polygon: [at(-0.0017, 0.0001), at(-0.0001, 0.0001), at(-0.0001, 0.0012), at(-0.0017, 0.0012)],
  },
  {
    id: 'Z-B',
    name: 'Khu sản xuất B',
    kind: 'production',
    color: '#5ac8fa',
    polygon: [at(0.0001, 0.0001), at(0.0017, 0.0001), at(0.0017, 0.0012), at(0.0001, 0.0012)],
  },
  {
    id: 'Z-C',
    name: 'Khu sản xuất C',
    kind: 'production',
    color: '#af52de',
    polygon: [at(0.0001, -0.0012), at(0.0017, -0.0012), at(0.0017, -0.0001), at(0.0001, -0.0001)],
  },
  {
    id: 'Z-WH',
    name: 'Nhà kho nguyên liệu',
    kind: 'warehouse',
    color: '#ff9500',
    polygon: [at(-0.0017, -0.0012), at(-0.0001, -0.0012), at(-0.0001, -0.0004), at(-0.0017, -0.0004)],
  },
  {
    id: 'Z-OP',
    name: 'Tòa nhà vận hành',
    kind: 'operation',
    color: '#34c759',
    polygon: [at(-0.0017, -0.0003), at(-0.0001, -0.0003), at(-0.0001, 0.0), at(-0.0017, 0.0)],
  },
]

export interface AssetSeed {
  id: string
  name: string
  type: AssetType
  zoneId: string
  lng: number
  lat: number
}

const asset = (id: string, name: string, type: AssetType, zoneId: string, dx: number, dy: number): AssetSeed => {
  const [lng, lat] = at(dx, dy)
  return { id, name, type, zoneId, lng, lat }
}

export const ASSET_SEEDS: AssetSeed[] = [
  // Zone A
  asset('motor-a01', 'Motor A01', 'motor', 'Z-A', -0.0013, 0.0009),
  asset('conveyor-a01', 'Băng tải A01', 'conveyor', 'Z-A', -0.0007, 0.0007),
  asset('robot-a01', 'Robot gắp hàng A01', 'robot', 'Z-A', -0.0011, 0.0003),
  // Zone B
  asset('motor-b01', 'Motor B01', 'motor', 'Z-B', 0.0006, 0.0008),
  asset('conveyor-b01', 'Băng tải B01', 'conveyor', 'Z-B', 0.0012, 0.0005),
  // Zone C
  asset('press-c01', 'Máy ép C01', 'press', 'Z-C', 0.0007, -0.0005),
  asset('pressmotor-c01', 'Motor máy ép C01', 'motor', 'Z-C', 0.0012, -0.0008),
  // Warehouse
  asset('forklift-w01', 'Xe nâng W01', 'forklift', 'Z-WH', -0.0011, -0.0007),
  asset('temparea-wh', 'Khu đo nhiệt độ kho', 'tempArea', 'Z-WH', -0.0006, -0.001),
  // Operation building
  asset('cabinet-op01', 'Tủ điện vận hành OP01', 'cabinet', 'Z-OP', -0.0009, -0.00015),
]

export interface SensorSeed {
  id: string
  name: string
  type: SensorType
  unit: SensorUnit
  value: number | string
  threshold: Threshold
  assetId: string | null
  zoneId: string
}

const num = (warnAbove: number, critAbove: number): Threshold => ({ kind: 'numeric', warnAbove, critAbove })

export const SENSOR_SEEDS: SensorSeed[] = [
  // Motor A01 — the vibration scenario target
  { id: 's-mota01-vib', name: 'Cảm biến rung Motor A01', type: 'vibration', unit: 'mm/s', value: 2.8, threshold: num(4.5, 7.1), assetId: 'motor-a01', zoneId: 'Z-A' },
  { id: 's-mota01-temp', name: 'Cảm biến nhiệt Motor A01', type: 'temperature', unit: '°C', value: 46, threshold: num(70, 85), assetId: 'motor-a01', zoneId: 'Z-A' },
  { id: 's-mota01-cur', name: 'Cảm biến dòng điện Motor A01', type: 'current', unit: 'A', value: 12, threshold: num(18, 22), assetId: 'motor-a01', zoneId: 'Z-A' },
  // Other Zone A assets
  { id: 's-cona01-cur', name: 'Cảm biến dòng điện Băng tải A01', type: 'current', unit: 'A', value: 8, threshold: num(14, 18), assetId: 'conveyor-a01', zoneId: 'Z-A' },
  { id: 's-roba01-temp', name: 'Cảm biến nhiệt Robot A01', type: 'temperature', unit: '°C', value: 41, threshold: num(65, 80), assetId: 'robot-a01', zoneId: 'Z-A' },
  // Zone A — zone-direct (overheat scenario target on temp)
  { id: 's-za-temp', name: 'Cảm biến nhiệt độ Khu sản xuất A', type: 'temperature', unit: '°C', value: 38, threshold: num(45, 50), assetId: null, zoneId: 'Z-A' },
  { id: 's-za-hum', name: 'Cảm biến độ ẩm Khu sản xuất A', type: 'humidity', unit: '%', value: 55, threshold: num(75, 85), assetId: null, zoneId: 'Z-A' },
  { id: 's-za-pow', name: 'Đồng hồ điện Khu sản xuất A', type: 'power', unit: 'kW', value: 320, threshold: num(450, 520), assetId: null, zoneId: 'Z-A' },
  // Zone B
  { id: 's-motb01-vib', name: 'Cảm biến rung Motor B01', type: 'vibration', unit: 'mm/s', value: 3.1, threshold: num(4.5, 7), assetId: 'motor-b01', zoneId: 'Z-B' },
  { id: 's-motb01-temp', name: 'Cảm biến nhiệt Motor B01', type: 'temperature', unit: '°C', value: 44, threshold: num(70, 85), assetId: 'motor-b01', zoneId: 'Z-B' },
  { id: 's-conb01-cur', name: 'Cảm biến dòng điện Băng tải B01', type: 'current', unit: 'A', value: 7, threshold: num(14, 18), assetId: 'conveyor-b01', zoneId: 'Z-B' },
  // Zone C
  { id: 's-presc01-pres', name: 'Cảm biến áp suất Máy ép C01', type: 'pressure', unit: 'bar', value: 145, threshold: num(180, 200), assetId: 'press-c01', zoneId: 'Z-C' },
  { id: 's-pmotc01-temp', name: 'Cảm biến nhiệt Motor máy ép C01', type: 'temperature', unit: '°C', value: 48, threshold: num(70, 85), assetId: 'pressmotor-c01', zoneId: 'Z-C' },
  // Warehouse
  { id: 's-wh-temp', name: 'Cảm biến nhiệt độ Nhà kho', type: 'temperature', unit: '°C', value: 28, threshold: num(35, 42), assetId: 'temparea-wh', zoneId: 'Z-WH' },
  { id: 's-wh-hum', name: 'Cảm biến độ ẩm Nhà kho', type: 'humidity', unit: '%', value: 60, threshold: num(75, 85), assetId: 'temparea-wh', zoneId: 'Z-WH' },
  { id: 's-wh-door', name: 'Cảm biến trạng thái cửa kho', type: 'door', unit: 'Open/Closed', value: 'Closed', threshold: { kind: 'discrete', normalValue: 'Closed' }, assetId: null, zoneId: 'Z-WH' },
  // Operation building
  { id: 's-op-pow', name: 'Cảm biến điện năng Tòa nhà vận hành', type: 'power', unit: 'kW', value: 95, threshold: num(130, 150), assetId: 'cabinet-op01', zoneId: 'Z-OP' },
  { id: 's-op-co2', name: 'Cảm biến CO₂ phòng vận hành', type: 'co2', unit: 'ppm', value: 620, threshold: num(1000, 1500), assetId: null, zoneId: 'Z-OP' },
]
