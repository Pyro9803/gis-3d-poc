import type { ReactNode } from 'react'

interface Props {
  title: string
  subtitle?: string
  action?: ReactNode
  className?: string
  children: ReactNode
}

// Titled white card — the unit every analytics widget sits in.
export function Card({ title, subtitle, action, className = '', children }: Props) {
  return (
    <section className={`rounded-card border border-separator bg-white p-3 shadow-sm ${className}`}>
      <header className="mb-2 flex items-start justify-between gap-2">
        <div>
          <h3 className="text-[13px] font-semibold text-ink">{title}</h3>
          {subtitle && <p className="text-[11px] text-ink-tertiary">{subtitle}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  )
}
