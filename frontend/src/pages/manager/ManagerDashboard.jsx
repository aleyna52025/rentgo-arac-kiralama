import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, CarTaxiFront } from 'lucide-react'
import { getManagerDashboard, listManagerMessages, listManagerReservations } from '../../api/manager'
import { PanelCard, StatTile } from '../../components/panel/PanelParts'
import { EmptyState, ErrorState, PageHeader, ReservationStatusBadge, Seo, Skeleton } from '../../components/ui'
import { useAuth } from '../../hooks/useAuth'
import { ROUTES } from '../../utils/constants'
import { formatDate, formatDateTime, fullName } from '../../utils/format'
import { tx } from '../../i18n'

export default function ManagerDashboard() {
  const { user } = useAuth()
  const stats = useQuery({ queryKey: ['manager', 'dashboard'], queryFn: getManagerDashboard })
  const recent = useQuery({ queryKey: ['manager', 'reservations', { recent: true }], queryFn: () => listManagerReservations({ page_size: 6, ordering: '-created_at' }) })
  const inbox = useQuery({ queryKey: ['manager', 'messages', { answered: 'false', mini: true }], queryFn: () => listManagerMessages({ answered: 'false', page_size: 4 }) })

  const s = stats.data
  const by = s?.reservations_by_status ?? {}
  const branch = s?.branch ?? user?.branch

  return (
    <>
      <Seo title={tx('Şube Özeti')} noIndex />
      <PageHeader
        title={tx('Şube Özeti')}
        description={branch ? tx('{name}, {city} · Hoş geldiniz, {user}', { name: branch.name, city: branch.city, user: fullName(user) }) : tx('Hoş geldiniz, {user}', { user: fullName(user) })}
      />

      {s?.pending_vehicle_applications > 0 && (
        <Link to={ROUTES.MANAGER_APPLICATIONS} className="mb-4 flex items-center justify-between gap-3 rounded-md border border-primary/30 bg-primary-soft px-5 py-3.5 text-sm text-text transition-colors hover:border-primary">
          <span className="flex items-center gap-3"><CarTaxiFront size={20} className="shrink-0 text-primary" aria-hidden="true" /><span><strong>{s.pending_vehicle_applications} {tx('araç başvurusu')}</strong> {tx('incelemenizi bekliyor.')}</span></span>
          <span className="inline-flex items-center gap-1 font-semibold text-primary">{tx('İncele')} <ArrowRight size={14} aria-hidden="true" /></span>
        </Link>
      )}

      {stats.isError ? (
        <ErrorState error={stats.error} onRetry={stats.refetch} title={tx('Özet yüklenemedi')} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.isLoading ? Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-28" />) : (
            <>
              <StatTile label={tx('Onay bekleyen')} value={by.pending} accent hint={tx('Yeni rezervasyon talepleri')} to={`${ROUTES.MANAGER_RESERVATIONS}?durum=pending`} />
              <StatTile label={tx('Bugün teslim edilecek')} value={s.pickups_today} accent hint={tx('Onaylı, alış günü bugün')} to={`${ROUTES.MANAGER_RESERVATIONS}?durum=approved`} />
              <StatTile label={tx('Bugün iade alınacak')} value={s.returns_today} accent hint={tx('Kirada, iade günü bugün')} to={`${ROUTES.MANAGER_RESERVATIONS}?durum=delivered`} />
              <StatTile label={tx('Yanıt bekleyen mesaj')} value={s.unanswered_messages} accent hint={tx('Toplam {total_messages} mesaj', { total_messages: s.total_messages })} to={ROUTES.MANAGER_MESSAGES} />
              <StatTile label={tx('Onaylandı')} value={by.approved} hint={tx('Teslim bekliyor')} />
              <StatTile label={tx('Kirada')} value={by.delivered} hint={tx('Müşteride olan araçlar')} />
              <StatTile label={tx('Tamamlandı')} value={by.completed} />
              <StatTile label={tx('İptal')} value={by.cancelled} />
            </>
          )}
        </div>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <PanelCard title={tx('Son rezervasyonlar')} action={<Link to={ROUTES.MANAGER_RESERVATIONS} className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">{tx('Tümü')} <ArrowRight size={14} aria-hidden="true" /></Link>}>
          {recent.isLoading ? <div className="p-5"><Skeleton className="h-40" /></div> : recent.data?.results.length ? (
            <ul className="divide-y divide-border">
              {recent.data.results.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-text">#{r.id} · {r.vehicle.brand} {r.vehicle.model} <span className="text-sm font-normal text-muted">{r.vehicle.plate}</span></p>
                    <p className="text-sm text-muted">{fullName(r.user)} · {formatDate(r.start_date)} – {formatDate(r.end_date)}</p>
                  </div>
                  <ReservationStatusBadge status={r.status} />
                </li>
              ))}
            </ul>
          ) : <EmptyState title={tx('Henüz rezervasyon yok')} description={tx('Şubenize ait rezervasyonlar burada listelenir.')} className="m-5 border-0" />}
        </PanelCard>

        <PanelCard title={tx('Yanıt bekleyen mesajlar')} action={<Link to={ROUTES.MANAGER_MESSAGES} className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">{tx('Mesajlar')} <ArrowRight size={14} aria-hidden="true" /></Link>}>
          {inbox.isLoading ? <div className="p-5"><Skeleton className="h-40" /></div> : inbox.data?.results.length ? (
            <ul className="divide-y divide-border">
              {inbox.data.results.map((m) => (
                <li key={m.id} className="px-5 py-3.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate font-medium text-text">{m.subject}</p>
                    <time className="shrink-0 text-xs text-muted" dateTime={m.created_at}>{formatDateTime(m.created_at)}</time>
                  </div>
                  <p className="truncate text-sm text-muted">{m.name} · {m.message}</p>
                </li>
              ))}
            </ul>
          ) : <EmptyState title={tx('Bekleyen mesaj yok')} description={tx('Tüm mesajlar yanıtlandı.')} className="m-5 border-0" />}
        </PanelCard>
      </div>
    </>
  )
}
