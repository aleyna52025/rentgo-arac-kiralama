import { cn } from '../../utils/cn'
import {
  RESERVATION_STATUS_LABELS,
  RESERVATION_STATUS_TONES,
  VEHICLE_STATUS_LABELS,
  VEHICLE_STATUS_TONES,
} from '../../utils/constants'

const TONES = {
  neutral: 'bg-surface-alt text-text ring-border',
  info: 'bg-[#e8f0f9] text-[#1b4f86] ring-[#c5d9ee]',
  success: 'bg-success-soft text-success ring-success/20',
  warning: 'bg-warning-soft text-[#8a5200] ring-warning/25',
  danger: 'bg-danger-soft text-danger ring-danger/20',
  accent: 'bg-primary-soft text-primary ring-primary/20',
}

export function Badge({ tone = 'neutral', className, children, dot = false }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm px-2 py-0.5 text-xs font-semibold ring-1 ring-inset', TONES[tone], className)}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />}
      {children}
    </span>
  )
}

export const ReservationStatusBadge = ({ status }) => (
  <Badge tone={RESERVATION_STATUS_TONES[status] ?? 'neutral'} dot>
    {RESERVATION_STATUS_LABELS[status] ?? status}
  </Badge>
)

export const VehicleStatusBadge = ({ status }) => (
  <Badge tone={VEHICLE_STATUS_TONES[status] ?? 'neutral'} dot>
    {VEHICLE_STATUS_LABELS[status] ?? status}
  </Badge>
)
