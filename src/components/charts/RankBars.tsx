interface Row {
  id: string
  label: string
  value: number
  sub?: string
  highlight?: boolean
}

interface Props {
  rows: Row[]
  unit?: string
  color?: string
  onSelect?: (id: string) => void
}

// Horizontal ranking bars (top/bottom lists). CSS width-bars matching the panel idiom.
export function RankBars({ rows, unit = '', color = '#007aff', onSelect }: Props) {
  const max = Math.max(...rows.map((r) => r.value), 1)
  return (
    <div className="space-y-1.5">
      {rows.map((r) => (
        <button
          key={r.id}
          onClick={onSelect ? () => onSelect(r.id) : undefined}
          className={`group flex w-full items-center gap-2 rounded-lg px-1.5 py-1 text-left transition-colors ${
            onSelect ? 'hover:bg-black/[0.04]' : 'cursor-default'
          }`}
        >
          <span className="w-24 shrink-0 truncate text-[12px] font-medium text-ink">{r.label}</span>
          <span className="relative h-3 flex-1 overflow-hidden rounded-full bg-black/[0.06]">
            <span
              className="absolute inset-y-0 left-0 rounded-full"
              style={{ width: `${(r.value / max) * 100}%`, background: r.highlight ? '#ff9500' : color }}
            />
          </span>
          <span className="w-16 shrink-0 text-right text-[11px] tabular-nums text-ink-secondary">
            {r.value}
            {unit}
          </span>
        </button>
      ))}
    </div>
  )
}
