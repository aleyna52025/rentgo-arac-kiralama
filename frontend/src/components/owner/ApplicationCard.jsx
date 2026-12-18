import { Badge, VehicleImage } from '../ui'
import { cn } from '../../utils/cn'
import { APPLICATION_STATUS as A, APPLICATION_STATUS_LABELS, APPLICATION_STATUS_TONES } from '../../utils/constants'
import { formatDate, formatDateTime, formatKm, formatPrice, fullName } from '../../utils/format'

export const ApplicationStatusBadge = ({ status }) => (
  <Badge tone={APPLICATION_STATUS_TONES[status] ?? 'neutral'} dot>{APPLICATION_STATUS_LABELS[status] ?? status}</Badge>
)

function Spec({ label, value }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="truncate text-sm font-medium text-text">{value}</dd>
    </div>
  )
}

export default function ApplicationCard({ app, showOwner = false, actions }) {
  const title = `${app.brand} ${app.model}`
  return (
    <article className="min-w-0 overflow-hidden rounded-md border border-border bg-white shadow-card">
      <div className="grid gap-0 md:grid-cols-[240px_1fr]">
        <a href={app.photo} target="_blank" rel="noreferrer" className="block border-b border-border md:border-b-0 md:border-r" aria-label={`${title} fotoğrafını büyüt`}>
          <VehicleImage src={app.photo} alt={title} ratio="aspect-[16/10] md:aspect-auto md:h-full" />
        </a>
        <div className="min-w-0 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-lg font-semibold text-text">{title} <span className="text-sm font-normal text-muted">{app.year}</span></h3>
              <p className="text-sm text-muted">{app.plate} · Başvuru #{app.id} · {formatDate(app.created_at)}</p>
            </div>
            <ApplicationStatusBadge status={app.status} />
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
            <Spec label="Şube" value={app.branch.name} />
            <Spec label="Kategori" value={app.category} />
            <Spec label="Vites / Yakıt" value={`${app.transmission_display} · ${app.fuel_display}`} />
            <Spec label="Kasa / Koltuk" value={`${app.body_type_display} · ${app.seats}`} />
            <Spec label="Kilometre" value={formatKm(app.mileage)} />
            <Spec label="Günlük bedel" value={formatPrice(app.daily_price)} />
            <Spec label={`Komisyon (%${Number(app.commission_rate)})`} value={formatPrice(app.commission_amount)} />
            <Spec label="Sahibine kalan / gün" value={formatPrice(app.owner_daily_earning)} />
          </dl>

          {app.note && <p className="mt-4 rounded-sm bg-surface px-3 py-2 text-sm text-text"><span className="font-medium">Araç sahibinin notu:</span> {app.note}</p>}

          {showOwner && app.owner && (
            <p className="mt-3 text-sm text-text">
              <span className="font-medium">Araç sahibi:</span> {fullName(app.owner)} ·{' '}
              <a href={`tel:${app.owner.phone}`} className="text-primary hover:underline">{app.owner.phone}</a> ·{' '}
              <a href={`mailto:${app.owner.email}`} className="text-primary hover:underline">{app.owner.email}</a>
            </p>
          )}

          {app.review_note && (
            <p className={cn('mt-3 rounded-sm px-3 py-2 text-sm', app.status === A.REJECTED ? 'bg-danger-soft text-danger' : 'bg-success-soft text-success')}>
              <span className="font-semibold">{app.status === A.REJECTED ? 'Ret gerekçesi' : 'Şube notu'}:</span> {app.review_note}
              {app.reviewed_at && <span className="opacity-80"> · {formatDateTime(app.reviewed_at)}</span>}
            </p>
          )}

          {app.vehicle && (
            <p className="mt-3 text-sm text-text">
              <span className="font-medium">Filoda:</span> {app.vehicle.status_display} · {app.vehicle.branch} · {app.vehicle.completed_rentals} tamamlanan kiralama ·{' '}
              <span className="font-semibold text-success">{formatPrice(app.vehicle.net_earnings)} kazanç</span>
            </p>
          )}

          {actions && <div className="mt-4 flex flex-wrap gap-2">{actions}</div>}
        </div>
      </div>
    </article>
  )
}
