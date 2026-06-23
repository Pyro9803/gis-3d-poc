import { arcPath } from './chartUtils'

interface Props {
  value: number // 0..100
  size?: number
  label?: string
  color?: string
}

// 270° arc gauge for SOC / percentage readouts.
export function Gauge({ value, size = 84, label, color = '#34c759' }: Props) {
  const v = Math.min(100, Math.max(0, value))
  const cx = size / 2
  const cy = size / 2
  const r = size / 2 - 8
  const START = -135
  const END = 135
  const sweep = ((END - START) * v) / 100
  return (
    <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size}>
      <path d={arcPath(cx, cy, r, START, END)} fill="none" stroke="rgba(60,60,67,0.1)" strokeWidth={7} strokeLinecap="round" />
      {v > 0 && (
        <path d={arcPath(cx, cy, r, START, START + sweep)} fill="none" stroke={color} strokeWidth={7} strokeLinecap="round" />
      )}
      <text x={cx} y={cy + 1} textAnchor="middle" fontSize={17} fontWeight={700} fill="#1c1c1e" className="tabular-nums">
        {Math.round(v)}
      </text>
      <text x={cx} y={cy + 13} textAnchor="middle" fontSize={7.5} fill="#8e8e93">
        {label ?? '%'}
      </text>
    </svg>
  )
}
