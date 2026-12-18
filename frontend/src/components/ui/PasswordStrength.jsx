import { Check, Circle } from 'lucide-react'
import { cn } from '../../utils/cn'
import { passwordChecks, passwordScore } from '../../schemas/auth'
import { tx } from '../../i18n'

const LEVELS = [
  { label: tx('Çok zayıf'), bar: 'bg-danger', text: 'text-danger' },
  { label: tx('Zayıf'), bar: 'bg-warning', text: 'text-warning' },
  { label: tx('Orta'), bar: 'bg-warning', text: 'text-warning' },
  { label: tx('İyi'), bar: 'bg-success', text: 'text-success' },
  { label: tx('Güçlü'), bar: 'bg-success', text: 'text-success' },
]

export default function PasswordStrength({ password }) {
  if (!password) return null
  const score = passwordScore(password)
  const level = LEVELS[score]
  return (
    <div className="mt-3" aria-live="polite">
      <div className="flex gap-1.5" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={cn('h-1.5 flex-1 rounded-full transition-colors', i < score ? level.bar : 'bg-surface-alt')} />
        ))}
      </div>
      <p className={cn('mt-1.5 text-sm font-semibold', level.text)}>{tx('Parola gücü:')} {level.label}</p>
      <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-muted">
        {passwordChecks(password).map((c) => (
          <li key={c.id} className={cn('flex items-center gap-1.5', c.ok && 'text-success')}>
            {c.ok ? <Check size={13} aria-hidden="true" /> : <Circle size={13} aria-hidden="true" />}
            {c.label}
            <span className="sr-only">{c.ok ? tx('(sağlandı)') : tx('(sağlanmadı)')}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
