import { areaPath, linePath, scaleLinear } from './chartUtils'

interface Props {
  values: number[]
  height?: number
  color?: string
  fill?: boolean
  nowIndex?: number
}

// Compact area/line for zone mini load profiles and inline trends.
export function Sparkline({ values, height = 44, color = '#007aff', fill = true, nowIndex }: Props) {
  const W = 200
  const H = height
  const pad = 3
  if (!values.length) return <svg viewBox={`0 0 ${W} ${H}`} className="w-full" />
  const max = Math.max(...values, 1)
  const x = scaleLinear([0, values.length - 1], [pad, W - pad])
  const y = scaleLinear([0, max], [H - pad, pad])
  const pts = values.map((v, i) => ({ x: x(i), y: y(v) }))

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ display: 'block' }}>
      {fill && <path d={areaPath(pts, H - pad)} fill={color} opacity={0.15} />}
      <path d={linePath(pts)} fill="none" stroke={color} strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round" />
      {nowIndex != null && nowIndex >= 0 && nowIndex < values.length && (
        <circle cx={x(nowIndex)} cy={y(values[nowIndex])} r={2.4} fill={color} />
      )}
    </svg>
  )
}
