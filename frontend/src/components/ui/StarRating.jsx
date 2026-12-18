import { Star } from 'lucide-react'
import { cn } from '../../utils/cn'
import { tx } from '../../i18n'

export default function StarRating({ value = 0, size = 16, count, showValue = true, className }) {
  const rounded = Math.round((value ?? 0) * 2) / 2
  return (
    <span className={cn('inline-flex items-center gap-1.5', className)} role="img" aria-label={tx('5 üzerinden {v1}', { v1: value ? value.toFixed(1) : tx('puan yok') })}>
      <span className="inline-flex" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            size={size}
            className={i <= rounded ? 'fill-[#f5a300] text-[#f5a300]' : i - 0.5 === rounded ? 'fill-[#f5a300]/50 text-[#f5a300]' : 'text-border'}
          />
        ))}
      </span>
      {showValue && value > 0 && <span className="text-sm font-semibold text-text">{value.toFixed(1)}</span>}
      {count !== undefined && <span className="text-sm text-muted">({count})</span>}
    </span>
  )
}

export function StarInput({ value, onChange, label = tx('Puan'), error }) {
  return (
    <div>
      <div role="radiogroup" aria-label={label} className="inline-flex gap-1">
        {[1, 2, 3, 4, 5].map((i) => (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={value === i}
            aria-label={tx('{i} yıldız', { i })}
            onClick={() => onChange(i)}
            className="rounded-sm p-1 transition-transform hover:scale-110"
          >
            <Star size={28} className={i <= value ? 'fill-[#f5a300] text-[#f5a300]' : 'text-border'} />
          </button>
        ))}
      </div>
      {error && <p role="alert" className="mt-1 text-sm font-medium text-danger">{error}</p>}
    </div>
  )
}
