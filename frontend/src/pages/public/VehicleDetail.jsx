import { Link, useParams, useSearchParams } from 'react-router-dom'
import { CalendarDays, Car, Fuel, Gauge, MapPin, Settings2, ShieldCheck, Users } from 'lucide-react'
import BookingCard from '../../components/vehicle/BookingCard'
import ReviewList from '../../components/vehicle/ReviewList'
import { Badge, Button, Container, EmptyState, ErrorState, Skeleton, StarRating, VehicleImage, VehicleStatusBadge, Seo } from '../../components/ui'
import { useVehicle } from '../../hooks/queries'
import { BODY_TYPE_LABELS, FUEL_LABELS, ROUTES, TRANSMISSION_LABELS } from '../../utils/constants'
import { formatKm, formatPrice } from '../../utils/format'
import { vehiclePhoto } from '../../utils/vehiclePhotos'
import { tx } from '../../i18n'

function Highlight({ icon: Icon, label, value }) {
  return (
    <li className="flex items-center gap-3 rounded-sm border border-border bg-white px-4 py-3">
      <Icon size={20} className="shrink-0 text-primary" aria-hidden="true" />
      <div>
        <p className="text-xs text-muted">{label}</p>
        <p className="font-semibold text-text">{value}</p>
      </div>
    </li>
  )
}

function DetailSkeleton() {
  return (
    <Container className="py-10" aria-busy="true">
      <Skeleton className="mb-6 h-5 w-64" />
      <div className="grid gap-8 lg:grid-cols-[1fr_24rem]">
        <div className="space-y-6">
          <Skeleton className="aspect-[16/9] w-full rounded-md" />
          <Skeleton className="h-8 w-1/2" />
          <Skeleton className="h-40 w-full" />
        </div>
        <Skeleton className="h-[34rem] w-full rounded-md" />
      </div>
    </Container>
  )
}

export default function VehicleDetail() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const { data: v, isLoading, isError, error, refetch } = useVehicle(id)
  const initial = {
    start: searchParams.get('start') ?? undefined,
    end: searchParams.get('end') ?? undefined,
    return_branch: searchParams.get('return_branch') ?? undefined,
  }

  if (isLoading) return <DetailSkeleton />
  if (isError) {
    return (
      <Container className="py-16">
        {error?.response?.status === 404 ? (
          <EmptyState icon={Car} title={tx('Araç bulunamadı')} description={tx('Bu araç kaldırılmış ya da adres hatalı olabilir.')}
            action={<Button as={Link} to={ROUTES.VEHICLES}>{tx('Tüm araçlara dön')}</Button>} />
        ) : (
          <ErrorState error={error} onRetry={refetch} title={tx('Araç yüklenemedi')} />
        )}
        <Seo title={tx('Araç bulunamadı')} noIndex />
      </Container>
    )
  }

  const title = `${v.brand} ${v.model}`
  const specs = [
    [tx('Marka'), v.brand], ['Model', v.model], [tx('Model yılı'), v.year],
    [tx('Vites'), TRANSMISSION_LABELS[v.transmission]], [tx('Yakıt'), FUEL_LABELS[v.fuel]],
    [tx('Koltuk sayısı'), v.seats], [tx('Kilometre'), formatKm(v.mileage)], [tx('Gövde tipi'), BODY_TYPE_LABELS[v.body_type]], [tx('Kategori'), tx(v.category.name)],
    [tx('Bulunduğu şube'), `${v.branch.name} (${v.branch.city})`],
    [tx('Asgari sürücü yaşı'), `${v.category.min_age}`],
    [tx('Asgari ehliyet süresi'), v.category.min_license_years > 0 ? tx('{min_license_years} yıl', { min_license_years: v.category.min_license_years }) : tx('Şart yok')],
  ]
  const tiers = [
    { label: tx('Günlük'), value: v.daily_price, note: tx('1-6 gün') },
    { label: tx('Haftalık'), value: v.weekly_price, note: tx('7 gün için paket') },
    { label: tx('Aylık'), value: v.monthly_price, note: tx('30 gün için paket') },
  ]

  return (
    <Container className="py-10 pb-28 lg:pb-10">
      <Seo title={tx('{title} Kirala', { title })} description={tx('{year} {title}, {v3} vites, {v4}, {seats} koltuk. Günlük {daily_price}\'den başlayan fiyatlarla.', { year: v.year, title, v3: TRANSMISSION_LABELS[v.transmission], v4: FUEL_LABELS[v.fuel], seats: v.seats, daily_price: formatPrice(v.daily_price, { round: true }) })} />

      <nav aria-label={tx('Sayfa yolu')} className="mb-6 text-sm text-muted">
        <Link to={ROUTES.HOME} className="hover:text-text hover:underline">{tx('Ana sayfa')}</Link> /{' '}
        <Link to={ROUTES.VEHICLES} className="hover:text-text hover:underline">{tx('Araçlarımız')}</Link> /{' '}
        <span aria-current="page" className="font-medium text-text">{title}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[1fr_24rem] xl:grid-cols-[1fr_26rem]">
        <div className="min-w-0 space-y-10">
          <div className="overflow-hidden rounded-md border border-border shadow-card">
            <VehicleImage src={vehiclePhoto(v)} alt={`${title} ${v.year}`} ratio="aspect-[16/9]" eager />
          </div>

          <header>
            <div className="flex flex-wrap items-center gap-3">
              <Badge tone="neutral">{tx(v.category.name)}</Badge>
              <VehicleStatusBadge status={v.status} />
            </div>
            <h1 className="mt-3 text-[28px] font-bold text-text sm:text-[34px]">{title}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-muted">
              <span className="inline-flex items-center gap-1.5"><MapPin size={16} aria-hidden="true" /> {v.branch.name}, {v.branch.city}</span>
              {v.review_count > 0 ? <StarRating value={v.avg_rating ?? 0} count={v.review_count} /> : <span>{tx('Henüz değerlendirme yok')}</span>}
            </p>
          </header>

          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label={tx('Öne çıkan özellikler')}>
            <Highlight icon={Settings2} label={tx('Vites')} value={TRANSMISSION_LABELS[v.transmission]} />
            <Highlight icon={Fuel} label={tx('Yakıt')} value={FUEL_LABELS[v.fuel]} />
            <Highlight icon={Users} label={tx('Koltuk')} value={tx('{seats} kişilik', { seats: v.seats })} />
            <Highlight icon={CalendarDays} label={tx('Model yılı')} value={v.year} />
          </ul>

          <section aria-labelledby="specs-title">
            <h2 id="specs-title" className="mb-4 text-xl font-bold text-text">{tx('Teknik özellikler')}</h2>
            <div className="overflow-hidden rounded-md border border-border bg-white">
              <table className="w-full text-sm">
                <caption className="sr-only">{title} {tx('teknik özellikleri')}</caption>
                <tbody className="divide-y divide-border">
                  {specs.map(([k, val]) => (
                    <tr key={k} className="even:bg-surface">
                      <th scope="row" className="w-2/5 px-5 py-3 text-left font-medium text-muted">{k}</th>
                      <td className="px-5 py-3 font-semibold text-text">{val}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section aria-labelledby="tiers-title">
            <h2 id="tiers-title" className="mb-4 text-xl font-bold text-text">{tx('Fiyat kademeleri')}</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              {tiers.map((t) => (
                <div key={t.label} className="rounded-md border border-border bg-white p-5">
                  <p className="text-sm font-semibold text-muted">{t.label}</p>
                  <p className="mt-1 text-2xl font-bold text-primary">{formatPrice(t.value, { round: true })}</p>
                  <p className="mt-1 text-xs text-muted">{t.note}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 flex items-start gap-2 text-sm text-muted">
              <ShieldCheck size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              {tx('Süreniz en ucuz paket kombinasyonuyla hesaplanır (örn. 9 gün = 1 hafta + 2 gün).')}
            </p>
          </section>

          <section aria-labelledby="reviews-title">
            <h2 id="reviews-title" className="mb-2 flex items-center gap-3 text-xl font-bold text-text">
              <Gauge size={22} className="text-primary" aria-hidden="true" /> {tx('Müşteri yorumları')}
            </h2>
            <ReviewList vehicleId={v.id} />
          </section>
        </div>

        <div>
          <BookingCard key={v.id} vehicle={v} initial={initial} />
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-4 border-t border-border bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-pop lg:hidden">
        <p>
          <span className="text-xl font-bold text-primary">{formatPrice(v.daily_price, { round: true })}</span>
          <span className="text-sm text-muted"> {tx('/ gün')}</span>
        </p>
        <Button as="a" href="#rezervasyon-karti" size="md">{tx('Tarih seç ve rezerve et')}</Button>
      </div>
    </Container>
  )
}
