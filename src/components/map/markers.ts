import type { Asset, AssetType, Sensor, Site } from '../../types'
import { statusColor } from '../../lib/status'

// All map markers are raw DOM so MapLibre can anchor them. They share the
// `.ev-pin` hover/transition styling from index.css.

const ASSET_GLYPH: Record<AssetType, string> = {
  motor: 'M',
  conveyor: '▭',
  robot: 'R',
  press: 'P',
  forklift: 'F',
  cabinet: 'E',
  tempArea: '°',
}

// ---- Site pin (overview): teardrop with factory glyph + alert badge ----
export function buildSitePin(): HTMLDivElement {
  const root = document.createElement('div')
  root.className = 'ev-pin'
  root.innerHTML = `
    <div style="position:relative;display:flex;flex-direction:column;align-items:center;">
      <div class="pin-pulse" style="position:absolute;top:2px;width:38px;height:38px;border-radius:50%;"></div>
      <div class="pin-body" style="
        position:relative;width:38px;height:38px;border-radius:50%;
        background:#fff;display:flex;align-items:center;justify-content:center;
        box-shadow:0 6px 16px rgba(0,0,0,0.25);border:2.5px solid #34c759;font-size:18px;">🏭
        <div class="pin-badge" style="
          position:absolute;top:-6px;right:-6px;min-width:16px;height:16px;padding:0 4px;
          border-radius:8px;background:#34c759;color:#fff;font-size:10px;font-weight:700;
          display:flex;align-items:center;justify-content:center;border:1.5px solid #fff;
          font-family:-apple-system,Inter,sans-serif;">0</div>
      </div>
      <div class="pin-stem" style="width:2px;height:7px;background:#34c759;margin-top:-1px;
        border-radius:0 0 2px 2px;box-shadow:0 2px 3px rgba(0,0,0,0.2);"></div>
    </div>`
  return root
}

export function updateSitePin(el: HTMLDivElement, site: Site, selected: boolean) {
  const color = statusColor[site.status]
  const body = el.querySelector<HTMLDivElement>('.pin-body')!
  const badge = el.querySelector<HTMLDivElement>('.pin-badge')!
  const stem = el.querySelector<HTMLDivElement>('.pin-stem')!
  const pulse = el.querySelector<HTMLDivElement>('.pin-pulse')!

  body.style.borderColor = color
  badge.style.background = color
  badge.textContent = site.alertCount > 0 ? String(site.alertCount) : '•'
  stem.style.background = color
  el.title = `${site.name} — ${site.sensorCount} sensors`

  const scale = selected ? 1.2 : 1
  body.style.transform = `scale(${scale})`
  if (site.status === 'critical' || site.status === 'warning') {
    pulse.style.background = color
    pulse.style.opacity = '0.35'
    pulse.classList.add('ev-pin-pulse')
  } else {
    pulse.classList.remove('ev-pin-pulse')
    pulse.style.opacity = '0'
  }
}

// ---- Asset pin (site view): rounded square with type glyph ----
// NB: never set position on root — MapLibre makes it absolute (shrink-to-fit). A
// relative root would stretch full-width and the center anchor (-50%) would fling it off.
export function buildAssetPin(): HTMLDivElement {
  const root = document.createElement('div')
  root.className = 'ev-pin'
  root.innerHTML = `
    <div style="position:relative;display:flex;align-items:center;justify-content:center;">
      <div class="pin-pulse" style="position:absolute;inset:-5px;border-radius:9px;"></div>
      <div class="pin-body" style="
        position:relative;width:22px;height:22px;border-radius:6px;background:#fff;
        display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;
        color:#1c1c1e;border:2px solid #34c759;box-shadow:0 3px 8px rgba(0,0,0,0.25);
        font-family:-apple-system,Inter,sans-serif;"></div>
    </div>`
  return root
}

export function updateAssetPin(el: HTMLDivElement, asset: Asset, selected: boolean, showAlerts: boolean) {
  const color = statusColor[asset.status]
  const body = el.querySelector<HTMLDivElement>('.pin-body')!
  const pulse = el.querySelector<HTMLDivElement>('.pin-pulse')!
  body.style.borderColor = color
  body.textContent = ASSET_GLYPH[asset.type]
  el.title = asset.name
  body.style.transform = selected ? 'scale(1.25)' : 'scale(1)'
  body.style.zIndex = selected ? '10' : '1'
  const alert = asset.status === 'warning' || asset.status === 'critical'
  if (showAlerts && alert) {
    pulse.style.background = color
    pulse.style.opacity = '0.4'
    pulse.classList.add('ev-pin-pulse')
  } else {
    pulse.classList.remove('ev-pin-pulse')
    pulse.style.opacity = '0'
  }
}

// ---- Sensor pin (site view): small dot ----
export function buildSensorPin(): HTMLDivElement {
  const root = document.createElement('div')
  root.className = 'ev-pin'
  root.innerHTML = `
    <div style="position:relative;display:flex;align-items:center;justify-content:center;">
      <div class="pin-pulse" style="position:absolute;inset:-4px;border-radius:50%;"></div>
      <div class="pin-body" style="position:relative;width:12px;height:12px;border-radius:50%;
        background:#34c759;border:2px solid #fff;box-shadow:0 2px 5px rgba(0,0,0,0.3);"></div>
    </div>`
  return root
}

export function updateSensorPin(el: HTMLDivElement, sensor: Sensor, selected: boolean, showAlerts: boolean, ownerName?: string) {
  const color = statusColor[sensor.status]
  const body = el.querySelector<HTMLDivElement>('.pin-body')!
  const pulse = el.querySelector<HTMLDivElement>('.pin-pulse')!
  body.style.background = color
  const reading = `${sensor.value}${sensor.type === 'door' ? '' : ' ' + sensor.unit}`
  el.title = ownerName ? `${ownerName} › ${sensor.name}: ${reading}` : `${sensor.name}: ${reading}`
  body.style.transform = selected ? 'scale(1.5)' : 'scale(1)'
  body.style.zIndex = selected ? '10' : '1'
  const alert = sensor.status === 'warning' || sensor.status === 'critical'
  if (showAlerts && alert) {
    pulse.style.background = color
    pulse.style.opacity = '0.45'
    pulse.classList.add('ev-pin-pulse')
  } else {
    pulse.classList.remove('ev-pin-pulse')
    pulse.style.opacity = '0'
  }
}
