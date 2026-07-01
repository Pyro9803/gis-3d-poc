import type { Site } from '../types'
import { BAC_NINH_BOUNDARY, BAC_NINH_ORIGIN } from './bacninh'
import { HAI_PHONG, HAI_PHONG_ORIGIN } from './haiphong'
import { HCM, HCM_ORIGIN } from './hcm'

// Three drill-down factories across Vietnam. Bắc Ninh is authored by hand in bacninh.ts;
// Hải Phòng and HCM reuse that blueprint rearranged onto a grid (see factoryTemplate.ts).
export const SITE_SEEDS: Omit<Site, 'sensorCount' | 'alertCount'>[] = [
  {
    id: 'bac-ninh',
    name: 'Nhà máy Bắc Ninh',
    lng: BAC_NINH_ORIGIN[0],
    lat: BAC_NINH_ORIGIN[1],
    detailed: true,
    status: 'normal',
    boundary: BAC_NINH_BOUNDARY,
  },
  {
    id: 'hai-phong',
    name: 'Nhà máy Hải Phòng',
    lng: HAI_PHONG_ORIGIN[0],
    lat: HAI_PHONG_ORIGIN[1],
    detailed: true,
    status: 'warning',
    boundary: HAI_PHONG.boundary,
  },
  {
    id: 'hcm',
    name: 'Nhà máy HCM',
    lng: HCM_ORIGIN[0],
    lat: HCM_ORIGIN[1],
    detailed: true,
    status: 'normal',
    boundary: HCM.boundary,
  },
]
