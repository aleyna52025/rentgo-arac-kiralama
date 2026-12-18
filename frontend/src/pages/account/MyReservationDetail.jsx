import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarDays, CheckCircle2, Clock, MapPin, MessageSquareText, Send } from 'lucide-react'
import toast from 'react-hot-toast'
import { createReview, listMyMessages, sendMessage } from '../../api/account'
import { cancelReservation, getReservation } from '../../api/reservations'
import ReservationSteps from '../../components/account/ReservationSteps'
import {
  Button, ConfirmDialog, Container, EmptyState, ErrorState, Input, PageBanner, PhotoGallery, ReservationStatusBadge, Seo,
  Skeleton, StarInput, Textarea, VehicleImage,
} from '../../components/ui'
import { RESERVATION_STATUS, ROUTES } from '../../utils/constants'
import { firstErrorMessage, handleApiError } from '../../utils/errors'
import { formatDate, formatDateTime, formatPrice } from '../../utils/format'
import { vehiclePhoto } from '../../utils/vehiclePhotos'

const messageSchema = z.object({
  subject: z.string().trim().min(3, 'Konu en az 3 karakter olmalı'),
  message: z.string().trim().min(10, 'Mesaj en az 10 karakter olmalı').max(3000, 'Mesaj en fazla 3000 karakter olabilir'),
})

const reviewSchema = z.object({
  rating: z.number({ error: 'Puan seçin' }).min(1, 'Puan seçin').max(5),
  comment: z.string().trim().max(1000, 'Yorum en fazla 1000 karakter olabilir'),
})

function Card({ title, children, className = '' }) {
  return (
    <section className={`rounded-md border border-border bg-white p-6 shadow-card ${className}`}>
      {title && <h2 className="mb-4 text-lg font-semibold text-text">{title}</h2>}
      {children}
    </section>
  )
}

function Row({ label, value, strong }) {
  return (
    <div className="flex justify-between gap-3 py-1.5 text-sm">
      <dt className="text-muted">{label}</dt>
      <dd className={strong ? 'font-bold text-text' : 'font-medium text-text'}>{value}</dd>
    </div>
  )
}

function BranchMessages({ reservation }) {
  const queryClient = useQueryClient()
  const key = ['my-messages', reservation.id]
  const { data, isLoading } = useQuery({ queryKey: key, queryFn: () => listMyMessages({ reservation: reservation.id, page_size: 50 }) })
  const { register, handleSubmit, reset, setError, formState: { errors } } = useForm({
    resolver: zodResolver(messageSchema),
    defaultValues: { subject: `Rezervasyon #${reservation.id} hakkında`, message: '' },
  })
  const mutation = useMutation({
    mutationFn: (v) => sendMessage({ ...v, reservation: reservation.id }),
    onSuccess: () => {
      toast.success('Mesajınız şubeye iletildi.')
      reset({ subject: `Rezervasyon #${reservation.id} hakkında`, message: '' })
      queryClient.invalidateQueries({ queryKey: key })
    },
    onError: (error) => handleApiError(error, { setError, fields: ['subject', 'message'] }),
  })
  const messages = data?.results ?? []

  return (
    <Card title="Şubeyle iletişim">
      <p className="-mt-2 mb-4 text-sm text-muted">Mesajınız <strong className="text-text">{reservation.pickup_branch.name}</strong> şubesine gider; yanıt burada görünür.</p>
      {isLoading ? (
        <Skeleton className="h-20" />
      ) : messages.length > 0 && (
        <ul className="mb-6 space-y-4">
          {messages.map((m) => (
            <li key={m.id} className="rounded-sm border border-border">
              <div className="p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-semibold text-text">{m.subject}</p>
                  <time className="text-xs text-muted" dateTime={m.created_at}>{formatDateTime(m.created_at)}</time>
                </div>
                <p className="mt-1.5 whitespace-pre-line text-sm text-text">{m.message}</p>
              </div>
              {m.is_answered ? (
                <div className="border-t border-border bg-surface p-4">
                  <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-success"><CheckCircle2 size={14} aria-hidden="true" /> Şube yanıtı · {formatDateTime(m.replied_at)}</p>
                  <p className="whitespace-pre-line text-sm text-text">{m.reply}</p>
                </div>
              ) : (
                <p className="flex items-center gap-1.5 border-t border-border bg-surface px-4 py-2.5 text-xs font-medium text-muted"><Clock size={14} aria-hidden="true" /> Yanıt bekleniyor</p>
              )}
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={handleSubmit((v) => mutation.mutate(v))} noValidate className="space-y-4">
        <Input label="Konu" required {...register('subject')} error={errors.subject?.message} />
        <Textarea label="Mesajınız" rows={4} required {...register('message')} error={errors.message?.message} placeholder="Örn. Aracı sabah 08.00'de teslim alabilir miyim?" />
        <Button type="submit" loading={mutation.isPending} leftIcon={<Send size={16} />}>Şubeye gönder</Button>
      </form>
    </Card>
  )
}

function ReviewForm({ reservation }) {
  const queryClient = useQueryClient()
  const { control, handleSubmit, register, setValue, setError, formState: { errors } } = useForm({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: 0, comment: '' },
  })
  const rating = useWatch({ control, name: 'rating' })
  const mutation = useMutation({
    mutationFn: (v) => createReview(reservation.vehicle.id, v),
    onSuccess: () => {
      toast.success('Değerlendirmeniz için teşekkürler!')
      queryClient.invalidateQueries({ queryKey: ['my-reservation', String(reservation.id)] })
      queryClient.invalidateQueries({ queryKey: ['my-reservations'] })
      queryClient.invalidateQueries({ queryKey: ['reviews', String(reservation.vehicle.id)] })
    },
    onError: (error) => handleApiError(error, { setError, fields: ['rating', 'comment'] }),
  })

  if (reservation.has_review) {
    return (
      <Card>
        <p className="flex items-center gap-2 text-sm text-text"><CheckCircle2 size={18} className="text-success" aria-hidden="true" /> Bu kiralamayı değerlendirdiniz. Yorumunuz <Link to={ROUTES.vehicle(reservation.vehicle.id)} className="font-semibold text-primary hover:underline">araç sayfasında</Link> görünüyor.</p>
      </Card>
    )
  }
  return (
    <Card title="Kiralamayı değerlendirin">
      <form onSubmit={handleSubmit((v) => mutation.mutate(v))} noValidate className="space-y-4">
        <div>
          <p className="mb-1.5 text-sm font-medium text-text">Puanınız <span className="text-primary">*</span></p>
          <StarInput value={rating} onChange={(v) => setValue('rating', v, { shouldValidate: true })} label="Puanınız" error={errors.rating?.message} />
        </div>
        <Textarea label="Yorumunuz" rows={3} hint="İsteğe bağlı. Araç sayfasında adınızın baş harfiyle görünür." {...register('comment')} error={errors.comment?.message} />
        <Button type="submit" loading={mutation.isPending}>Değerlendirmeyi gönder</Button>
      </form>
    </Card>
  )
}

export default function MyReservationDetail() {
  const { id } = useParams()
  const queryClient = useQueryClient()
  const [confirm, setConfirm] = useState(false)
  const { data: r, isLoading, isError, error, refetch } = useQuery({ queryKey: ['my-reservation', String(id)], queryFn: () => getReservation(id) })

  const cancel = useMutation({
    mutationFn: () => cancelReservation(id),
    onSuccess: (updated) => {
      queryClient.setQueryData(['my-reservation', String(id)], updated)
      queryClient.invalidateQueries({ queryKey: ['my-reservations'] })
      setConfirm(false)
      toast.success('Rezervasyonunuz iptal edildi.')
    },
    onError: (e) => toast.error(firstErrorMessage(e)),
  })

  if (isLoading) {
    return <Container className="py-10"><Skeleton className="mb-6 h-24" /><Skeleton className="h-96" /></Container>
  }
  if (isError) {
    return (
      <Container className="py-16">
        <Seo title="Rezervasyon" noIndex />
        {error?.response?.status === 404 ? (
          <EmptyState title="Rezervasyon bulunamadı" description="Bu rezervasyon size ait değil ya da kaldırılmış olabilir." action={<Button as={Link} to={ROUTES.MY_RESERVATIONS}>Rezervasyonlarım</Button>} />
        ) : (
          <ErrorState error={error} onRetry={refetch} title="Rezervasyon yüklenemedi" />
        )}
      </Container>
    )
  }

  const title = `${r.vehicle.brand} ${r.vehicle.model}`
  const cancellable = [RESERVATION_STATUS.PENDING, RESERVATION_STATUS.APPROVED].includes(r.status)

  return (
    <>
      <Seo title={`Rezervasyon #${r.id}`} noIndex />
      <PageBanner
        title={`Rezervasyon #${r.id}`}
        description={`${title} · ${formatDate(r.start_date)} – ${formatDate(r.end_date)}`}
        breadcrumbs={[{ label: 'Ana sayfa', to: ROUTES.HOME }, { label: 'Rezervasyonlarım', to: ROUTES.MY_RESERVATIONS }, { label: `#${r.id}` }]}
        actions={<ReservationStatusBadge status={r.status} />}
      />
      <Container className="py-10">
        <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
          <div className="min-w-0 space-y-6">
            <Card title="Durum">
              <ReservationSteps status={r.status} rejectReason={r.reject_reason} />
            </Card>

            <Card title="Kiralama bilgileri">
              <div className="grid gap-5 sm:grid-cols-[220px_1fr]">
                <div className="overflow-hidden rounded-sm border border-border">
                  <VehicleImage src={vehiclePhoto(r.vehicle)} alt={title} ratio="aspect-[4/3]" />
                </div>
                <div className="space-y-3 text-sm">
                  <p className="text-lg font-semibold text-text"><Link to={ROUTES.vehicle(r.vehicle.id)} className="hover:text-primary">{title}</Link> <span className="text-sm font-normal text-muted">{r.vehicle.plate}</span></p>
                  <p className="flex items-center gap-2 text-text"><CalendarDays size={16} className="text-muted" aria-hidden="true" />{formatDate(r.start_date)} – {formatDate(r.end_date)} <span className="text-muted">({r.days} gün)</span></p>
                  <p className="flex items-start gap-2 text-text"><MapPin size={16} className="mt-0.5 text-muted" aria-hidden="true" /><span><strong>Alış:</strong> {r.pickup_branch.name}, {r.pickup_branch.city}<br /><strong>İade:</strong> {r.return_branch.name}, {r.return_branch.city}</span></p>
                  {r.status === RESERVATION_STATUS.COMPLETED && r.return_km != null && <p className="text-muted">İade kilometresi: {new Intl.NumberFormat('tr-TR').format(r.return_km)} km</p>}
                </div>
              </div>
            </Card>

            {r.photos?.length > 0 && (
              <Card title="Teslim ve iade fotoğrafları">
                <p className="mb-4 text-sm text-muted">Aracın size teslim edildiği ve iade alındığı andaki durumu. Hasar değerlendirmesi bu fotoğraflara göre yapılır.</p>
                <PhotoGallery photos={r.photos} />
                {r.damage_note && <p className="mt-4 border-t border-border pt-3 text-sm text-text"><strong>İade notu:</strong> {r.damage_note}</p>}
              </Card>
            )}

            {r.status === RESERVATION_STATUS.COMPLETED && <ReviewForm reservation={r} />}
            <BranchMessages reservation={r} />
          </div>

          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <Card title="Ücret özeti">
              <dl>
                <Row label={`Kira bedeli (${r.days} gün)`} value={formatPrice(r.base_price)} />
                {r.extras.map((x) => <Row key={x.extra_service} label={`${x.name}${x.quantity > 1 ? ` × ${x.quantity}` : ''}`} value={`${formatPrice(x.unit_price)}/gün`} />)}
                {Number(r.extras_price) > 0 && <Row label="Ek hizmetler toplamı" value={formatPrice(r.extras_price)} />}
                {Number(r.discount_amount) > 0 && <Row label={`İndirim${r.coupon_code ? ` (${r.coupon_code})` : ''}`} value={`−${formatPrice(r.discount_amount)}`} />}
                <div className="mt-2 border-t border-border pt-2"><Row label="Toplam" value={formatPrice(r.total_price)} strong /></div>
              </dl>
              <p className={`mt-3 text-sm font-medium ${r.is_paid ? 'text-success' : 'text-muted'}`}>{r.is_paid ? 'Ödeme alındı' : 'Ödeme bekleniyor'}</p>
            </Card>
            {cancellable && (
              <Card>
                <p className="mb-3 text-sm text-muted">Planınız değiştiyse rezervasyonu iptal edebilirsiniz. Araç teslim edildikten sonra iptal yapılamaz.</p>
                <Button variant="outline" fullWidth onClick={() => setConfirm(true)}>Rezervasyonu iptal et</Button>
              </Card>
            )}
            <Link to={ROUTES.MY_RESERVATIONS} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"><MessageSquareText size={15} aria-hidden="true" /> Tüm rezervasyonlarım</Link>
          </aside>
        </div>
      </Container>

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={() => cancel.mutate()}
        loading={cancel.isPending}
        title="Rezervasyon iptal edilsin mi?"
        description={`${title} için ${formatDate(r.start_date)} – ${formatDate(r.end_date)} tarihli rezervasyonunuz iptal edilecek. Bu işlem geri alınamaz.`}
        confirmLabel="Evet, iptal et"
      />
    </>
  )
}
