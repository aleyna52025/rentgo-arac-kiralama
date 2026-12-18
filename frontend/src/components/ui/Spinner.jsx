import { Loader2 } from 'lucide-react'
import { cn } from '../../utils/cn'
import { tx } from '../../i18n'

export function Spinner({ className, size = 20, label = tx('Yükleniyor') }) {
  return (
    <span role="status" aria-label={label} className="inline-flex">
      <Loader2 size={size} className={cn('animate-spin', className)} aria-hidden="true" />
    </span>
  )
}

export function PageSpinner({ label = tx('Yükleniyor…') }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-muted" role="status">
      <Loader2 size={32} className="animate-spin text-primary" aria-hidden="true" />
      <p className="text-sm">{label}</p>
    </div>
  )
}
