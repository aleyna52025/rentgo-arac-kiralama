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

const PAGE_SIZE = 15

const STATUS_TABS = [
  { key: '', label: 'Tümü', params: {} },
  { key: S.PENDING, label: 'Onay bekleyen', params: { status: S.PENDING } },
  { key: S.APPROVED, label: 'Onaylandı', params: { status: S.APPROVED } },
  { key: S.DELIVERED, label: 'Kirada', params: { status: S.DELIVERED } },
  { key: S.COMPLETED, label: 'Tamamlandı', params: { status: S.COMPLETED } },
  { key: S.CANCELLED, label: 'İptal', params: { status: S.CANCELLED } },
]

function RejectModal({ reservation, onClose, onSubmit, loading }) {
  const [reason, setReason] = useState('')
  return (
    <Modal open={Boolean(reservation)} onClose={onClose} title={`#${reservation?.id} talebini reddet`} description="Gerekçe, müşterinin Rezervasyonlarım sayfasında görünür."
      footer={<><Button variant="outline" onClick={onClose} disabled={loading}>Vazgeç</Button><Button variant="danger" loading={loading} onClick={() => onSubmit(reason.trim())}>Reddet</Button></>}>
      <Textarea label="Gerekçe" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Örn. Seçilen tarihlerde araç bakımda." />
    </Modal>
  )
}

const vehicleLine = (r) => (r ? `${r.vehicle.brand} ${r.vehicle.model} · ${r.vehicle.plate}` : '')
const PHOTO_HINT = `Aracın önü, arkası, iki yanı ve göstergesi · en fazla ${MAX_PHOTOS} fotoğraf`

function DeliverModal({ reservation, onClose, onSubmit, loading }) {
  const [photos, setPhotos] = useState([])
  return (
    <Modal open={Boolean(reservation)} onClose={onClose} title={`#${reservation?.id} aracını teslim et`} description={vehicleLine(reservation)}
      footer={<><Button variant="outline" onClick={onClose} disabled={loading}>Vazgeç</Button><Button loading={loading} disabled={!photos.length} onClick={() => onSubmit(photos)}>Teslimi tamamla</Button></>}>
      <PhotoPicker label="Teslim fotoğrafları" required value={photos} onChange={setPhotos} max={MAX_PHOTOS} hint={PHOTO_HINT} />
    </Modal>
  )
}

function ReturnModal({ reservation, onClose, onSubmit, loading }) {
  const [km, setKm] = useState('')
  const [note, setNote] = useState('')
  const [photos, setPhotos] = useState([])
  return (
    <Modal open={Boolean(reservation)} onClose={onClose} title={`#${reservation?.id} iadesini al`} size="lg"
      description={vehicleLine(reservation)}
      footer={<><Button variant="outline" onClick={onClose} disabled={loading}>Vazgeç</Button><Button loading={loading} disabled={!km || !photos.length} onClick={() => onSubmit({ return_km: Number(km), damage_note: note.trim(), photos })}>İadeyi tamamla</Button></>}>
      <div className="space-y-4">
        <Input label="İade kilometresi" type="number" inputMode="numeric" min="0" required value={km} onChange={(e) => setKm(e.target.value)} hint="Aracın göstergesindeki güncel kilometre" />
        <Textarea label="Hasar notu" rows={3} value={note} onChange={(e) => setNote(e.target.value)} hint="İsteğe bağlı" />
        <PhotoPicker label="İade fotoğrafları" required value={photos} onChange={setPhotos} max={MAX_PHOTOS} hint={PHOTO_HINT} />
        {reservation?.photos?.length > 0 && (
          <div className="rounded-sm bg-surface p-3">
            <p className="mb-2 text-[13px] text-muted">Karşılaştırma için teslim fotoğrafları:</p>
            <PhotoGallery photos={reservation.photos} />
          </div>
        )}
      </div>
    </Modal>
  )
}

function PhotosModal({ reservation, onClose }) {
  return (
    <Modal open={Boolean(reservation)} onClose={onClose} size="lg" title={`#${reservation?.id} teslim ve iade fotoğrafları`} description={vehicleLine(reservation)}>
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
          <Button size="sm" disabled={busy} onClick={() => run(() => actions.approve(r.id), () => `#${r.id} onaylandı.`)}>Onayla</Button>
          <Button size="sm" variant="outline" disabled={busy} onClick={() => setRejecting(r)}>Reddet</Button>
        </div>
      )
    }
    if (r.status === S.APPROVED) {
      const early = r.start_date > todayStr
      return (
        <div className="flex justify-end">
          <Button size="sm" disabled={busy || early} title={early ? `Teslim tarihi: ${formatDate(r.start_date)}` : undefined}
            onClick={() => setDelivering(r)}>Teslim et</Button>
        </div>
      )
    }
    if (r.status === S.DELIVERED) {
      return <div className="flex justify-end"><Button size="sm" disabled={busy} onClick={() => setReturning(r)}>İade al</Button></div>
    }
    return <span className="block text-right text-xs text-muted">{r.status === S.COMPLETED && r.return_km != null ? formatKm(r.return_km) : '—'}</span>
  }

  const columns = [
    { key: 'id', header: 'No', render: (r) => <span className="font-semibold text-text">#{r.id}</span> },
    { key: 'user', header: 'Müşteri', render: (r) => <div><p className="font-medium text-text">{fullName(r.user)}</p><p className="text-xs text-muted">{r.user.email}</p></div> },
    { key: 'vehicle', header: 'Araç', render: (r) => <div><p className="font-medium text-text">{r.vehicle.brand} {r.vehicle.model}</p><p className="text-xs text-muted">{r.vehicle.plate}</p></div> },
    { key: 'dates', header: 'Tarih', render: (r) => <div><p className="text-text">{formatDate(r.start_date)} – {formatDate(r.end_date)}</p><p className="text-xs text-muted">{r.days} gün</p></div> },
    ...(showBranch ? [{
      key: 'branch', header: 'Alış → İade', hideOnMobile: true,
      render: (r) => (
        <p className="text-sm text-text">
          <span className={r.pickup_branch.id === highlightBranchId ? 'font-semibold' : ''}>{r.pickup_branch.name}</span>
          {' → '}
          <span className={r.return_branch.id === highlightBranchId ? 'font-semibold' : ''}>{r.return_branch.name}</span>
        </p>
      ),
    }] : []),
    {
      key: 'status', header: 'Durum', render: (r) => (
        <div className="flex flex-col items-start gap-1">
          <ReservationStatusBadge status={r.status} />
          {r.photos?.length > 0 && (
            <button type="button" onClick={() => setViewing(r)} className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
              <Camera size={13} aria-hidden="true" /> {r.photos.length} fotoğraf
            </button>
          )}
        </div>
      ),
    },
    { key: 'total', header: 'Tutar', align: 'right', render: (r) => <div><p className="font-semibold text-text">{formatPrice(r.total_price)}</p><p className={`text-xs ${r.is_paid ? 'text-success' : 'text-muted'}`}>{r.is_paid ? 'Ödendi' : 'Ödenmedi'}</p></div> },
    { key: 'actions', header: 'İşlem', align: 'right', render: renderActions },
  ]

  const setTab = (key) => setParams(key ? { durum: key } : {})

  return (
    <>
      <Seo title={seoTitle ?? title} noIndex />
      <PageHeader title={title} description={description} />
      {tabs.length > 1 && (
        <div className="mb-4">
          <SegmentTabs label="Rezervasyon durumu" tabs={tabs} value={tab.key} onChange={setTab} />
        </div>
      )}
      <PanelCard className={isPlaceholderData ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
        <DataTable columns={columns} rows={data?.results ?? []} loading={isLoading} error={isError ? error : null} onRetry={refetch} caption={title} stackBelow="xl" />
      </PanelCard>
      {data && <Pagination page={page} pageCount={pageCountOf(data.count, PAGE_SIZE)} onChange={(p) => setParams({ ...(tab.key && { durum: tab.key }), sayfa: String(p) })} className="mt-6" />}

      <RejectModal key={`rej-${rejecting?.id}`} reservation={rejecting} loading={act.isPending} onClose={() => setRejecting(null)}
        onSubmit={(reason) => run(() => actions.reject(rejecting.id, reason), () => `#${rejecting.id} reddedildi.`)} />
      <DeliverModal key={`del-${delivering?.id}`} reservation={delivering} loading={act.isPending} onClose={() => setDelivering(null)}
        onSubmit={(photos) => run(() => actions.deliver(delivering.id, photos), () => `#${delivering.id} teslim edildi.`)} />
      <PhotosModal reservation={viewing} onClose={() => setViewing(null)} />
      <ReturnModal key={`ret-${returning?.id}`} reservation={returning} loading={act.isPending} onClose={() => setReturning(null)}
        onSubmit={(payload) => run(() => actions.ret(returning.id, payload), () => `#${returning.id} iade alındı.`)} />
    </>
  )
}
