import { buildFactory, type Arrangement } from './factoryTemplate'

export const HCM_ORIGIN: [number, number] = [106.6601, 10.7626]

// Rearranged layout:  [OP][C][B] / [A][WH]
const ARRANGEMENT: Arrangement = {
  'Z-OP': { col: 0, row: 0 },
  'Z-C': { col: 1, row: 0 },
  'Z-B': { col: 2, row: 0 },
  'Z-A': { col: 0, row: 1 },
  'Z-WH': { col: 1, row: 1 },
}

export const HCM = buildFactory('hcm', HCM_ORIGIN, ARRANGEMENT)
