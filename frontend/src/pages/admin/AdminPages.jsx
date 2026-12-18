import { useState } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Search, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import {
  deleteContactMessage, deleteReview, getDashboard, listAllReservations, listAllReviews, listContactMessages, listUsers,
  replyContactMessage, updateUser,
} from '../../api/admin'
import { approveReservation, deliverReservation, rejectReservation, returnReservation } from '../../api/reservations'
import MessageInbox from '../../components/panel/MessageInbox'
import { PanelCard, StatTile } from '../../components/panel/PanelParts'
import ReservationBoard from '../../components/panel/ReservationBoard'
import {
  Badge, Button, ConfirmDialog, DataTable, ErrorState, Input, Modal, PageHeader, Pagination, Select, Seo, Skeleton, StarRating,
} from '../../components/ui'
import { useAuth } from '../../hooks/useAuth'
import { useBranches } from '../../hooks/queries'
import { ROLE_LABELS, ROLES, ROUTES, toOptions } from '../../utils/constants'
import { firstErrorMessage, parseApiError } from '../../utils/errors'
import { formatDate, formatDateTime, formatPrice, fullName } from '../../utils/format'
import { pageCountOf } from '../../utils/pagination'
import { tx } from '../../i18n'

const PAGE_SIZE = 15

export function Dashboard() {
  const { data: s, isLoading, isError, error, refetch } = useQuery({ queryKey: ['admin', 'dashboard'], queryFn: getDashboard })
  const chart = (s?.revenue_last_6_months ?? []).map((r) => ({ month: formatDate(`${r.month.slice(0, 7)}-01`, 'LLL'), revenue: Number(r.revenue) }))

  return (
    <>
      <Seo title={tx('Yönetim Paneli')} noIndex />
      <PageHeader title="Dashboard" description={tx('Filo, rezervasyon ve gelir özeti (gelir: başarılı ödemeler).')} />
      {isError ? <ErrorState error={error} onRetry={refetch} title={tx('Özet yüklenemedi')} /> : isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-28" />)}</div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatTile label={tx('Onay bekleyen')} value={s.pending_reservations} accent hint={tx('Yeni talepler')} to={`${ROUTES.ADMIN_RESERVATIONS}?durum=pending`} />
            <StatTile label={tx('Aktif rezervasyon')} value={s.active_reservations} hint={tx('Beklemede, onaylı veya kirada')} to={ROUTES.ADMIN_RESERVATIONS} />
            <StatTile label={tx('Bu ay gelir')} value={formatPrice(s.monthly_revenue, { round: true })} hint={tx('Başarılı ödemeler')} />
            <StatTile label={tx('Müşteri ').trim()} value={s.total_customers} to={ROUTES.ADMIN_USERS} />
          </div>
          <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
            <PanelCard title={tx('Son 6 ay gelir')}>
              <div className="h-72 p-5" role="img" aria-label={tx('Son 6 ay gelir: {v1}', { v1: chart.map((c) => `${c.month} ${formatPrice(c.revenue, { round: true })}`).join(', ') })}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chart} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke="#e1e4e8" />
                    <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: '#667085', fontSize: 12 }} />
                    <YAxis tickLine={false} axisLine={false} width={70} tick={{ fill: '#667085', fontSize: 12 }} tickFormatter={(v) => formatPrice(v, { round: true })} />
                    <Tooltip cursor={{ fill: '#f5f6f8' }} formatter={(v) => [formatPrice(v), tx('Gelir')]} />
                    <Bar dataKey="revenue" fill="#d4002a" radius={[3, 3, 0, 0]} maxBarSize={44} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </PanelCard>
            <div className="space-y-6">
              <PanelCard title={tx('Filo durumu')}>
                <dl className="divide-y divide-border">
                  {[[tx('Toplam araç'), s.total_vehicles], [tx('Müsait'), s.vehicles_by_status.available], [tx('Kirada'), s.vehicles_by_status.rented], [tx('Bakımda'), s.vehicles_by_status.maintenance]].map(([k, v]) => (
                    <div key={k} className="flex justify-between px-5 py-3 text-sm"><dt className="text-muted">{k}</dt><dd className="font-semibold text-text">{v}</dd></div>
                  ))}
                </dl>
              </PanelCard>
              <PanelCard title={tx('En çok kiralanan araçlar')}>
                {s.top_rented_vehicles.length ? (
                  <ol className="divide-y divide-border">
                    {s.top_rented_vehicles.map((v, i) => (
                      <li key={v.id} className="flex justify-between gap-3 px-5 py-3 text-sm">
                        <span className="text-text">{i + 1}. {v.brand} {v.model} <span className="text-muted">{v.plate}</span></span>
                        <span className="font-semibold text-text">{v.rental_count}</span>
                      </li>
                    ))}
                  </ol>
                ) : <p className="px-5 py-4 text-sm text-muted">{tx('Henüz kiralama yok.')}</p>}
              </PanelCard>
            </div>
          </div>
        </>
      )}
    </>
  )
}

const STAFF_ACTIONS = { approve: approveReservation, reject: rejectReservation, deliver: deliverReservation, ret: returnReservation }

export function Reservations() {
  return (
    <ReservationBoard title={tx('Rezervasyonlar')} seoTitle={tx('Tüm Rezervasyonlar')} description={tx('Tüm şubelerin rezervasyonları. Durumu buradan ilerletebilirsiniz.')}
      queryKey={['admin']} fetchList={listAllReservations} actions={STAFF_ACTIONS} />
  )
}

const ROLE_TONES = { customer: 'neutral', staff: 'info', manager: 'accent', admin: 'danger' }

function UserModal({ user, onClose, branches }) {
  const queryClient = useQueryClient()
  const [role, setRole] = useState(user.role)
  const [branch, setBranch] = useState(user.branch ? String(user.branch.id) : '')
  const [active, setActive] = useState(user.is_active)
  const [errors, setErrors] = useState({})
  const save = useMutation({
    mutationFn: () => updateUser(user.id, { role, is_active: active, branch: role === ROLES.MANAGER ? Number(branch) || null : null }),
    onSuccess: () => { toast.success(tx('Kullanıcı güncellendi.')); queryClient.invalidateQueries({ queryKey: ['admin', 'users'] }); onClose() },
    onError: (e) => {
      const p = parseApiError(e)
      setErrors(Object.fromEntries(Object.entries(p.fieldErrors).map(([k, v]) => [k, v[0]])))
      if (!p.fieldErrors.branch && !p.fieldErrors.role) toast.error(p.message)
    },
  })
  return (
    <Modal open onClose={onClose} title={fullName(user)} description={user.email}
      footer={<><Button variant="outline" onClick={onClose} disabled={save.isPending}>{tx('Vazgeç')}</Button><Button loading={save.isPending} onClick={() => save.mutate()}>{tx('Kaydet')}</Button></>}>
      <div className="space-y-4">
        <Select label={tx('Rol')} value={role} onChange={(e) => setRole(e.target.value)} options={toOptions(ROLE_LABELS)} error={errors.role} />
        {role === ROLES.MANAGER && (
          <Select label={tx('Yönettiği şube')} required value={branch} onChange={(e) => setBranch(e.target.value)} placeholder={tx('Şube seçin')}
            options={branches.map((b) => ({ value: String(b.id), label: b.name }))} error={errors.branch} />
        )}
        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-text">
          <input type="checkbox" className="h-4 w-4 accent-primary" checked={active} onChange={(e) => setActive(e.target.checked)} />
          {tx('Hesap aktif (pasife alınırsa oturumları kapanır)')}
        </label>
      </div>
    </Modal>
  )
}

export function Users() {
  const { user: me } = useAuth()
  const { data: branches = [] } = useBranches()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('')
  const [editing, setEditing] = useState(null)
  const params = { page, page_size: PAGE_SIZE, search, role, ordering: '-date_joined' }
  const { data, isLoading, isError, error, refetch } = useQuery({ queryKey: ['admin', 'users', params], queryFn: () => listUsers(params), placeholderData: keepPreviousData })

  const columns = [
    { key: 'name', header: tx('Kullanıcı'), render: (u) => <div><p className="font-medium text-text">{fullName(u)}</p><p className="text-xs text-muted">{u.email}</p></div> },
    { key: 'role', header: tx('Rol'), render: (u) => <div className="flex flex-wrap items-center gap-1.5"><Badge tone={ROLE_TONES[u.role]}>{ROLE_LABELS[u.role]}</Badge>{u.branch && <span className="text-xs text-muted">{u.branch.name}</span>}</div> },
    { key: 'joined', header: tx('Kayıt'), hideOnMobile: true, render: (u) => formatDate(u.date_joined) },
    { key: 'active', header: tx('Durum'), render: (u) => <Badge tone={u.is_active ? 'success' : 'neutral'}>{u.is_active ? tx('Aktif') : tx('Pasif')}</Badge> },
    { key: 'actions', header: '', align: 'right', render: (u) => u.id === me?.id ? <span className="text-xs text-muted">{tx('Siz')}</span> : <Button size="sm" variant="outline" onClick={() => setEditing(u)}>{tx('Düzenle')}</Button> },
  ]

  return (
    <>
      <Seo title={tx('Kullanıcılar')} noIndex />
      <PageHeader title={tx('Kullanıcılar')} description={tx('Rol ve hesap durumu yönetimi. Şube yöneticisi yaparken şube seçilmelidir.')} />
      <form className="mb-4 flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); setPage(1); setSearch(new FormData(e.currentTarget).get('q').trim()) }}>
        <Input name="q" aria-label={tx('Ara')} placeholder={tx('Ad veya e-posta')} icon={Search} className="max-w-xs" />
        <Select aria-label={tx('Rol')} className="max-w-48" value={role} onChange={(e) => { setRole(e.target.value); setPage(1) }} options={[{ value: '', label: tx('Tüm roller') }, ...toOptions(ROLE_LABELS)]} />
        <Button type="submit" variant="outline">{tx('Ara')}</Button>
      </form>
      <PanelCard>
        <DataTable columns={columns} rows={data?.results ?? []} loading={isLoading} error={isError ? error : null} onRetry={refetch} caption={tx('Kullanıcılar')} />
      </PanelCard>
      {data && <Pagination page={page} pageCount={pageCountOf(data.count, PAGE_SIZE)} onChange={setPage} className="mt-6" />}
      {editing && <UserModal user={editing} branches={branches} onClose={() => setEditing(null)} />}
    </>
  )
}

export function Reviews() {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [rating, setRating] = useState('')
  const [deleting, setDeleting] = useState(null)
  const params = { page, page_size: PAGE_SIZE, rating }
  const { data, isLoading, isError, error, refetch } = useQuery({ queryKey: ['admin', 'reviews', params], queryFn: () => listAllReviews(params), placeholderData: keepPreviousData })
  const del = useMutation({
    mutationFn: (r) => deleteReview(r.id),
    onSuccess: () => { toast.success(tx('Yorum silindi.')); setDeleting(null); queryClient.invalidateQueries({ queryKey: ['admin', 'reviews'] }); queryClient.invalidateQueries({ queryKey: ['reviews'] }) },
    onError: (e) => { toast.error(firstErrorMessage(e)); setDeleting(null) },
  })
  const columns = [
    { key: 'vehicle', header: tx('Araç'), render: (r) => <div><p className="font-medium text-text">{r.vehicle.brand} {r.vehicle.model}</p><p className="text-xs text-muted">{r.vehicle.plate}</p></div> },
    { key: 'author', header: tx('Yazan'), render: (r) => <div><p className="text-text">{fullName(r.user)}</p><p className="text-xs text-muted">{r.user.email}</p></div> },
    { key: 'rating', header: tx('Puan'), render: (r) => <StarRating value={r.rating} size={14} showValue={false} /> },
    { key: 'comment', header: tx('Yorum'), render: (r) => <p className="max-w-md text-sm text-text">{r.comment || <span className="text-muted">—</span>}</p> },
    { key: 'date', header: tx('Tarih'), hideOnMobile: true, render: (r) => formatDateTime(r.created_at) },
    { key: 'del', header: '', align: 'right', render: (r) => <Button size="sm" variant="ghost" className="text-danger" aria-label={tx('Yorumu sil')} onClick={() => setDeleting(r)}><Trash2 size={15} /></Button> },
  ]
  return (
    <>
      <Seo title={tx('Yorumlar')} noIndex />
      <PageHeader title={tx('Yorumlar')} description={tx('Müşteri değerlendirmeleri. Uygunsuz yorumları silebilirsiniz.')} />
      <Select aria-label={tx('Puan')} className="mb-4 max-w-48" value={rating} onChange={(e) => { setRating(e.target.value); setPage(1) }}
        options={[{ value: '', label: tx('Tüm puanlar') }, ...[5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: tx('{n} yıldız', { n }) }))]} />
      <PanelCard><DataTable columns={columns} rows={data?.results ?? []} loading={isLoading} error={isError ? error : null} onRetry={refetch} caption={tx('Yorumlar')} /></PanelCard>
      {data && <Pagination page={page} pageCount={pageCountOf(data.count, PAGE_SIZE)} onChange={setPage} className="mt-6" />}
      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={() => del.mutate(deleting)} loading={del.isPending}
        title={tx('Yorum silinsin mi?')} description={tx('Yorum araç sayfasından kaldırılır; bu işlem geri alınamaz.')} confirmLabel={tx('Evet, sil')} />
    </>
  )
}

export function Messages() {
  const { data: branches = [] } = useBranches()
  return (
    <MessageInbox title={tx('Mesajlar')} seoTitle={tx('İletişim Mesajları')} queryKey={['admin']} branches={branches}
      description={tx('Tüm şubelere ve genel iletişim formuna gelen mesajlar.')}
      fetchList={listContactMessages} reply={replyContactMessage} remove={deleteContactMessage} />
  )
}

