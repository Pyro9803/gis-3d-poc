interface Segment {
  label: string
  value: number
  color: string
}

interface Props {
  segments: Segment[]
  size?: number
  thickness?: number
  centerLabel?: string
  centerSub?: string
}

// Donut for categorical distribution (e.g. port status). Uses stroke-dasharray on
// circles — crisp and cheap, no arc math needed.
export function Donut({ segments, size = 120, thickness = 14, centerLabel, centerSub }: Props) {
  const total = segments.reduce((a, s) => a + s.value, 0) || 1
  const r = (size - thickness) / 2
  const c = 2 * Math.PI * r

  // Precompute each segment's arc length + cumulative start offset (no render mutation).
  const lens = segments.map((s) => (s.value / total) * c)
  const arcs = segments.map((s, i) => ({
    color: s.color,
    len: lens[i],
    start: lens.slice(0, i).reduce((a, b) => a + b, 0),
  }))

  return (
    <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size}>
      <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(60,60,67,0.08)" strokeWidth={thickness} />
        {arcs.map((a, i) => (
          <circle
            key={i}
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={a.color}
            strokeWidth={thickness}
            strokeDasharray={`${a.len} ${c - a.len}`}
            strokeDashoffset={-a.start}
            strokeLinecap="butt"
          />
        ))}
      </g>
      {centerLabel && (
        <text x={size / 2} y={size / 2 - 1} textAnchor="middle" fontSize={20} fontWeight={700} fill="#1c1c1e" className="tabular-nums">
          {centerLabel}
        </text>
      )}
      {centerSub && (
        <text x={size / 2} y={size / 2 + 14} textAnchor="middle" fontSize={9} fill="#8e8e93">
          {centerSub}
        </text>
      )}
    </svg>
  )
}
