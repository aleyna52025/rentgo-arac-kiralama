import { Check } from 'lucide-react'
import { cn } from '../../utils/cn'
import { tx } from '../../i18n'

export default function StepIndicator({ steps, current }) {
  return (
    <ol className="flex flex-wrap items-center gap-x-2 gap-y-3" aria-label={tx('Rezervasyon adımları')}>
      {steps.map((label, i) => {
        const done = i < current
        const active = i === current
        return (
          <li key={label} className="flex items-center gap-2" aria-current={active ? 'step' : undefined}>
            <span className={cn(
              'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold',
              done && 'border-primary bg-primary text-white',
              active && 'border-primary bg-white text-primary',
              !done && !active && 'border-border bg-white text-muted',
            )}>
              {done ? <Check size={14} aria-hidden="true" /> : i + 1}
            </span>
            <span className={cn('text-sm font-medium', active ? 'text-text' : 'text-muted')}>{label}</span>
            {i < steps.length - 1 && <span className="mx-1 hidden h-px w-8 bg-border sm:block" aria-hidden="true" />}
          </li>
        )
      })}
    </ol>
  )
}
