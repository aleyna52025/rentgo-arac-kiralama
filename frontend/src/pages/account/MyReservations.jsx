import { Link, useSearchParams } from 'react-router-dom'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ArrowRight, CalendarDays, CalendarX, MapPin, Star } from 'lucide-react'
import { listReservations } from '../../api/reservations'
import { Button, Container, EmptyState, ErrorState, PageBanner, Pagination, ReservationStatusBadge, Seo, Skeleton, VehicleImage } from '../../components/ui'
import { cn } from '../../utils/cn'
import { RESERVATION_STATUS, ROUTES } from '../../utils/constants'
import { formatDate, formatPrice } from '../../utils/format'
import { pageCountOf } from '../../utils/pagination'
import { vehiclePhoto } from '../../utils/vehiclePhotos'

const PAGE_SIZE = 10

const TABS = [
  { key: 'aktif', label: 'Aktif', statuses: 'pending,approved,delivered' },
  { key: 'gecmis', label: 'Geçmiş', statuses: 'completed,cancelled' },
  { key: 'tumu', label: 'Tümü', statuses: '' },
]

function ReservationCard({ r }) {
  const title = `${r.vehicle.brand} ${r.vehicle.model}`
  const canReview = r.status === RESERVATION_STATUS.COMPLETED && !r.has_review
  return (
    <article className="grid overflow-hidden rounded-md border border-border bg-white shadow-card transition-colors hover:border-primary md:grid-cols-[200px_1fr_200px]">
      <Link to={ROUTES.myReservation(r.id)} tabIndex={-1} aria-hidden="true" className="block min-w-0 overflow-hidden border-b border-border md:border-b-0 md:border-r">
        <VehicleImage src={vehiclePhoto(r.vehicle)} alt="" ratio="aspect-[16/10] md:aspect-auto md:h-full md:min-h-[150px]" />
      </Link>
      <div className="flex min-w-0 flex-col justify-center gap-2 p-5">
        <div className="flex flex-wrap items-center gap-2">
          <ReservationStatusBadge status={r.status} />
          <span className="text-xs text-muted">#{r.id} · {formatDate(r.created_at)} tarihinde oluşturuldu</span>
        </div>
        <h2 className="text-lg font-semibold text-text">
          <Link to={ROUTES.myReservation(r.id)} className="hover:text-primary">{title}</Link>
          <span className="ml-2 text-sm font-normal text-muted">{r.vehicle.plate}</span>
        </h2>
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
          <span className="inline-flex items-center gap-1.5"><CalendarDays size={15} aria-hidden="true" />{formatDate(r.start_date)} – {formatDate(r.end_date)} · {r.days} gün</span>
          <span className="inline-flex items-center gap-1.5"><MapPin size={15} aria-hidden="true" />{r.pickup_branch.name}{r.return_branch.id !== r.pickup_branch.id && ` → ${r.return_branch.name}`}</span>
        </p>
        {canReview && <p className="inline-flex items-center gap-1.5 text-sm font-medium text-primary"><Star size={15} aria-hidden="true" /> Bu kiralamayı değerlendirebilirsiniz</p>}
      </div>
      <div className="flex flex-col justify-center gap-3 border-t border-border bg-surface p-5 md:border-l md:border-t-0">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted">Toplam</p>
          <p className="text-2xl font-bold text-primary">{formatPrice(r.total_price)}</p>
          <p className={cn('text-xs font-medium', r.is_paid ? 'text-success' : 'text-muted')}>{r.is_paid ? 'Ödendi' : 'Ödeme bekleniyor'}</p>
        </div>
        <Button as={Link} to={ROUTES.myReservation(r.id)} variant="outline" size="sm" rightIcon={<ArrowRight size={15} />}>Detayı gör</Button>
      </div>
    </article>
  )
}

export default function MyReservations() {
  const [params, setParams] = useSearchParams()
  const tab = TABS.find((t) => t.key === params.get('durum')) ?? TABS[0]
  const page = Number(params.get('sayfa')) || 1

  const { data, isLoading, isError, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ['my-reservations', tab.key, page],
    queryFn: () => listReservations({ statuses: tab.statuses, page, page_size: PAGE_SIZE, ordering: '-created_at' }),
    placeholderData: keepPreviousData,
  })

  const go = (next) => setParams(next, { replace: false })

  return (
    <>
      <Seo title="Rezervasyonlarım" noIndex />
      <PageBanner
        title="Rezervasyonlarım"
        description="Rezervasyonlarınızın durumunu takip edin, şubeyle yazışın ve tamamlanan kiralamalarınızı değerlendirin."
        breadcrumbs={[{ label: 'Ana sayfa', to: ROUTES.HOME }, { label: 'Rezervasyonlarım' }]}
      />
      <Container className="py-10">
        <div role="tablist" aria-label="Rezervasyon durumu" className="mb-6 inline-flex overflow-hidden rounded-sm border border-border bg-white">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={t.key === tab.key}
              onClick={() => go({ durum: t.key })}
              className={cn('border-r border-border px-5 py-2.5 text-sm font-medium last:border-r-0', t.key === tab.key ? 'bg-text text-white' : 'text-text hover:bg-surface')}
            >
              {t.label}
            </button>
          ))}
        </div>

        {isError ? (
          <ErrorState error={error} onRetry={refetch} title="Rezervasyonlar yüklenemedi" />
        ) : isLoading ? (
          <div className="space-y-4">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-40" />)}</div>
        ) : data.results.length === 0 ? (
          <EmptyState
            icon={CalendarX}
            title={tab.key === 'gecmis' ? 'Geçmiş rezervasyonunuz yok' : 'Henüz rezervasyonunuz yok'}
            description="Size uygun aracı bulup birkaç adımda rezervasyon yapabilirsiniz."
            action={<Button as={Link} to={ROUTES.VEHICLES}>Araçlara göz at</Button>}
          />
        ) : (
          <>
            <p className="mb-4 text-sm text-muted" aria-live="polite"><strong className="text-text">{data.count}</strong> rezervasyon</p>
            <div className={cn('space-y-4 transition-opacity', isPlaceholderData && 'opacity-60')}>
              {data.results.map((r) => <ReservationCard key={r.id} r={r} />)}
            </div>
            <Pagination page={page} pageCount={pageCountOf(data.count, PAGE_SIZE)} onChange={(p) => go({ durum: tab.key, sayfa: String(p) })} className="mt-8" />
          </>
        )}
      </Container>
    </>
  )
}
