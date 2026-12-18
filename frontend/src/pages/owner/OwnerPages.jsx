import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowRight, Camera, LocateFixed, Plus } from 'lucide-react'
import toast from 'react-hot-toast'
import {
  createApplication, getCommission, getOwnerSummary, listMyApplications, listOwnerRentals, withdrawApplication,
} from '../../api/owner'
import ApplicationCard from '../../components/owner/ApplicationCard'
import { PanelCard, SegmentTabs, StatTile } from '../../components/panel/PanelParts'
import {
  Button, ConfirmDialog, DataTable, EmptyState, ErrorState, Input, Modal, PageHeader, Pagination, PhotoGallery,
  PhotoPicker, ReservationStatusBadge, Select, Seo, Skeleton, Textarea,
} from '../../components/ui'
import { useBranches, useCategories } from '../../hooks/queries'
import { useAuth } from '../../hooks/useAuth'
import {
  APP_NAME, APPLICATION_STATUS as A, BODY_TYPE_OPTIONS, FUEL_OPTIONS, ROUTES, TRANSMISSION_OPTIONS,
} from '../../utils/constants'
import { firstErrorMessage, handleApiError } from '../../utils/errors'
import { formatDate, formatPrice, fullName } from '../../utils/format'
import { currentPosition, nearestBranch } from '../../utils/nearestBranch'
import { pageCountOf } from '../../utils/pagination'

const PAGE_SIZE = 10

export function Dashboard() {
  const { user } = useAuth()
  const summary = useQuery({ queryKey: ['owner', 'summary'], queryFn: getOwnerSummary })
  const vehicles = useQuery({ queryKey: ['owner', 'applications', { status: A.APPROVED, mini: true }], queryFn: () => listMyApplications({ status: A.APPROVED, page_size: 6 }) })
  const rentals = useQuery({ queryKey: ['owner', 'rentals', { mini: true }], queryFn: () => listOwnerRentals({ page_size: 5 }) })
  const s = summary.data

  return (
    <>
      <Seo title="Araç Sahibi Paneli" noIndex />
      <PageHeader title="Kazanç özeti" description={`Hoş geldiniz, ${fullName(user)}`}
        actions={<Button as={Link} to={ROUTES.OWNER_NEW_APPLICATION} leftIcon={<Plus size={16} />}>Yeni araç ekle</Button>} />

      {summary.isError ? <ErrorState error={summary.error} onRetry={summary.refetch} title="Özet yüklenemedi" /> : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {summary.isLoading ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-28" />) : (
            <>
              <StatTile label="Net kazancınız" value={formatPrice(s.net_earnings)} hint={`${s.completed_rentals} tamamlanan kiralama`} to={`${ROUTES.OWNER_RENTALS}?durum=completed`} />
              <StatTile label="Beklenen kazanç" value={formatPrice(s.expected_earnings)} hint={`${s.active_rentals} kirada · ${s.upcoming_rentals} yaklaşan`} to={ROUTES.OWNER_RENTALS} />
              <StatTile label="Filodaki aracınız" value={s.vehicles_in_fleet} hint={`${s.vehicles_rented_now} tanesi şu an kirada`} />
              <StatTile label="İncelemedeki başvuru" value={s.applications_by_status.pending} accent hint="Şube onayı bekliyor" to={`${ROUTES.OWNER_APPLICATIONS}?durum=pending`} />
            </>
          )}
        </div>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_1.3fr]">
        <PanelCard title="Kazanç dökümü">
          {s ? (
            <dl className="space-y-2 p-5 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Toplam kiralama bedeli</dt><dd className="text-text">{formatPrice(s.gross_revenue)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">{APP_NAME} komisyonu</dt><dd className="text-text">−{formatPrice(s.commission_total)}</dd></div>
              <div className="flex justify-between border-t border-border pt-2 text-base"><dt className="font-semibold text-text">Size kalan</dt><dd className="font-bold text-success">{formatPrice(s.net_earnings)}</dd></div>
              <p className="pt-2 text-xs text-muted">Yalnızca tamamlanan kiralamalar sayılır. Güncel komisyon oranı %{Number(s.commission_rate)}; her aracınız kendi başvurusundaki oranla hesaplanır.</p>
            </dl>
          ) : <div className="p-5"><Skeleton className="h-28" /></div>}
        </PanelCard>

        <PanelCard title="Filodaki araçlarım" action={<Link to={ROUTES.OWNER_APPLICATIONS} className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">Başvurular <ArrowRight size={14} aria-hidden="true" /></Link>}>
          {vehicles.isLoading ? <div className="p-5"><Skeleton className="h-28" /></div> : vehicles.data?.results.length ? (
            <ul className="divide-y divide-border">
              {vehicles.data.results.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-text">{a.brand} {a.model} <span className="text-sm font-normal text-muted">{a.plate}</span></p>
                    <p className="text-sm text-muted">{a.vehicle?.branch} · {a.vehicle?.status_display} · {formatPrice(a.daily_price)}/gün</p>
                  </div>
                  <p className="text-sm font-semibold text-success">{formatPrice(a.vehicle?.net_earnings ?? 0)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="Henüz filoda aracınız yok" description="Başvurunuz şube tarafından onaylanınca aracınız burada görünür." className="m-5 border-0"
              action={<Button as={Link} to={ROUTES.OWNER_NEW_APPLICATION} size="sm">Araç başvurusu yap</Button>} />
          )}
        </PanelCard>
      </div>

      <PanelCard title="Son kiralamalar" className="mt-6" action={<Link to={ROUTES.OWNER_RENTALS} className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">Tümü <ArrowRight size={14} aria-hidden="true" /></Link>}>
        {rentals.isLoading ? <div className="p-5"><Skeleton className="h-24" /></div> : rentals.data?.results.length ? (
          <ul className="divide-y divide-border">
            {rentals.data.results.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                <div className="min-w-0">
                  <p className="truncate font-medium text-text">{r.vehicle.brand} {r.vehicle.model} <span className="text-sm font-normal text-muted">{r.vehicle.plate}</span></p>
                  <p className="text-sm text-muted">{formatDate(r.start_date)} – {formatDate(r.end_date)} · {r.days} gün · {r.pickup_branch}</p>
                </div>
                <div className="flex items-center gap-3">
                  <ReservationStatusBadge status={r.status} />
                  <span className="text-sm font-semibold text-text">{formatPrice(r.owner_earning)}</span>
                </div>
              </li>
            ))}
          </ul>
        ) : <EmptyState title="Henüz kiralama yok" description="Aracınız kiralandığında kiralamalar ve kazancınız burada listelenir." className="m-5 border-0" />}
      </PanelCard>
    </>
  )
}

const APP_TABS = [
  { key: '', label: 'Tümü' },
  { key: A.PENDING, label: 'İncelemede' },
  { key: A.APPROVED, label: 'Onaylandı' },
  { key: A.REJECTED, label: 'Reddedildi' },
  { key: A.WITHDRAWN, label: 'Geri çekildi' },
]

export function Applications() {
  const queryClient = useQueryClient()
  const [params, setParams] = useSearchParams()
  const tab = APP_TABS.find((t) => t.key === params.get('durum')) ?? APP_TABS[0]
  const page = Number(params.get('sayfa')) || 1
  const [withdrawing, setWithdrawing] = useState(null)

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['owner', 'applications', { status: tab.key, page }],
    queryFn: () => listMyApplications({ status: tab.key, page, page_size: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  })
  const withdraw = useMutation({
    mutationFn: (id) => withdrawApplication(id),
    onSuccess: () => {
      toast.success('Başvurunuz geri çekildi.')
      setWithdrawing(null)
      queryClient.invalidateQueries({ queryKey: ['owner'] })
    },
    onError: (e) => toast.error(firstErrorMessage(e)),
  })

  return (
    <>
      <Seo title="Başvurularım" noIndex />
      <PageHeader title="Başvurularım" description="Aracınızı kiraya vermek için yaptığınız başvurular ve şube değerlendirmeleri."
        actions={<Button as={Link} to={ROUTES.OWNER_NEW_APPLICATION} leftIcon={<Plus size={16} />}>Yeni başvuru</Button>} />
      <div className="mb-4"><SegmentTabs label="Başvuru durumu" tabs={APP_TABS} value={tab.key} onChange={(k) => setParams(k ? { durum: k } : {})} /></div>

      {isError ? <ErrorState error={error} onRetry={refetch} /> : isLoading ? <Skeleton className="h-56" /> : data.results.length ? (
        <div className="space-y-4">
          {data.results.map((app) => (
            <ApplicationCard key={app.id} app={app}
              actions={app.status === A.PENDING ? <Button size="sm" variant="outline" onClick={() => setWithdrawing(app)}>Başvuruyu geri çek</Button> : null} />
          ))}
        </div>
      ) : (
        <EmptyState title="Bu durumda başvuru yok" description="Aracınızı eklemek için yeni bir başvuru yapabilirsiniz."
          action={<Button as={Link} to={ROUTES.OWNER_NEW_APPLICATION} size="sm">Araç başvurusu yap</Button>} />
      )}
      {data && <Pagination page={page} pageCount={pageCountOf(data.count, PAGE_SIZE)} onChange={(p) => setParams({ ...(tab.key && { durum: tab.key }), sayfa: String(p) })} className="mt-6" />}

      <ConfirmDialog open={Boolean(withdrawing)} onClose={() => setWithdrawing(null)} onConfirm={() => withdraw.mutate(withdrawing.id)} loading={withdraw.isPending}
        title="Başvuru geri çekilsin mi?" description={withdrawing ? `${withdrawing.brand} ${withdrawing.model} (${withdrawing.plate}) başvurunuz şube incelemesinden çıkarılacak. Daha sonra yeniden başvurabilirsiniz.` : ''}
        confirmLabel="Evet, geri çek" />
    </>
  )
}

const THIS_YEAR = new Date().getFullYear()
const num = (msg) => z.string().trim().min(1, msg)

const applicationSchema = z.object({
  branch: num('Aracı teslim edeceğiniz şubeyi seçin'),
  category: num('Araç sınıfını seçin'),
  brand: z.string().trim().min(2, 'Markayı girin').max(50),
  model: z.string().trim().min(1, 'Modeli girin').max(50),
  year: num('Model yılını girin').refine((v) => Number(v) >= 1990 && Number(v) <= THIS_YEAR + 1, `Model yılı 1990 ile ${THIS_YEAR + 1} arasında olmalı`),
  plate: z.string().trim().regex(/^\d{2}\s?[A-Za-zÇĞİÖŞÜçğıöşü]{1,3}\s?\d{2,4}$/, 'Plaka biçimi geçersiz (örn. 34 ABC 123)'),
  transmission: num('Vites tipini seçin'),
  fuel: num('Yakıt tipini seçin'),
  body_type: num('Kasa tipini seçin'),
  seats: num('Koltuk sayısını girin').refine((v) => Number(v) >= 2 && Number(v) <= 9, '2 ile 9 arasında olmalı'),
  mileage: num('Kilometreyi girin').refine((v) => Number(v) >= 0 && Number(v) <= 1000000, 'Geçerli bir kilometre girin'),
  daily_price: num('Günlük bedeli girin').refine((v) => Number(v) >= 500 && Number(v) <= 50000, 'Günlük bedel 500 ₺ ile 50.000 ₺ arasında olmalı'),
  note: z.string().trim().max(1000, 'En fazla 1000 karakter'),
  photo: z.array(z.instanceof(File)).min(1, 'Aracınızın bir fotoğrafını ekleyin'),
})

const FORM_FIELDS = ['branch', 'category', 'brand', 'model', 'year', 'plate', 'transmission', 'fuel', 'body_type', 'seats', 'mileage', 'daily_price', 'note', 'photo']

export function NewApplication() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { data: branches = [] } = useBranches()
  const { data: categories = [] } = useCategories()
  const commission = useQuery({ queryKey: ['owner', 'commission'], queryFn: getCommission, staleTime: 60 * 60 * 1000 })
  const [locating, setLocating] = useState(false)
  const [nearInfo, setNearInfo] = useState('')

  const { register, control, handleSubmit, setValue, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(applicationSchema),
    mode: 'onTouched',
    defaultValues: { branch: '', category: '', brand: '', model: '', year: '', plate: '', transmission: '', fuel: '', body_type: '', seats: '5', mileage: '', daily_price: '', note: '', photo: [] },
  })
  const price = Number(useWatch({ control, name: 'daily_price' })) || 0
  const rate = Number(commission.data?.commission_rate ?? 20)
  const fee = Math.round(price * rate) / 100

  const findNearest = async () => {
    setLocating(true)
    setNearInfo('')
    try {
      const best = nearestBranch(branches, await currentPosition())
      if (!best) throw new Error('Yakınınızda tanımlı bir şube bulunamadı. Listeden seçebilirsiniz.')
      setValue('branch', String(best.branch.id), { shouldValidate: true })
      setNearInfo(`Size en yakın şube: ${best.branch.name} (yaklaşık ${Math.round(best.km)} km)`)
    } catch (e) {
      setNearInfo(e.message)
    } finally {
      setLocating(false)
    }
  }

  const onSubmit = async (v) => {
    try {
      await createApplication({ ...v, photo: v.photo[0], plate: v.plate.toLocaleUpperCase('tr-TR') })
      toast.success('Başvurunuz şubeye iletildi. Sonucu bu panelden takip edebilirsiniz.')
      queryClient.invalidateQueries({ queryKey: ['owner'] })
      navigate(ROUTES.OWNER_APPLICATIONS)
    } catch (error) {
      handleApiError(error, { setError, fields: FORM_FIELDS })
    }
  }

  const branchOptions = branches.map((b) => ({ value: String(b.id), label: `${b.name} · ${b.city}` }))
  const categoryOptions = categories.map((c) => ({ value: String(c.id), label: c.name }))

  return (
    <>
      <Seo title="Yeni Araç Başvurusu" noIndex />
      <PageHeader title="Aracımı kiraya vermek istiyorum" description="Bilgileri doldurun; seçtiğiniz şubenin yetkilisi başvurunuzu inceleyip onaylasın." />
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-6 xl:grid-cols-[1fr_20rem]">
        <div className="min-w-0 space-y-6">
          <PanelCard title="1. Şube">
            <div className="space-y-3 p-5">
              <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
                <Select label="Aracı teslim edeceğiniz şube" required placeholder="Şube seçin" options={branchOptions} {...register('branch')} error={errors.branch?.message} />
                <Button type="button" variant="outline" onClick={findNearest} loading={locating} leftIcon={<LocateFixed size={16} />}>En yakın şubeyi bul</Button>
              </div>
              {nearInfo && <p role="status" className="text-sm text-muted">{nearInfo}</p>}
            </div>
          </PanelCard>

          <PanelCard title="2. Araç bilgileri">
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <Input label="Marka" required placeholder="Örn. Volkswagen" {...register('brand')} error={errors.brand?.message} />
              <Input label="Model" required placeholder="Örn. Golf" {...register('model')} error={errors.model?.message} />
              <Input label="Model yılı" type="number" inputMode="numeric" required placeholder={String(THIS_YEAR - 3)} {...register('year')} error={errors.year?.message} />
              <Input label="Plaka" required placeholder="34 ABC 123" {...register('plate')} error={errors.plate?.message} />
              <Select label="Araç sınıfı" required placeholder="Seçin" options={categoryOptions} {...register('category')} error={errors.category?.message} hint="Fiyat ve sürücü yaşı kuralları sınıfa göre uygulanır" />
              <Select label="Kasa tipi" required placeholder="Seçin" options={BODY_TYPE_OPTIONS} {...register('body_type')} error={errors.body_type?.message} />
              <Select label="Vites" required placeholder="Seçin" options={TRANSMISSION_OPTIONS} {...register('transmission')} error={errors.transmission?.message} />
              <Select label="Yakıt" required placeholder="Seçin" options={FUEL_OPTIONS} {...register('fuel')} error={errors.fuel?.message} />
              <Input label="Koltuk sayısı" type="number" inputMode="numeric" min="2" max="9" required {...register('seats')} error={errors.seats?.message} />
              <Input label="Güncel kilometre" type="number" inputMode="numeric" min="0" required placeholder="Örn. 45000" {...register('mileage')} error={errors.mileage?.message} />
            </div>
          </PanelCard>

          <PanelCard title="3. Fotoğraf ve not">
            <div className="space-y-4 p-5">
              <Controller control={control} name="photo" render={({ field }) => (
                <PhotoPicker label="Aracın fotoğrafı" required multiple={false} value={field.value} onChange={field.onChange} error={errors.photo?.message}
                  hint="Aracın tamamının göründüğü, gün ışığında çekilmiş bir fotoğraf. Onaylanırsa ilanda bu fotoğraf kullanılır." />
              )} />
              <Textarea label="Not" rows={3} placeholder="Örn. bakımları yetkili serviste yapıldı, kış lastikleri takılı." hint="İsteğe bağlı" {...register('note')} error={errors.note?.message} />
            </div>
          </PanelCard>
        </div>

        <aside className="space-y-4 xl:sticky xl:top-24 xl:self-start">
          <PanelCard title="4. Fiyat ve kazanç">
            <div className="space-y-4 p-5">
              <Input label="Günlük kiralama bedeli (₺)" type="number" inputMode="decimal" min="500" step="50" required placeholder="Örn. 1800" {...register('daily_price')} error={errors.daily_price?.message} />
              <dl className="space-y-2 border-t border-border pt-3 text-sm">
                <div className="flex justify-between"><dt className="text-muted">Günlük bedel</dt><dd className="text-text">{formatPrice(price)}</dd></div>
                <div className="flex justify-between"><dt className="text-muted">{APP_NAME} komisyonu (%{rate})</dt><dd className="text-text">−{formatPrice(fee)}</dd></div>
                <div className="flex justify-between border-t border-border pt-2"><dt className="font-semibold text-text">Size kalan / gün</dt><dd className="font-bold text-primary">{formatPrice(price - fee)}</dd></div>
              </dl>
              <p className="text-xs text-muted">Haftalık ve aylık fiyatlar filodaki diğer araçlarla aynı kuralla hesaplanır. Komisyon oranı başvuru anında sabitlenir.</p>
              <Button type="submit" fullWidth loading={isSubmitting} leftIcon={<Camera size={16} />}>Başvuruyu gönder</Button>
            </div>
          </PanelCard>
        </aside>
      </form>
    </>
  )
}

const RENTAL_TABS = [
  { key: '', label: 'Tümü' },
  { key: 'approved', label: 'Yaklaşan' },
  { key: 'delivered', label: 'Kirada' },
  { key: 'completed', label: 'Tamamlandı' },
]

export function Rentals() {
  const [params, setParams] = useSearchParams()
  const tab = RENTAL_TABS.find((t) => t.key === params.get('durum')) ?? RENTAL_TABS[0]
  const page = Number(params.get('sayfa')) || 1
  const [viewing, setViewing] = useState(null)
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['owner', 'rentals', { status: tab.key, page }],
    queryFn: () => listOwnerRentals({ status: tab.key, page, page_size: 15 }),
    placeholderData: keepPreviousData,
  })

  const columns = [
    { key: 'vehicle', header: 'Araç', render: (r) => <div><p className="font-medium text-text">{r.vehicle.brand} {r.vehicle.model}</p><p className="text-xs text-muted">{r.vehicle.plate}</p></div> },
    { key: 'dates', header: 'Tarih', render: (r) => <div><p className="text-text">{formatDate(r.start_date)} – {formatDate(r.end_date)}</p><p className="text-xs text-muted">{r.days} gün · {r.pickup_branch}</p></div> },
    {
      key: 'status', header: 'Durum', render: (r) => (
        <div className="flex flex-col items-start gap-1">
          <ReservationStatusBadge status={r.status} />
          {r.photos.length > 0 && (
            <button type="button" onClick={() => setViewing(r)} className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
              <Camera size={13} aria-hidden="true" /> {r.photos.length} fotoğraf
            </button>
          )}
        </div>
      ),
    },
    { key: 'fee', header: 'Kiralama bedeli', align: 'right', render: (r) => formatPrice(r.rental_fee) },
    { key: 'commission', header: 'Komisyon', align: 'right', hideOnMobile: true, render: (r) => <span className="text-muted">−{formatPrice(r.commission)} <span className="text-xs">(%{Number(r.commission_rate)})</span></span> },
    { key: 'earning', header: 'Size kalan', align: 'right', render: (r) => <span className={r.status === 'completed' ? 'font-semibold text-success' : 'font-semibold text-text'}>{formatPrice(r.owner_earning)}</span> },
  ]

  return (
    <>
      <Seo title="Kiralamalar" noIndex />
      <PageHeader title="Aracımın kiralamaları" description="Aracınızın kiralamaları, komisyon ve kazancınız. Kiracıların kişisel bilgileri gizlilik gereği gösterilmez." />
      <div className="mb-4"><SegmentTabs label="Kiralama durumu" tabs={RENTAL_TABS} value={tab.key} onChange={(k) => setParams(k ? { durum: k } : {})} /></div>
      <PanelCard>
        <DataTable columns={columns} rows={data?.results ?? []} loading={isLoading} error={isError ? error : null} onRetry={refetch} caption="Kiralamalar" stackBelow="lg"
          empty={<EmptyState title="Henüz kiralama yok" description="Aracınız kiralandığında kiralamalar ve kazancınız burada listelenir." className="m-5 border-0" />} />
      </PanelCard>
      {data && <Pagination page={page} pageCount={pageCountOf(data.count, 15)} onChange={(p) => setParams({ ...(tab.key && { durum: tab.key }), sayfa: String(p) })} className="mt-6" />}
      <Modal open={Boolean(viewing)} onClose={() => setViewing(null)} size="lg" title="Teslim ve iade fotoğrafları"
        description={viewing ? `${viewing.vehicle.brand} ${viewing.vehicle.model} · ${formatDate(viewing.start_date)} – ${formatDate(viewing.end_date)}` : ''}>
        {viewing && <PhotoGallery photos={viewing.photos} />}
        {viewing?.damage_note && <p className="mt-4 border-t border-border pt-3 text-sm text-text"><strong>İade notu:</strong> {viewing.damage_note}</p>}
      </Modal>
    </>
  )
}
