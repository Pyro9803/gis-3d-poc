interface Props {
  label: string
  value: string
  unit: string
  tone: string
  hint?: string
}

// Compact KPI tile (analytics dashboard).
export function StatTile({ label, value, unit, tone, hint }: Props) {
  return (
    <div className="rounded-card bg-surface-grouped px-3 py-2.5">
      <div className="text-[11px] font-medium text-ink-tertiary">{label}</div>
      <div className="mt-0.5 flex items-baseline gap-1">
        <span className="text-[22px] font-bold tabular-nums" style={{ color: tone }}>
          {value}
        </span>
        {unit && <span className="text-[12px] text-ink-tertiary">{unit}</span>}
      </div>
      {hint && <div className="text-[10px] text-ink-tertiary">{hint}</div>}
    </div>
  )
}
