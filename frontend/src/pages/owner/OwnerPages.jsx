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
import { formatDate, formatPercent, formatPrice, fullName } from '../../utils/format'
import { currentPosition, nearestBranch } from '../../utils/nearestBranch'
import { pageCountOf } from '../../utils/pagination'
import { tx, txCount } from '../../i18n'

const PAGE_SIZE = 10

export function Dashboard() {
  const { user } = useAuth()
  const summary = useQuery({ queryKey: ['owner', 'summary'], queryFn: getOwnerSummary })
  const vehicles = useQuery({ queryKey: ['owner', 'applications', { status: A.APPROVED, mini: true }], queryFn: () => listMyApplications({ status: A.APPROVED, page_size: 6 }) })
  const rentals = useQuery({ queryKey: ['owner', 'rentals', { mini: true }], queryFn: () => listOwnerRentals({ page_size: 5 }) })
  const s = summary.data

  return (
    <>
      <Seo title={tx('Araç Sahibi Paneli')} noIndex />
      <PageHeader title={tx('Kazanç özeti')} description={tx('Hoş geldiniz, {user}', { user: fullName(user) })}
        actions={<Button as={Link} to={ROUTES.OWNER_NEW_APPLICATION} leftIcon={<Plus size={16} />}>{tx('Yeni araç ekle')}</Button>} />

      {summary.isError ? <ErrorState error={summary.error} onRetry={summary.refetch} title={tx('Özet yüklenemedi')} /> : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {summary.isLoading ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-28" />) : (
            <>
              <StatTile label={tx('Net kazancınız')} value={formatPrice(s.net_earnings)} hint={tx('{completed_rentals} tamamlanan kiralama', { completed_rentals: s.completed_rentals })} to={`${ROUTES.OWNER_RENTALS}?durum=completed`} />
              <StatTile label={tx('Beklenen kazanç')} value={formatPrice(s.expected_earnings)} hint={tx('{active_rentals} kirada · {upcoming_rentals} yaklaşan', { active_rentals: s.active_rentals, upcoming_rentals: s.upcoming_rentals })} to={ROUTES.OWNER_RENTALS} />
              <StatTile label={tx('Filodaki aracınız')} value={s.vehicles_in_fleet} hint={tx('{vehicles_rented_now} tanesi şu an kirada', { vehicles_rented_now: s.vehicles_rented_now })} />
              <StatTile label={tx('İncelemedeki başvuru')} value={s.applications_by_status.pending} accent hint={tx('Şube onayı bekliyor')} to={`${ROUTES.OWNER_APPLICATIONS}?durum=pending`} />
            </>
          )}
        </div>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_1.3fr]">
        <PanelCard title={tx('Kazanç dökümü')}>
          {s ? (
            <dl className="space-y-2 p-5 text-sm">
              <div className="flex justify-between"><dt className="text-muted">{tx('Toplam kiralama bedeli')}</dt><dd className="text-text">{formatPrice(s.gross_revenue)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">{APP_NAME} {tx('komisyonu')}</dt><dd className="text-text">−{formatPrice(s.commission_total)}</dd></div>
              <div className="flex justify-between border-t border-border pt-2 text-base"><dt className="font-semibold text-text">{tx('Size kalan')}</dt><dd className="font-bold text-success">{formatPrice(s.net_earnings)}</dd></div>
              <p className="pt-2 text-xs text-muted">{tx('Yalnızca tamamlanan kiralamalar sayılır. Güncel komisyon oranı')} {formatPercent(s.commission_rate)}{tx('; her aracınız kendi başvurusundaki oranla hesaplanır.')}</p>
            </dl>
          ) : <div className="p-5"><Skeleton className="h-28" /></div>}
        </PanelCard>

        <PanelCard title={tx('Filodaki araçlarım')} action={<Link to={ROUTES.OWNER_APPLICATIONS} className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">{tx('Başvurular')} <ArrowRight size={14} aria-hidden="true" /></Link>}>
          {vehicles.isLoading ? <div className="p-5"><Skeleton className="h-28" /></div> : vehicles.data?.results.length ? (
            <ul className="divide-y divide-border">
              {vehicles.data.results.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-text">{a.brand} {a.model} <span className="text-sm font-normal text-muted">{a.plate}</span></p>
                    <p className="text-sm text-muted">{a.vehicle?.branch} · {tx(a.vehicle?.status_display)} · {formatPrice(a.daily_price)}{tx('/gün')}</p>
                  </div>
                  <p className="text-sm font-semibold text-success">{formatPrice(a.vehicle?.net_earnings ?? 0)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title={tx('Henüz filoda aracınız yok')} description={tx('Başvurunuz şube tarafından onaylanınca aracınız burada görünür.')} className="m-5 border-0"
              action={<Button as={Link} to={ROUTES.OWNER_NEW_APPLICATION} size="sm">{tx('Araç başvurusu yap')}</Button>} />
          )}
        </PanelCard>
      </div>

      <PanelCard title={tx('Son kiralamalar')} className="mt-6" action={<Link to={ROUTES.OWNER_RENTALS} className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">{tx('Tümü')} <ArrowRight size={14} aria-hidden="true" /></Link>}>
        {rentals.isLoading ? <div className="p-5"><Skeleton className="h-24" /></div> : rentals.data?.results.length ? (
          <ul className="divide-y divide-border">
            {rentals.data.results.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                <div className="min-w-0">
                  <p className="truncate font-medium text-text">{r.vehicle.brand} {r.vehicle.model} <span className="text-sm font-normal text-muted">{r.vehicle.plate}</span></p>
                  <p className="text-sm text-muted">{formatDate(r.start_date)} – {formatDate(r.end_date)} · {r.days} {txCount(r.days, 'gün ·')} {r.pickup_branch}</p>
                </div>
                <div className="flex items-center gap-3">
                  <ReservationStatusBadge status={r.status} />
                  <span className="text-sm font-semibold text-text">{formatPrice(r.owner_earning)}</span>
                </div>
              </li>
            ))}
          </ul>
        ) : <EmptyState title={tx('Henüz kiralama yok')} description={tx('Aracınız kiralandığında kiralamalar ve kazancınız burada listelenir.')} className="m-5 border-0" />}
      </PanelCard>
    </>
  )
}

const APP_TABS = [
  { key: '', label: tx('Tümü') },
  { key: A.PENDING, label: tx('İncelemede') },
  { key: A.APPROVED, label: tx('Onaylandı') },
  { key: A.REJECTED, label: tx('Reddedildi') },
  { key: A.WITHDRAWN, label: tx('Geri çekildi') },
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
      toast.success(tx('Başvurunuz geri çekildi.'))
      setWithdrawing(null)
      queryClient.invalidateQueries({ queryKey: ['owner'] })
    },
    onError: (e) => toast.error(firstErrorMessage(e)),
  })

  return (
    <>
      <Seo title={tx('Başvurularım')} noIndex />
      <PageHeader title={tx('Başvurularım')} description={tx('Aracınızı kiraya vermek için yaptığınız başvurular ve şube değerlendirmeleri.')}
        actions={<Button as={Link} to={ROUTES.OWNER_NEW_APPLICATION} leftIcon={<Plus size={16} />}>{tx('Yeni başvuru')}</Button>} />
      <div className="mb-4"><SegmentTabs label={tx('Başvuru durumu')} tabs={APP_TABS} value={tab.key} onChange={(k) => setParams(k ? { durum: k } : {})} /></div>

      {isError ? <ErrorState error={error} onRetry={refetch} /> : isLoading ? <Skeleton className="h-56" /> : data.results.length ? (
        <div className="space-y-4">
          {data.results.map((app) => (
            <ApplicationCard key={app.id} app={app}
              actions={app.status === A.PENDING ? <Button size="sm" variant="outline" onClick={() => setWithdrawing(app)}>{tx('Başvuruyu geri çek')}</Button> : null} />
          ))}
        </div>
      ) : (
        <EmptyState title={tx('Bu durumda başvuru yok')} description={tx('Aracınızı eklemek için yeni bir başvuru yapabilirsiniz.')}
          action={<Button as={Link} to={ROUTES.OWNER_NEW_APPLICATION} size="sm">{tx('Araç başvurusu yap')}</Button>} />
      )}
      {data && <Pagination page={page} pageCount={pageCountOf(data.count, PAGE_SIZE)} onChange={(p) => setParams({ ...(tab.key && { durum: tab.key }), sayfa: String(p) })} className="mt-6" />}

      <ConfirmDialog open={Boolean(withdrawing)} onClose={() => setWithdrawing(null)} onConfirm={() => withdraw.mutate(withdrawing.id)} loading={withdraw.isPending}
        title={tx('Başvuru geri çekilsin mi?')} description={withdrawing ? tx('{brand} {model} ({plate}) başvurunuz şube incelemesinden çıkarılacak. Daha sonra yeniden başvurabilirsiniz.', { brand: withdrawing.brand, model: withdrawing.model, plate: withdrawing.plate }) : ''}
        confirmLabel={tx('Evet, geri çek')} />
    </>
  )
}

const THIS_YEAR = new Date().getFullYear()
const num = (msg) => z.string().trim().min(1, msg)

const applicationSchema = z.object({
  branch: num(tx('Aracı teslim edeceğiniz şubeyi seçin')),
  category: num(tx('Araç sınıfını seçin')),
  brand: z.string().trim().min(2, tx('Markayı girin')).max(50),
  model: z.string().trim().min(1, tx('Modeli girin')).max(50),
  year: num(tx('Model yılını girin')).refine((v) => Number(v) >= 1990 && Number(v) <= THIS_YEAR + 1, tx('Model yılı 1990 ile {v1} arasında olmalı', { v1: THIS_YEAR + 1 })),
  plate: z.string().trim().regex(/^\d{2}\s?[A-Za-zÇĞİÖŞÜçğıöşü]{1,3}\s?\d{2,4}$/, tx('Plaka biçimi geçersiz (örn. 34 ABC 123)')),
  transmission: num(tx('Vites tipini seçin')),
  fuel: num(tx('Yakıt tipini seçin')),
  body_type: num(tx('Kasa tipini seçin')),
  seats: num(tx('Koltuk sayısını girin')).refine((v) => Number(v) >= 2 && Number(v) <= 9, tx('2 ile 9 arasında olmalı')),
  mileage: num(tx('Kilometreyi girin')).refine((v) => Number(v) >= 0 && Number(v) <= 1000000, tx('Geçerli bir kilometre girin')),
  daily_price: num(tx('Günlük bedeli girin')).refine((v) => Number(v) >= 500 && Number(v) <= 50000, tx('Günlük bedel 500 ₺ ile 50.000 ₺ arasında olmalı')),
  note: z.string().trim().max(1000, tx('En fazla 1000 karakter')),
  photo: z.array(z.instanceof(File)).min(1, tx('Aracınızın bir fotoğrafını ekleyin')),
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
      if (!best) throw new Error(tx('Yakınınızda tanımlı bir şube bulunamadı. Listeden seçebilirsiniz.'))
      setValue('branch', String(best.branch.id), { shouldValidate: true })
      setNearInfo(tx('Size en yakın şube: {name} (yaklaşık {km} km)', { name: best.branch.name, km: Math.round(best.km) }))
    } catch (e) {
      setNearInfo(e.message)
    } finally {
      setLocating(false)
    }
  }

  const onSubmit = async (v) => {
    try {
      await createApplication({ ...v, photo: v.photo[0], plate: v.plate.toLocaleUpperCase('tr-TR') })
      toast.success(tx('Başvurunuz şubeye iletildi. Sonucu bu panelden takip edebilirsiniz.'))
      queryClient.invalidateQueries({ queryKey: ['owner'] })
      navigate(ROUTES.OWNER_APPLICATIONS)
    } catch (error) {
      handleApiError(error, { setError, fields: FORM_FIELDS })
    }
  }

  const branchOptions = branches.map((b) => ({ value: String(b.id), label: `${b.name} · ${b.city}` }))
  const categoryOptions = categories.map((c) => ({ value: String(c.id), label: tx(c.name) }))

  return (
    <>
      <Seo title={tx('Yeni Araç Başvurusu')} noIndex />
      <PageHeader title={tx('Aracımı kiraya vermek istiyorum')} description={tx('Bilgileri doldurun; seçtiğiniz şubenin yetkilisi başvurunuzu inceleyip onaylasın.')} />
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-6 xl:grid-cols-[1fr_20rem]">
        <div className="min-w-0 space-y-6">
          <PanelCard title={tx('1. Şube')}>
            <div className="space-y-3 p-5">
              <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
                <Select label={tx('Aracı teslim edeceğiniz şube')} required placeholder={tx('Şube seçin')} options={branchOptions} {...register('branch')} error={errors.branch?.message} />
                <Button type="button" variant="outline" onClick={findNearest} loading={locating} leftIcon={<LocateFixed size={16} />}>{tx('En yakın şubeyi bul')}</Button>
              </div>
              {nearInfo && <p role="status" className="text-sm text-muted">{nearInfo}</p>}
            </div>
          </PanelCard>

          <PanelCard title={tx('2. Araç bilgileri')}>
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <Input label={tx('Marka')} required placeholder={tx('Örn. Volkswagen')} {...register('brand')} error={errors.brand?.message} />
              <Input label="Model" required placeholder={tx('Örn. Golf')} {...register('model')} error={errors.model?.message} />
              <Input label={tx('Model yılı')} type="number" inputMode="numeric" required placeholder={String(THIS_YEAR - 3)} {...register('year')} error={errors.year?.message} />
              <Input label={tx('Plaka')} required placeholder="34 ABC 123" {...register('plate')} error={errors.plate?.message} />
              <Select label={tx('Araç sınıfı')} required placeholder={tx('Seçin')} options={categoryOptions} {...register('category')} error={errors.category?.message} hint={tx('Fiyat ve sürücü yaşı kuralları sınıfa göre uygulanır')} />
              <Select label={tx('Kasa tipi')} required placeholder={tx('Seçin')} options={BODY_TYPE_OPTIONS} {...register('body_type')} error={errors.body_type?.message} />
              <Select label={tx('Vites')} required placeholder={tx('Seçin')} options={TRANSMISSION_OPTIONS} {...register('transmission')} error={errors.transmission?.message} />
              <Select label={tx('Yakıt')} required placeholder={tx('Seçin')} options={FUEL_OPTIONS} {...register('fuel')} error={errors.fuel?.message} />
              <Input label={tx('Koltuk sayısı')} type="number" inputMode="numeric" min="2" max="9" required {...register('seats')} error={errors.seats?.message} />
              <Input label={tx('Güncel kilometre')} type="number" inputMode="numeric" min="0" required placeholder={tx('Örn. 45000')} {...register('mileage')} error={errors.mileage?.message} />
            </div>
          </PanelCard>

          <PanelCard title={tx('3. Fotoğraf ve not')}>
            <div className="space-y-4 p-5">
              <Controller control={control} name="photo" render={({ field }) => (
                <PhotoPicker label={tx('Aracın fotoğrafı')} required multiple={false} value={field.value} onChange={field.onChange} error={errors.photo?.message}
                  hint={tx('Aracın tamamının göründüğü, gün ışığında çekilmiş bir fotoğraf. Onaylanırsa ilanda bu fotoğraf kullanılır.')} />
              )} />
              <Textarea label={tx('Not')} rows={3} placeholder={tx('Örn. bakımları yetkili serviste yapıldı, kış lastikleri takılı.')} hint={tx('İsteğe bağlı')} {...register('note')} error={errors.note?.message} />
            </div>
          </PanelCard>
        </div>

        <aside className="space-y-4 xl:sticky xl:top-24 xl:self-start">
          <PanelCard title={tx('4. Fiyat ve kazanç')}>
            <div className="space-y-4 p-5">
              <Input label={tx('Günlük kiralama bedeli (₺)')} type="number" inputMode="decimal" min="500" step="50" required placeholder={tx('Örn. 1800')} {...register('daily_price')} error={errors.daily_price?.message} />
              <dl className="space-y-2 border-t border-border pt-3 text-sm">
                <div className="flex justify-between"><dt className="text-muted">{tx('Günlük bedel')}</dt><dd className="text-text">{formatPrice(price)}</dd></div>
                <div className="flex justify-between"><dt className="text-muted">{APP_NAME} {tx('komisyonu')} ({formatPercent(rate)})</dt><dd className="text-text">−{formatPrice(fee)}</dd></div>
                <div className="flex justify-between border-t border-border pt-2"><dt className="font-semibold text-text">{tx('Size kalan / gün')}</dt><dd className="font-bold text-primary">{formatPrice(price - fee)}</dd></div>
              </dl>
              <p className="text-xs text-muted">{tx('Haftalık ve aylık fiyatlar filodaki diğer araçlarla aynı kuralla hesaplanır. Komisyon oranı başvuru anında sabitlenir.')}</p>
              <Button type="submit" fullWidth loading={isSubmitting} leftIcon={<Camera size={16} />}>{tx('Başvuruyu gönder')}</Button>
            </div>
          </PanelCard>
        </aside>
      </form>
    </>
  )
}

const RENTAL_TABS = [
  { key: '', label: tx('Tümü') },
  { key: 'approved', label: tx('Yaklaşan') },
  { key: 'delivered', label: tx('Kirada') },
  { key: 'completed', label: tx('Tamamlandı') },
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
    { key: 'vehicle', header: tx('Araç'), render: (r) => <div><p className="font-medium text-text">{r.vehicle.brand} {r.vehicle.model}</p><p className="text-xs text-muted">{r.vehicle.plate}</p></div> },
    { key: 'dates', header: tx('Tarih'), render: (r) => <div><p className="text-text">{formatDate(r.start_date)} – {formatDate(r.end_date)}</p><p className="text-xs text-muted">{r.days} {txCount(r.days, 'gün ·')} {r.pickup_branch}</p></div> },
    {
      key: 'status', header: tx('Durum'), render: (r) => (
        <div className="flex flex-col items-start gap-1">
          <ReservationStatusBadge status={r.status} />
          {r.photos.length > 0 && (
            <button type="button" onClick={() => setViewing(r)} className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
              <Camera size={13} aria-hidden="true" /> {r.photos.length} {tx('fotoğraf')}
            </button>
          )}
        </div>
      ),
    },
    { key: 'fee', header: tx('Kiralama bedeli'), align: 'right', render: (r) => formatPrice(r.rental_fee) },
    { key: 'commission', header: tx('Komisyon'), align: 'right', hideOnMobile: true, render: (r) => <span className="text-muted">−{formatPrice(r.commission)} <span className="text-xs">({formatPercent(r.commission_rate)})</span></span> },
    { key: 'earning', header: tx('Size kalan'), align: 'right', render: (r) => <span className={r.status === 'completed' ? 'font-semibold text-success' : 'font-semibold text-text'}>{formatPrice(r.owner_earning)}</span> },
  ]

  return (
    <>
      <Seo title={tx('Kiralamalar')} noIndex />
      <PageHeader title={tx('Aracımın kiralamaları')} description={tx('Aracınızın kiralamaları, komisyon ve kazancınız. Kiracıların kişisel bilgileri gizlilik gereği gösterilmez.')} />
      <div className="mb-4"><SegmentTabs label={tx('Kiralama durumu')} tabs={RENTAL_TABS} value={tab.key} onChange={(k) => setParams(k ? { durum: k } : {})} /></div>
      <PanelCard>
        <DataTable columns={columns} rows={data?.results ?? []} loading={isLoading} error={isError ? error : null} onRetry={refetch} caption={tx('Kiralamalar')} stackBelow="lg"
          empty={<EmptyState title={tx('Henüz kiralama yok')} description={tx('Aracınız kiralandığında kiralamalar ve kazancınız burada listelenir.')} className="m-5 border-0" />} />
      </PanelCard>
      {data && <Pagination page={page} pageCount={pageCountOf(data.count, 15)} onChange={(p) => setParams({ ...(tab.key && { durum: tab.key }), sayfa: String(p) })} className="mt-6" />}
      <Modal open={Boolean(viewing)} onClose={() => setViewing(null)} size="lg" title={tx('Teslim ve iade fotoğrafları')}
        description={viewing ? `${viewing.vehicle.brand} ${viewing.vehicle.model} · ${formatDate(viewing.start_date)} – ${formatDate(viewing.end_date)}` : ''}>
        {viewing && <PhotoGallery photos={viewing.photos} />}
        {viewing?.damage_note && <p className="mt-4 border-t border-border pt-3 text-sm text-text"><strong>{tx('İade notu:')}</strong> {viewing.damage_note}</p>}
      </Modal>
    </>
  )
}
