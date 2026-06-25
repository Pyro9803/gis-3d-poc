import { heatColor } from './chartUtils'

interface Props {
  rows: number[][] // values 0..1
  rowLabels?: string[]
  colLabels?: string[]
  cell?: number
  gap?: number
  labelW?: number
  cellColor?: (r: number, c: number, v: number) => string // overrides the default heat ramp
  onCellTitle?: (r: number, c: number, v: number) => string
}

// Generic colored grid for sensor×period / hour×day heatmaps.
export function HeatGrid({ rows, rowLabels, colLabels, cell = 12, gap = 2, labelW, cellColor, onCellTitle }: Props) {
  const cols = rows[0]?.length ?? 0
  const lw = labelW ?? (rowLabels ? 34 : 0)
  const labelH = colLabels ? 12 : 0
  const w = lw + cols * (cell + gap)
  const h = labelH + rows.length * (cell + gap)
  const stride = cols <= 6 ? 1 : 3 // show every label when columns are few (quarters)

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full" style={{ display: 'block' }}>
      {colLabels?.map((c, ci) =>
        ci % stride === 0 ? (
          <text key={ci} x={lw + ci * (cell + gap) + cell / 2} y={labelH - 3} textAnchor="middle" fontSize={7} fill="#8e8e93">
            {c}
          </text>
        ) : null,
      )}
      {rows.map((row, ri) => (
        <g key={ri}>
          {rowLabels && (
            <text x={lw - 4} y={labelH + ri * (cell + gap) + cell / 2 + 3} textAnchor="end" fontSize={8} fill="#8e8e93">
              {rowLabels[ri]}
            </text>
          )}
          {row.map((v, ci) => (
            <rect
              key={ci}
              x={lw + ci * (cell + gap)}
              y={labelH + ri * (cell + gap)}
              width={cell}
              height={cell}
              rx={2}
              fill={cellColor ? cellColor(ri, ci, v) : heatColor(v)}
              opacity={0.25 + v * 0.75}
            >
              {onCellTitle && <title>{onCellTitle(ri, ci, v)}</title>}
            </rect>
          ))}
        </g>
      ))}
    </svg>
  )
}
