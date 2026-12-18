import { Link } from 'react-router-dom'
import { useQueries } from '@tanstack/react-query'
import { ArrowRight } from 'lucide-react'
import { listAllReservations } from '../../api/admin'
import { approveReservation, deliverReservation, rejectReservation, returnReservation } from '../../api/reservations'
import { PanelCard, StatTile } from '../../components/panel/PanelParts'
import ReservationBoard from '../../components/panel/ReservationBoard'
import { EmptyState, PageHeader, ReservationStatusBadge, Seo, Skeleton } from '../../components/ui'
import { useAuth } from '../../hooks/useAuth'
import { RESERVATION_STATUS as S, ROUTES } from '../../utils/constants'
import { formatDate, fullName, toApiDate, today } from '../../utils/format'
import { tx } from '../../i18n'

const ACTIONS = { approve: approveReservation, reject: rejectReservation, deliver: deliverReservation, ret: returnReservation }

const todayParams = () => {
  const t = toApiDate(today())
  return {
    pickups: { status: S.APPROVED, start_from: t, start_to: t },
    returns: { status: S.DELIVERED, end_from: t, end_to: t },
  }
}

function MiniList({ title, query, empty, to }) {
  return (
    <PanelCard title={title} action={<Link to={to} className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">{tx('İşlemler')} <ArrowRight size={14} aria-hidden="true" /></Link>}>
      {query.isLoading ? <div className="p-5"><Skeleton className="h-32" /></div> : query.data?.results.length ? (
        <ul className="divide-y divide-border">
          {query.data.results.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
              <div className="min-w-0">
                <p className="truncate font-medium text-text">#{r.id} · {r.vehicle.brand} {r.vehicle.model} <span className="text-sm font-normal text-muted">{r.vehicle.plate}</span></p>
                <p className="text-sm text-muted">{fullName(r.user)} · {r.pickup_branch.name} → {r.return_branch.name} · {formatDate(r.start_date)} – {formatDate(r.end_date)}</p>
              </div>
              <ReservationStatusBadge status={r.status} />
            </li>
          ))}
        </ul>
      ) : <EmptyState title={empty} className="m-5 border-0" />}
    </PanelCard>
  )
}

export function Dashboard() {
  const { user } = useAuth()
  const p = todayParams()
  const [pending, approved, delivered, pickups, returns] = useQueries({
    queries: [
      { queryKey: ['staff', 'count', 'pending'], queryFn: () => listAllReservations({ status: S.PENDING, page_size: 1 }) },
      { queryKey: ['staff', 'count', 'approved'], queryFn: () => listAllReservations({ status: S.APPROVED, page_size: 1 }) },
      { queryKey: ['staff', 'count', 'delivered'], queryFn: () => listAllReservations({ status: S.DELIVERED, page_size: 1 }) },
      { queryKey: ['staff', 'today', 'pickups'], queryFn: () => listAllReservations({ ...p.pickups, page_size: 10 }) },
      { queryKey: ['staff', 'today', 'returns'], queryFn: () => listAllReservations({ ...p.returns, page_size: 10 }) },
    ],
  })
  const n = (q) => (q.isLoading ? '…' : q.data?.count ?? 0)

  return (
    <>
      <Seo title={tx('Günlük Özet')} noIndex />
      <PageHeader title={tx('Günlük Özet')} description={tx('{v1} · Hoş geldiniz, {user}', { v1: formatDate(today(), 'd MMMM yyyy, EEEE'), user: fullName(user) })} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatTile label={tx('Onay bekleyen')} value={n(pending)} accent hint={tx('Yeni talepler')} to={ROUTES.STAFF_PENDING} />
        <StatTile label={tx('Bugün teslim edilecek')} value={n(pickups)} accent to={`${ROUTES.STAFF_OPERATIONS}?durum=bugun-teslim`} />
        <StatTile label={tx('Bugün iade alınacak')} value={n(returns)} accent to={`${ROUTES.STAFF_OPERATIONS}?durum=bugun-iade`} />
        <StatTile label={tx('Teslim bekleyen')} value={n(approved)} hint={tx('Onaylı rezervasyonlar')} to={`${ROUTES.STAFF_OPERATIONS}?durum=${S.APPROVED}`} />
        <StatTile label={tx('Kirada')} value={n(delivered)} hint={tx('Müşterideki araçlar')} to={`${ROUTES.STAFF_OPERATIONS}?durum=${S.DELIVERED}`} />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <MiniList title={tx('Bugün teslim edilecekler')} query={pickups} empty={tx('Bugün teslim edilecek araç yok')} to={`${ROUTES.STAFF_OPERATIONS}?durum=bugun-teslim`} />
        <MiniList title={tx('Bugün iade alınacaklar')} query={returns} empty={tx('Bugün iade alınacak araç yok')} to={`${ROUTES.STAFF_OPERATIONS}?durum=bugun-iade`} />
      </div>
    </>
  )
}

export function Pending() {
  return (
    <ReservationBoard title={tx('Bekleyen Talepler')} description={tx('Onay bekleyen rezervasyonlar; başlangıç tarihi en yakın olan üstte. Onay anında tarih çakışması yeniden denetlenir.')}
      queryKey={['staff']} fetchList={listAllReservations} actions={ACTIONS}
      tabs={[{ key: S.PENDING, label: tx('Onay bekleyen'), params: { status: S.PENDING } }]} />
  )
}

export function Operations() {
  const p = todayParams()
  return (
    <ReservationBoard title={tx('Teslim ve İade')} description={tx('Onaylı araçları teslim edin, kiradaki araçları kilometre ve hasar notuyla iade alın.')}
      queryKey={['staff']} fetchList={listAllReservations} actions={ACTIONS} defaultTab="bugun-teslim"
      tabs={[
        { key: 'bugun-teslim', label: tx('Bugün teslim'), params: p.pickups },
        { key: 'bugun-iade', label: tx('Bugün iade'), params: p.returns },
        { key: S.APPROVED, label: tx('Tüm teslim bekleyenler'), params: { status: S.APPROVED } },
        { key: S.DELIVERED, label: tx('Kiradakiler'), params: { status: S.DELIVERED } },
      ]} />
  )
}
