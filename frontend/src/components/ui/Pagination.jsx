import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '../../utils/cn'
import { pageWindow } from '../../utils/pagination'
import { tx } from '../../i18n'

export default function Pagination({ page, pageCount, onChange, className }) {
  if (!pageCount || pageCount <= 1) return null
  const items = pageWindow(page, pageCount)
  const btn = 'flex h-10 min-w-10 items-center justify-center rounded-sm px-3 text-sm font-semibold transition-colors'

  return (
    <nav aria-label={tx('Sayfalama')} className={cn('flex flex-wrap items-center justify-center gap-1.5', className)}>
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        aria-label={tx('Önceki sayfa')}
        className={cn(btn, 'border border-border bg-white hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40')}
      >
        <ChevronLeft size={18} />
      </button>
      {items.map((item, i) =>
        item === 'gap' ? (
          <span key={`gap-${i}`} className="px-1 text-muted" aria-hidden="true">…</span>
        ) : (
          <button
            key={item}
            type="button"
            onClick={() => onChange(item)}
            aria-label={tx('Sayfa {item}', { item })}
            aria-current={item === page ? 'page' : undefined}
            className={cn(btn, item === page ? 'bg-primary text-white' : 'border border-border bg-white hover:bg-surface')}
          >
            {item}
          </button>
        ),
      )}
      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page >= pageCount}
        aria-label={tx('Sonraki sayfa')}
        className={cn(btn, 'border border-border bg-white hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40')}
      >
        <ChevronRight size={18} />
      </button>
    </nav>
  )
}
