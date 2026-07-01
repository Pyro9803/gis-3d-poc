import { buildFactory, type Arrangement, type BuiltFactory } from './factoryTemplate'

export const HAI_PHONG_ORIGIN: [number, number] = [106.6881, 20.8449]

// Rearranged layout:  [WH][A] / [OP][B] / [C][ ]
const ARRANGEMENT: Arrangement = {
  'Z-WH': { col: 0, row: 0 },
  'Z-A': { col: 1, row: 0 },
  'Z-OP': { col: 0, row: 1 },
  'Z-B': { col: 1, row: 1 },
  'Z-C': { col: 0, row: 2 },
}

const base = buildFactory('hai-phong', HAI_PHONG_ORIGIN, ARRANGEMENT)

// One motor runs hot so the site holds a live warning (matches its overview status).
export const HAI_PHONG: BuiltFactory = {
  ...base,
  sensors: base.sensors.map((s) => (s.id === 'hai-phong::s-mota01-vib' ? { ...s, value: 5 } : s)),
}
