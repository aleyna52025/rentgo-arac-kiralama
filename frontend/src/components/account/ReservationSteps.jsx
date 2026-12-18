import { Check, X } from 'lucide-react'
import { cn } from '../../utils/cn'
import { RESERVATION_STATUS } from '../../utils/constants'
import { tx } from '../../i18n'

const STEPS = [
  { status: RESERVATION_STATUS.PENDING, label: tx('Talep alındı'), hint: tx('Şube onayı bekleniyor') },
  { status: RESERVATION_STATUS.APPROVED, label: tx('Onaylandı'), hint: tx('Araç sizin için ayrıldı') },
  { status: RESERVATION_STATUS.DELIVERED, label: tx('Teslim edildi'), hint: tx('Araç sizde') },
  { status: RESERVATION_STATUS.COMPLETED, label: tx('Tamamlandı'), hint: tx('Araç iade alındı') },
]

export default function ReservationSteps({ status, rejectReason }) {
  if (status === RESERVATION_STATUS.CANCELLED) {
    return (
      <div className="flex items-start gap-3 rounded-sm border border-danger/25 bg-danger-soft p-4">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-danger text-white"><X size={16} aria-hidden="true" /></span>
        <div>
          <p className="font-semibold text-text">{tx('Rezervasyon iptal edildi')}</p>
          <p className="mt-0.5 text-sm text-muted">{rejectReason ? tx('Şube açıklaması: {rejectReason}', { rejectReason }) : tx('Bu rezervasyon artık geçerli değil.')}</p>
        </div>
      </div>
    )
  }
  const current = STEPS.findIndex((s) => s.status === status)
  return (
    <ol className="grid gap-4 sm:grid-cols-4" aria-label={tx('Rezervasyon durumu')}>
      {STEPS.map((step, i) => {
        const done = i <= current
        return (
          <li key={step.status} className="relative" aria-current={i === current ? 'step' : undefined}>
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold',
                  done ? 'border-primary bg-primary text-white' : 'border-border bg-white text-muted',
                )}
              >
                {done ? <Check size={15} aria-hidden="true" /> : i + 1}
              </span>
              {i < STEPS.length - 1 && <span className={cn('hidden h-0.5 flex-1 sm:block', i < current ? 'bg-primary' : 'bg-border')} aria-hidden="true" />}
            </div>
            <p className={cn('mt-2 text-sm font-semibold', done ? 'text-text' : 'text-muted')}>{step.label}</p>
            <p className="text-xs text-muted">{step.hint}</p>
          </li>
        )
      })}
    </ol>
  )
}
