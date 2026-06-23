import type { Site } from '../types'
import { BAC_NINH_ORIGIN } from './bacninh'

// Three factories across northern + southern Vietnam. Bắc Ninh is the detailed
// demo site — its zones/assets/sensors live in bacninh.ts and drive status live.
// Hải Phòng and HCM are overview-only with seeded status.
export const SITE_SEEDS: Omit<Site, 'sensorCount' | 'alertCount'>[] = [
  {
    id: 'bac-ninh',
    name: 'Nhà máy Bắc Ninh',
    lng: BAC_NINH_ORIGIN[0],
    lat: BAC_NINH_ORIGIN[1],
    detailed: true,
    status: 'normal',
  },
  {
    id: 'hai-phong',
    name: 'Nhà máy Hải Phòng',
    lng: 106.6881,
    lat: 20.8449,
    detailed: false,
    status: 'warning',
  },
  {
    id: 'hcm',
    name: 'Nhà máy HCM',
    lng: 106.6601,
    lat: 10.7626,
    detailed: false,
    status: 'normal',
  },
]

// Overview-only sites report a static sensor/alert count for the network list.
export const STATIC_SITE_META: Record<string, { sensorCount: number; alertCount: number }> = {
  'hai-phong': { sensorCount: 14, alertCount: 1 },
  hcm: { sensorCount: 11, alertCount: 0 },
}
