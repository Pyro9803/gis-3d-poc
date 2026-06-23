// Minimal helpers for hand-rolled SVG charts — linear scales, path builders, ticks.

export function scaleLinear(domain: [number, number], range: [number, number]) {
  const [d0, d1] = domain
  const [r0, r1] = range
  const span = d1 - d0 || 1
  return (v: number) => r0 + ((v - d0) / span) * (r1 - r0)
}

// Build an SVG path "d" for a polyline through points.
export function linePath(pts: { x: number; y: number }[]): string {
  if (!pts.length) return ''
  return pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${round(p.x)} ${round(p.y)}`).join(' ')
}

// Closed area path from a baseline y.
export function areaPath(pts: { x: number; y: number }[], baselineY: number): string {
  if (!pts.length) return ''
  const top = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${round(p.x)} ${round(p.y)}`).join(' ')
  const first = pts[0]
  const last = pts[pts.length - 1]
  return `${top} L${round(last.x)} ${round(baselineY)} L${round(first.x)} ${round(baselineY)} Z`
}

// Band path (between hi and lo series) for forecast envelopes.
export function bandPath(hi: { x: number; y: number }[], lo: { x: number; y: number }[]): string {
  if (!hi.length || !lo.length) return ''
  const up = hi.map((p, i) => `${i === 0 ? 'M' : 'L'}${round(p.x)} ${round(p.y)}`).join(' ')
  const down = [...lo].reverse().map((p) => `L${round(p.x)} ${round(p.y)}`).join(' ')
  return `${up} ${down} Z`
}

// Describe an SVG arc for donuts / gauges (outer ring segment).
export function arcPath(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const s = polar(cx, cy, r, startDeg)
  const e = polar(cx, cy, r, endDeg)
  const large = endDeg - startDeg > 180 ? 1 : 0
  return `M${round(s.x)} ${round(s.y)} A${r} ${r} 0 ${large} 1 ${round(e.x)} ${round(e.y)}`
}

export function polar(cx: number, cy: number, r: number, deg: number): { x: number; y: number } {
  const rad = ((deg - 90) * Math.PI) / 180
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) }
}

// 5-step "nice" max for axes.
export function niceMax(v: number): number {
  if (v <= 0) return 1
  const mag = Math.pow(10, Math.floor(Math.log10(v)))
  const n = v / mag
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10
  return step * mag
}

function round(n: number): number {
  return Math.round(n * 100) / 100
}

// Green→orange→red ramp by intensity 0..1 (shared by heatmaps + choropleth legend).
export function heatColor(t: number): string {
  const x = Math.min(1, Math.max(0, t))
  if (x < 0.5) return lerpColor([52, 199, 89], [255, 149, 0], x / 0.5) // green→orange
  return lerpColor([255, 149, 0], [255, 59, 48], (x - 0.5) / 0.5) // orange→red
}

function lerpColor(a: number[], b: number[], t: number): string {
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * t))
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`
}
