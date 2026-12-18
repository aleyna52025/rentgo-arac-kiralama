import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { PanelCard, SegmentTabs } from './PanelParts'
import { Camera } from 'lucide-react'
import {
  Button, DataTable, Input, Modal, PageHeader, Pagination, PhotoGallery, PhotoPicker, ReservationStatusBadge, Seo, Textarea,
} from '../ui'
import { MAX_PHOTOS, RESERVATION_STATUS as S } from '../../utils/constants'
import { firstErrorMessage } from '../../utils/errors'
import { formatDate, formatKm, formatPrice, fullName, toApiDate, today } from '../../utils/format'
import { pageCountOf } from '../../utils/pagination'
import { tx, txCount } from '../../i18n'

const PAGE_SIZE = 15

const STATUS_TABS = [
  { key: '', label: tx('Tümü'), params: {} },
  { key: S.PENDING, label: tx('Onay bekleyen'), params: { status: S.PENDING } },
  { key: S.APPROVED, label: tx('Onaylandı'), params: { status: S.APPROVED } },
  { key: S.DELIVERED, label: tx('Kirada'), params: { status: S.DELIVERED } },
  { key: S.COMPLETED, label: tx('Tamamlandı'), params: { status: S.COMPLETED } },
  { key: S.CANCELLED, label: tx('İptal'), params: { status: S.CANCELLED } },
]

function RejectModal({ reservation, onClose, onSubmit, loading }) {
  const [reason, setReason] = useState('')
  return (
    <Modal open={Boolean(reservation)} onClose={onClose} title={tx('#{v1} talebini reddet', { v1: reservation?.id })} description={tx('Gerekçe, müşterinin Rezervasyonlarım sayfasında görünür.')}
      footer={<><Button variant="outline" onClick={onClose} disabled={loading}>{tx('Vazgeç')}</Button><Button variant="danger" loading={loading} onClick={() => onSubmit(reason.trim())}>{tx('Reddet')}</Button></>}>
      <Textarea label={tx('Gerekçe')} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={tx('Örn. Seçilen tarihlerde araç bakımda.')} />
    </Modal>
  )
}

const vehicleLine = (r) => (r ? `${r.vehicle.brand} ${r.vehicle.model} · ${r.vehicle.plate}` : '')
const PHOTO_HINT = tx('Aracın önü, arkası, iki yanı ve göstergesi · en fazla {MAX_PHOTOS} fotoğraf', { MAX_PHOTOS })

function DeliverModal({ reservation, onClose, onSubmit, loading }) {
  const [photos, setPhotos] = useState([])
  return (
    <Modal open={Boolean(reservation)} onClose={onClose} title={tx('#{v1} aracını teslim et', { v1: reservation?.id })} description={vehicleLine(reservation)}
      footer={<><Button variant="outline" onClick={onClose} disabled={loading}>{tx('Vazgeç')}</Button><Button loading={loading} disabled={!photos.length} onClick={() => onSubmit(photos)}>{tx('Teslimi tamamla')}</Button></>}>
      <PhotoPicker label={tx('Teslim fotoğrafları')} required value={photos} onChange={setPhotos} max={MAX_PHOTOS} hint={PHOTO_HINT} />
    </Modal>
  )
}

function ReturnModal({ reservation, onClose, onSubmit, loading }) {
  const [km, setKm] = useState('')
  const [note, setNote] = useState('')
  const [photos, setPhotos] = useState([])
  return (
    <Modal open={Boolean(reservation)} onClose={onClose} title={tx('#{v1} iadesini al', { v1: reservation?.id })} size="lg"
      description={vehicleLine(reservation)}
      footer={<><Button variant="outline" onClick={onClose} disabled={loading}>{tx('Vazgeç')}</Button><Button loading={loading} disabled={!km || !photos.length} onClick={() => onSubmit({ return_km: Number(km), damage_note: note.trim(), photos })}>{tx('İadeyi tamamla')}</Button></>}>
      <div className="space-y-4">
        <Input label={tx('İade kilometresi')} type="number" inputMode="numeric" min="0" required value={km} onChange={(e) => setKm(e.target.value)} hint={tx('Aracın göstergesindeki güncel kilometre')} />
        <Textarea label={tx('Hasar notu')} rows={3} value={note} onChange={(e) => setNote(e.target.value)} hint={tx('İsteğe bağlı')} />
        <PhotoPicker label={tx('İade fotoğrafları')} required value={photos} onChange={setPhotos} max={MAX_PHOTOS} hint={PHOTO_HINT} />
        {reservation?.photos?.length > 0 && (
          <div className="rounded-sm bg-surface p-3">
            <p className="mb-2 text-[13px] text-muted">{tx('Karşılaştırma için teslim fotoğrafları:')}</p>
            <PhotoGallery photos={reservation.photos} />
          </div>
        )}
      </div>
    </Modal>
  )
}

function PhotosModal({ reservation, onClose }) {
  return (
    <Modal open={Boolean(reservation)} onClose={onClose} size="lg" title={tx('#{v1} teslim ve iade fotoğrafları', { v1: reservation?.id })} description={vehicleLine(reservation)}>
      {reservation && <PhotoGallery photos={reservation.photos} />}
    </Modal>
  )
}

export default function ReservationBoard({
  title, description, seoTitle, queryKey, fetchList, actions, tabs = STATUS_TABS, defaultTab = '', highlightBranchId,
  extraParams = {}, showBranch = true,
}) {
  const queryClient = useQueryClient()
  const [params, setParams] = useSearchParams()
  const tab = tabs.find((t) => t.key === params.get('durum')) ?? tabs.find((t) => t.key === defaultTab) ?? tabs[0]
  const page = Number(params.get('sayfa')) || 1
  const [rejecting, setRejecting] = useState(null)
  const [returning, setReturning] = useState(null)
  const [delivering, setDelivering] = useState(null)
  const [viewing, setViewing] = useState(null)

  const { data, isLoading, isError, error, refetch, isPlaceholderData } = useQuery({
    queryKey: [...queryKey, 'reservations', { tab: tab.key, page, extraParams }],
    queryFn: () => fetchList({ ...extraParams, ...tab.params, page, page_size: PAGE_SIZE, ordering: tab.params.status === S.PENDING ? 'start_date' : '-created_at' }),
    placeholderData: keepPreviousData,
  })

  const act = useMutation({
    mutationFn: ({ fn }) => fn(),
    onSuccess: (updated, { message }) => {
      toast.success(message(updated))
      setRejecting(null)
      setReturning(null)
      setDelivering(null)
      queryClient.invalidateQueries({ queryKey })
    },
    onError: (e) => toast.error(firstErrorMessage(e)),
  })
  const run = (fn, message) => act.mutate({ fn, message })
  const todayStr = toApiDate(today())

  const renderActions = (r) => {
    const busy = act.isPending
    if (r.status === S.PENDING) {
      return (
        <div className="flex justify-end gap-2">
          <Button size="sm" disabled={busy} onClick={() => run(() => actions.approve(r.id), () => tx('#{id} onaylandı.', { id: r.id }))}>{tx('Onayla')}</Button>
          <Button size="sm" variant="outline" disabled={busy} onClick={() => setRejecting(r)}>{tx('Reddet')}</Button>
        </div>
      )
    }
    if (r.status === S.APPROVED) {
      const early = r.start_date > todayStr
      return (
        <div className="flex justify-end">
          <Button size="sm" disabled={busy || early} title={early ? tx('Teslim tarihi: {start_date}', { start_date: formatDate(r.start_date) }) : undefined}
            onClick={() => setDelivering(r)}>{tx('Teslim et')}</Button>
        </div>
      )
    }
    if (r.status === S.DELIVERED) {
      return <div className="flex justify-end"><Button size="sm" disabled={busy} onClick={() => setReturning(r)}>{tx('İade al')}</Button></div>
    }
    return <span className="block text-right text-xs text-muted">{r.status === S.COMPLETED && r.return_km != null ? formatKm(r.return_km) : '—'}</span>
  }

  const columns = [
    { key: 'id', header: 'No', render: (r) => <span className="font-semibold text-text">#{r.id}</span> },
    { key: 'user', header: tx('Müşteri'), render: (r) => <div><p className="font-medium text-text">{fullName(r.user)}</p><p className="text-xs text-muted">{r.user.email}</p></div> },
    { key: 'vehicle', header: tx('Araç'), render: (r) => <div><p className="font-medium text-text">{r.vehicle.brand} {r.vehicle.model}</p><p className="text-xs text-muted">{r.vehicle.plate}</p></div> },
    { key: 'dates', header: tx('Tarih'), render: (r) => <div><p className="text-text">{formatDate(r.start_date)} – {formatDate(r.end_date)}</p><p className="text-xs text-muted">{r.days} {txCount(r.days, 'gün')}</p></div> },
    ...(showBranch ? [{
      key: 'branch', header: tx('Alış → İade'), hideOnMobile: true,
      render: (r) => (
        <p className="text-sm text-text">
          <span className={r.pickup_branch.id === highlightBranchId ? 'font-semibold' : ''}>{r.pickup_branch.name}</span>
          {' → '}
          <span className={r.return_branch.id === highlightBranchId ? 'font-semibold' : ''}>{r.return_branch.name}</span>
        </p>
      ),
    }] : []),
    {
      key: 'status', header: tx('Durum'), render: (r) => (
        <div className="flex flex-col items-start gap-1">
          <ReservationStatusBadge status={r.status} />
          {r.photos?.length > 0 && (
            <button type="button" onClick={() => setViewing(r)} className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
              <Camera size={13} aria-hidden="true" /> {r.photos.length} {tx('fotoğraf')}
            </button>
          )}
        </div>
      ),
    },
    { key: 'total', header: tx('Tutar'), align: 'right', render: (r) => <div><p className="font-semibold text-text">{formatPrice(r.total_price)}</p><p className={`text-xs ${r.is_paid ? 'text-success' : 'text-muted'}`}>{r.is_paid ? tx('Ödendi') : tx('Ödenmedi')}</p></div> },
    { key: 'actions', header: tx('İşlem'), align: 'right', render: renderActions },
  ]

  const setTab = (key) => setParams(key ? { durum: key } : {})

  return (
    <>
      <Seo title={seoTitle ?? title} noIndex />
      <PageHeader title={title} description={description} />
      {tabs.length > 1 && (
        <div className="mb-4">
          <SegmentTabs label={tx('Rezervasyon durumu')} tabs={tabs} value={tab.key} onChange={setTab} />
        </div>
      )}
      <PanelCard className={isPlaceholderData ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
        <DataTable columns={columns} rows={data?.results ?? []} loading={isLoading} error={isError ? error : null} onRetry={refetch} caption={title} stackBelow="xl" />
      </PanelCard>
      {data && <Pagination page={page} pageCount={pageCountOf(data.count, PAGE_SIZE)} onChange={(p) => setParams({ ...(tab.key && { durum: tab.key }), sayfa: String(p) })} className="mt-6" />}

      <RejectModal key={`rej-${rejecting?.id}`} reservation={rejecting} loading={act.isPending} onClose={() => setRejecting(null)}
        onSubmit={(reason) => run(() => actions.reject(rejecting.id, reason), () => tx('#{id} reddedildi.', { id: rejecting.id }))} />
      <DeliverModal key={`del-${delivering?.id}`} reservation={delivering} loading={act.isPending} onClose={() => setDelivering(null)}
        onSubmit={(photos) => run(() => actions.deliver(delivering.id, photos), () => tx('#{id} teslim edildi.', { id: delivering.id }))} />
      <PhotosModal reservation={viewing} onClose={() => setViewing(null)} />
      <ReturnModal key={`ret-${returning?.id}`} reservation={returning} loading={act.isPending} onClose={() => setReturning(null)}
        onSubmit={(payload) => run(() => actions.ret(returning.id, payload), () => tx('#{id} iade alındı.', { id: returning.id }))} />
    </>
  )
}
