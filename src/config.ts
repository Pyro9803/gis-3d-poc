import { BAC_NINH_ORIGIN } from './data/bacninh'

// MapTiler API key — set VITE_MAPTILER_KEY in a .env file (see .env.example).
export const MAPTILER_KEY = import.meta.env.VITE_MAPTILER_KEY ?? ''

// Overview camera: framed to show all 3 factories across Vietnam.
export const OVERVIEW = {
  center: [106.4, 16.0] as [number, number],
  zoom: 5,
  pitch: 0,
  bearing: 0,
}

// Detailed-site camera: the Bắc Ninh factory layout.
export const SITE_CAMERA = {
  center: BAC_NINH_ORIGIN,
  zoom: 16.2,
  pitch: 50,
  bearing: -20,
}

export const HAS_KEY = MAPTILER_KEY.length > 0
