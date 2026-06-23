import { areaPath, linePath, niceMax, scaleLinear } from './chartUtils'

interface Props {
  points: { x: number; y: number }[]
  height?: number
  color?: string
  xLabel?: string
  yUnit?: string
  fill?: boolean
}

// Generic time-series line (used for live sensor trends).
export function LineChart({ points, height = 120, color = '#007aff', xLabel, yUnit, fill = true }: Props) {
  const W = 340
  const H = height
  const PAD = { top: 10, right: 8, bottom: 16, left: 28 }
  const innerW = W - PAD.left - PAD.right
  const innerH = H - PAD.top - PAD.bottom

  if (points.length < 2) {
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
        <text x={W / 2} y={H / 2} textAnchor="middle" fontSize={10} fill="#8e8e93">
          No live session
        </text>
      </svg>
    )
  }

  const xMax = Math.max(...points.map((p) => p.x))
  const yMax = niceMax(Math.max(...points.map((p) => p.y)) * 1.1)
  const x = scaleLinear([0, xMax], [PAD.left, PAD.left + innerW])
  const y = scaleLinear([0, yMax], [PAD.top + innerH, PAD.top])
  const pts = points.map((p) => ({ x: x(p.x), y: y(p.y) }))
  const baselineY = PAD.top + innerH

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ display: 'block' }}>
      {[0, yMax / 2, yMax].map((t, i) => (
        <g key={i}>
          <line x1={PAD.left} x2={PAD.left + innerW} y1={y(t)} y2={y(t)} stroke="rgba(60,60,67,0.12)" strokeWidth={1} />
          <text x={PAD.left - 4} y={y(t) + 3} textAnchor="end" fontSize={8} fill="#8e8e93">
            {Math.round(t)}
          </text>
        </g>
      ))}
      {fill && <path d={areaPath(pts, baselineY)} fill={color} opacity={0.16} />}
      <path d={linePath(pts)} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={pts[pts.length - 1].x} cy={pts[pts.length - 1].y} r={2.6} fill={color} />
      {yUnit && (
        <text x={PAD.left} y={9} fontSize={8} fill="#8e8e93">
          {yUnit}
        </text>
      )}
      {xLabel && (
        <text x={PAD.left + innerW} y={H - 4} textAnchor="end" fontSize={8} fill="#8e8e93">
          {xLabel}
        </text>
      )}
    </svg>
  )
}
