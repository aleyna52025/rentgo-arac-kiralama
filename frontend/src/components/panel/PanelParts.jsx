import { Link } from 'react-router-dom'
import { cn } from '../../utils/cn'

export function SegmentTabs({ tabs, value, onChange, label }) {
  return (
    <div role="tablist" aria-label={label} className="inline-flex flex-wrap overflow-hidden rounded-sm border border-border bg-white">
      {tabs.map((t) => (
        <button
          key={t.key}
          type="button"
          role="tab"
          aria-selected={t.key === value}
          onClick={() => onChange(t.key)}
          className={cn('border-r border-border px-4 py-2 text-sm font-medium last:border-r-0', t.key === value ? 'bg-text text-white' : 'text-text hover:bg-surface')}
        >
          {t.label}
          {t.count != null && <span className={cn('ml-1.5 text-xs', t.key === value ? 'text-white/80' : 'text-muted')}>{t.count}</span>}
        </button>
      ))}
    </div>
  )
}

export function StatTile({ label, value, hint, to, accent = false }) {
  const body = (
    <>
      <p className="text-sm font-medium text-muted">{label}</p>
      <p className={cn('mt-1 text-[32px] font-bold leading-none', accent && value > 0 ? 'text-primary' : 'text-text')}>{value}</p>
      {hint && <p className="mt-2 text-xs text-muted">{hint}</p>}
    </>
  )
  const cls = 'block rounded-md border border-border bg-white p-5 shadow-card'
  return to ? <Link to={to} className={cn(cls, 'transition-colors hover:border-primary')}>{body}</Link> : <div className={cls}>{body}</div>
}

export function PanelCard({ title, action, children, className }) {
  return (
    <section className={cn('min-w-0 rounded-md border border-border bg-white shadow-card', className)}>
      {(title || action) && (
        <header className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
          <h2 className="font-semibold text-text">{title}</h2>
          {action}
        </header>
      )}
      {children}
    </section>
  )
}
