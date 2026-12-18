import { useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { addDays } from 'date-fns'
import { CalendarDays, CheckCircle2, CreditCard, Info, MapPin, Printer, Store, Tag, XCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import { createReservation, payReservation, validateCoupon } from '../../api/reservations'
import StepIndicator from '../../components/booking/StepIndicator'
import {
  Button, Container, DatePicker, EmptyState, ErrorState, Input, PageBanner, Select, Seo, Skeleton, Spinner, VehicleImage,
} from '../../components/ui'
import { useAuth } from '../../hooks/useAuth'
import { useBranches, useExtraServices, useQuote, useVehicle, useVehicleAvailability } from '../../hooks/queries'
import { cn } from '../../utils/cn'
import { PAYMENT_METHOD, ROUTES, VEHICLE_STATUS } from '../../utils/constants'
import { firstErrorMessage, parseApiError } from '../../utils/errors'
import { formatDate, formatPrice, fromApiDate, toApiDate, today } from '../../utils/format'
import { vehiclePhoto } from '../../utils/vehiclePhotos'

const STEPS = ['Tarih ve şube', 'Ek hizmetler', 'Özet', 'Ödeme']
const UNIT_LABELS = { daily: 'günlük', weekly: 'haftalık', monthly: 'aylık' }

function Panel({ title, children, footer }) {
  return (
    <section className="rounded-md border border-border bg-white shadow-card">
      <div className="p-6">
        {title && <h2 className="mb-5 text-lg font-semibold text-text">{title}</h2>}
        {children}
      </div>
      {footer && <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface px-6 py-4">{footer}</div>}
    </section>
  )
}

function Note({ tone = 'info', icon: Icon = Info, children }) {
  const tones = { info: 'border-border bg-surface text-text', success: 'border-success/25 bg-success-soft text-success', danger: 'border-danger/25 bg-danger-soft text-danger' }
  return <div role="status" className={`flex items-start gap-2.5 rounded-sm border px-3.5 py-3 text-sm font-medium ${tones[tone]}`}><Icon size={18} className="mt-0.5 shrink-0" aria-hidden="true" /><div>{children}</div></div>
}

function Summary({ vehicle, start, end, returnBranch, quote }) {
  const q = quote.data
  return (
    <aside aria-label="Rezervasyon özeti" className="rounded-md border border-border bg-white shadow-card lg:sticky lg:top-24">
      <div className="flex gap-3 border-b border-border p-4">
        <div className="w-24 shrink-0 overflow-hidden rounded-sm border border-border"><VehicleImage src={vehiclePhoto(vehicle)} alt="" ratio="aspect-[4/3]" /></div>
        <div className="min-w-0">
          <p className="font-semibold text-text">{vehicle.brand} {vehicle.model}</p>
          <p className="text-xs text-muted">{vehicle.year} · {vehicle.plate}</p>
          <p className="mt-1 text-xs text-muted">{vehicle.category.name}</p>
        </div>
      </div>
      <div className="space-y-2 border-b border-border p-4 text-sm">
        <p className="flex items-center gap-2 text-text"><CalendarDays size={15} className="text-muted" aria-hidden="true" />{start ? formatDate(start) : '—'} – {end ? formatDate(end) : '—'}</p>
        <p className="flex items-start gap-2 text-text"><MapPin size={15} className="mt-0.5 text-muted" aria-hidden="true" /><span>{vehicle.branch.name}{returnBranch && returnBranch.id !== vehicle.branch.id ? ` → ${returnBranch.name}` : ''}</span></p>
      </div>
      <div className="p-4">
        {!q ? (
          <p className="text-sm text-muted">{quote.isFetching ? 'Fiyat hesaplanıyor…' : 'Tarihleri seçince fiyat burada görünür.'}</p>
        ) : (
          <dl className={cn('space-y-1.5 text-sm transition-opacity', quote.isFetching && 'opacity-60')}>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">{q.days} günlük kiralama</p>
            {q.pricing_breakdown.map((p) => (
              <div key={p.unit} className="flex justify-between gap-3"><dt className="text-muted">{p.count} × {UNIT_LABELS[p.unit]} paket</dt><dd className="font-medium text-text">{formatPrice(p.subtotal)}</dd></div>
            ))}
            {q.extras.map((x) => (
              <div key={x.extra_service} className="flex justify-between gap-3"><dt className="text-muted">{x.name}</dt><dd className="font-medium text-text">{formatPrice(x.line_total)}</dd></div>
            ))}
            {Number(q.discount_amount) > 0 && (
              <div className="flex justify-between gap-3 text-success"><dt>İndirim ({q.coupon_code})</dt><dd className="font-medium">−{formatPrice(q.discount_amount)}</dd></div>
            )}
            <div className="flex justify-between gap-3 border-t border-border pt-2.5 text-base"><dt className="font-semibold text-text">Toplam</dt><dd className="font-bold text-primary">{formatPrice(q.total_price)}</dd></div>
          </dl>
        )}
      </div>
    </aside>
  )
}

const cardDigits = (v) => v.replace(/\D/g, '').slice(0, 19)
const groupCard = (v) => cardDigits(v).replace(/(.{4})/g, '$1 ').trim()
const formatExpiry = (v) => {
  const d = v.replace(/\D/g, '').slice(0, 4)
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d
}

export default function Booking() {
  const { aracId } = useParams()
  const [params] = useSearchParams()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const { data: vehicle, isLoading, isError, error, refetch } = useVehicle(aracId)
  const { data: branches = [] } = useBranches()
  const { data: extras = [] } = useExtraServices()

  const [step, setStep] = useState(0)
  const [start, setStart] = useState(() => fromApiDate(params.get('start')))
  const [end, setEnd] = useState(() => fromApiDate(params.get('end')))
  const [returnBranchId, setReturnBranchId] = useState(params.get('return_branch') ?? '')
  const [picked, setPicked] = useState(() => (params.get('extras') ?? '').split(',').filter(Boolean).map(Number))
  const [couponInput, setCouponInput] = useState('')
  const [coupon, setCoupon] = useState(null)
  const [couponError, setCouponError] = useState('')
  const [couponBusy, setCouponBusy] = useState(false)
  const [method, setMethod] = useState(PAYMENT_METHOD.CARD)
  const [card, setCard] = useState({ number: '', expiry: '', cvv: '' })
  const [cardErrors, setCardErrors] = useState({})
  const [accepted, setAccepted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [created, setCreated] = useState(null)
  const [done, setDone] = useState(null)

  const returnBranch = branches.find((b) => String(b.id) === String(returnBranchId || vehicle?.branch.id))
  const datesValid = Boolean(start && end && end > start && start >= today())
  const startStr = datesValid ? toApiDate(start) : ''
  const endStr = datesValid ? toApiDate(end) : ''
  const maintenance = vehicle?.status === VEHICLE_STATUS.MAINTENANCE
  const availability = useVehicleAvailability(maintenance ? null : vehicle, startStr, endStr)
  const available = availability.data === true

  const payload = useMemo(() => (vehicle && datesValid && available ? {
    vehicle: vehicle.id,
    pickup_branch: vehicle.branch.id,
    return_branch: Number(returnBranchId || vehicle.branch.id),
    start_date: startStr,
    end_date: endStr,
    extras: picked.map((id) => ({ extra_service: id, quantity: 1 })),
    ...(coupon && { coupon_code: coupon.code }),
  } : null), [vehicle, datesValid, available, returnBranchId, startStr, endStr, picked, coupon])
  const quote = useQuote(payload, !done)
  const quoteMessage = quote.isError ? firstErrorMessage(quote.error) : ''

  if (isLoading) return <Container className="py-10"><Skeleton className="mb-6 h-24" /><Skeleton className="h-96" /></Container>
  if (isError) {
    return (
      <Container className="py-16">
        <Seo title="Rezervasyon" noIndex />
        {error?.response?.status === 404
          ? <EmptyState title="Araç bulunamadı" action={<Button as={Link} to={ROUTES.VEHICLES}>Araçlara dön</Button>} />
          : <ErrorState error={error} onRetry={refetch} title="Araç yüklenemedi" />}
      </Container>
    )
  }

  const title = `${vehicle.brand} ${vehicle.model}`
  const profileMissing = !user?.birth_date || !user?.license_date
  const toggleExtra = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))
  const go = (n) => { setStep(n); window.scrollTo({ top: 0, behavior: 'smooth' }) }

  const applyCoupon = async () => {
    const code = couponInput.trim().toUpperCase()
    if (!code) return
    setCouponBusy(true)
    setCouponError('')
    try {
      setCoupon(await validateCoupon(code))
      setCouponInput('')
      toast.success('Kupon uygulandı.')
    } catch (e) {
      setCouponError(parseApiError(e).fieldErrors.code?.[0] ?? firstErrorMessage(e))
    } finally {
      setCouponBusy(false)
    }
  }

  const validateCard = () => {
    if (method !== PAYMENT_METHOD.CARD) return true
    const errs = {}
    if (cardDigits(card.number).length < 13) errs.card_number = 'Kart numarasını girin'
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(card.expiry)) errs.card_expiry = 'AA/YY biçiminde girin'
    if (!/^\d{3,4}$/.test(card.cvv)) errs.card_cvv = '3 veya 4 hane'
    setCardErrors(errs)
    return !Object.keys(errs).length
  }

  const complete = async () => {
    if (!validateCard()) return
    setSubmitting(true)
    let reservation = created
    try {
      if (!reservation) {
        reservation = await createReservation(payload)
        setCreated(reservation)
      }
    } catch (e) {
      toast.error(firstErrorMessage(e))
      setSubmitting(false)
      return
    }
    try {
      const payment = await payReservation(reservation.id, method === PAYMENT_METHOD.CARD
        ? { method, card_number: cardDigits(card.number), card_expiry: card.expiry, card_cvv: card.cvv }
        : { method })
      setDone({ reservation, payment })
      queryClient.invalidateQueries({ queryKey: ['my-reservations'] })
      queryClient.invalidateQueries({ queryKey: ['availability'] })
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (e) {
      const parsed = parseApiError(e)
      const fieldMap = { card_number: parsed.fieldErrors.card_number?.[0], card_expiry: parsed.fieldErrors.card_expiry?.[0], card_cvv: parsed.fieldErrors.card_cvv?.[0] }
      if (Object.values(fieldMap).some(Boolean)) setCardErrors(fieldMap)
      else toast.error(parsed.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (done) {
    const { reservation: r, payment: p } = done
    return (
      <>
        <Seo title="Rezervasyon alındı" noIndex />
        <Container className="max-w-3xl py-12">
          <div className="rounded-md border border-border bg-white p-8 text-center shadow-card print:border-0 print:shadow-none">
            <CheckCircle2 size={56} className="mx-auto text-success" aria-hidden="true" />
            <h1 className="mt-4 text-[28px] font-bold text-text">Rezervasyon talebiniz alındı</h1>
            <p className="mt-2 text-muted">Rezervasyon numaranız <strong className="text-text">#{r.id}</strong>. Şube onayladığında durumu Rezervasyonlarım sayfasında “Onaylandı” olarak görürsünüz.</p>
            <dl className="mx-auto mt-6 max-w-md divide-y divide-border rounded-sm border border-border text-left text-sm">
              {[
                ['Araç', `${r.vehicle.brand} ${r.vehicle.model} (${r.vehicle.plate})`],
                ['Tarih', `${formatDate(r.start_date)} – ${formatDate(r.end_date)} (${r.days} gün)`],
                ['Alış / İade', `${r.pickup_branch.name} → ${r.return_branch.name}`],
                ['Durum', 'Beklemede (şube onayı bekleniyor)'],
                ['Ödeme', p.method === PAYMENT_METHOD.CARD ? `Kart •••• ${p.card_last4}` : 'Şubede nakit'],
                ['İşlem no', p.transaction_ref],
                ['Toplam', formatPrice(p.amount)],
              ].map(([k, v]) => <div key={k} className="flex justify-between gap-4 px-4 py-2.5"><dt className="text-muted">{k}</dt><dd className="text-right font-medium text-text">{v}</dd></div>)}
            </dl>
            <div className="mt-8 flex flex-wrap justify-center gap-3 print:hidden">
              <Button as={Link} to={ROUTES.myReservation(r.id)}>Rezervasyonu görüntüle</Button>
              <Button variant="outline" leftIcon={<Printer size={16} />} onClick={() => window.print()}>Yazdır</Button>
              <Button as={Link} to={ROUTES.HOME} variant="ghost">Ana sayfa</Button>
            </div>
          </div>
        </Container>
      </>
    )
  }

  const nextDisabled = [
    !datesValid || !available || maintenance,
    false,
    !payload || quote.isError || !quote.data || profileMissing,
  ][step]

  return (
    <>
      <Seo title={`${title} rezervasyonu`} noIndex />
      <PageBanner
        title="Rezervasyon"
        description={`${title} · ${vehicle.branch.name}`}
        breadcrumbs={[{ label: 'Ana sayfa', to: ROUTES.HOME }, { label: 'Araçlarımız', to: ROUTES.VEHICLES }, { label: title, to: ROUTES.vehicle(vehicle.id) }, { label: 'Rezervasyon' }]}
      >
        <div className="mt-6"><StepIndicator steps={STEPS} current={step} /></div>
      </PageBanner>

      <Container className="py-10">
        <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
          <div className="min-w-0">
            {step === 0 && (
              <Panel title="Tarih ve şube" footer={<><span className="text-sm text-muted">Alış şubesi: <strong className="text-text">{vehicle.branch.name}</strong></span><Button onClick={() => go(1)} disabled={nextDisabled}>Devam et</Button></>}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <DatePicker label="Teslim alma tarihi" required value={start} minDate={today()} selectsStart startDate={start} endDate={end}
                    onChange={(d) => { setStart(d); if (d && (!end || end <= d)) setEnd(addDays(d, 3)) }} />
                  <DatePicker label="İade tarihi" required value={end} minDate={start ? addDays(start, 1) : addDays(today(), 1)} selectsEnd startDate={start} endDate={end} onChange={setEnd}
                    error={start && end && end <= start ? 'İade tarihi teslim tarihinden sonra olmalı' : undefined} />
                  <Select label="İade şubesi" className="sm:col-span-2" value={String(returnBranchId || vehicle.branch.id)} onChange={(e) => setReturnBranchId(e.target.value)}
                    options={branches.map((b) => ({ value: String(b.id), label: `${b.name} (${b.city})` }))} />
                </div>
                <div className="mt-5" aria-live="polite">
                  {maintenance && <Note tone="danger" icon={XCircle}>Bu araç şu anda bakımda; kiralanamaz.</Note>}
                  {!maintenance && !datesValid && <Note>Müsaitlik ve fiyat için tarihleri seçin.</Note>}
                  {datesValid && availability.isFetching && <p className="flex items-center gap-2 text-sm text-muted"><Spinner size={16} /> Müsaitlik kontrol ediliyor…</p>}
                  {datesValid && availability.data === true && <Note tone="success" icon={CheckCircle2}>Araç seçtiğiniz tarihlerde müsait.</Note>}
                  {datesValid && availability.data === false && (
                    <Note tone="danger" icon={XCircle}>Bu araç seçtiğiniz tarihlerde dolu. <Link className="underline" to={`${ROUTES.VEHICLES}?start=${startStr}&end=${endStr}&category=${vehicle.category.id}`}>Benzer müsait araçlar</Link></Note>
                  )}
                </div>
              </Panel>
            )}

            {step === 1 && (
              <Panel title="Ek hizmetler" footer={<><Button variant="ghost" onClick={() => go(0)}>Geri</Button><Button onClick={() => go(2)}>Devam et</Button></>}>
                {extras.length === 0 ? <p className="text-sm text-muted">Şu anda ek hizmet sunulmuyor.</p> : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {extras.map((x) => {
                      const on = picked.includes(x.id)
                      return (
                        <label key={x.id} className={cn('flex cursor-pointer items-start gap-3 rounded-sm border p-4 transition-colors', on ? 'border-primary bg-primary-soft' : 'border-border hover:bg-surface')}>
                          <input type="checkbox" checked={on} onChange={() => toggleExtra(x.id)} className="mt-0.5 h-4 w-4 accent-primary" />
                          <span className="min-w-0 flex-1">
                            <span className="flex justify-between gap-2"><span className="font-semibold text-text">{x.name}</span><span className="text-sm font-medium text-text">{formatPrice(x.price_per_day, { round: true })}/gün</span></span>
                            {x.description && <span className="mt-0.5 block text-sm text-muted">{x.description}</span>}
                          </span>
                        </label>
                      )
                    })}
                  </div>
                )}
              </Panel>
            )}

            {step === 2 && (
              <div className="space-y-6">
                <Panel title="Sürücü bilgileri">
                  <dl className="grid gap-3 text-sm sm:grid-cols-2">
                    <div><dt className="text-muted">Ad soyad</dt><dd className="font-medium text-text">{user.first_name} {user.last_name}</dd></div>
                    <div><dt className="text-muted">E-posta</dt><dd className="font-medium text-text">{user.email}</dd></div>
                    <div><dt className="text-muted">Doğum tarihi</dt><dd className="font-medium text-text">{formatDate(user.birth_date)}</dd></div>
                    <div><dt className="text-muted">Ehliyet alım tarihi</dt><dd className="font-medium text-text">{formatDate(user.license_date)}</dd></div>
                  </dl>
                  <p className="mt-4 text-sm text-muted">{vehicle.category.name} için en az {vehicle.category.min_age} yaş{vehicle.category.min_license_years > 0 ? ` ve ${vehicle.category.min_license_years} yıllık ehliyet` : ''} gerekir; kiralama başlangıç tarihine göre denetlenir.</p>
                  {profileMissing && <div className="mt-4"><Note tone="danger" icon={XCircle}>Doğum ve ehliyet tarihiniz eksik. <Link to={ROUTES.PROFILE} className="underline">Profilinizi tamamlayın</Link>.</Note></div>}
                </Panel>
                <Panel title="Kupon kodu">
                  {coupon ? (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="flex items-center gap-2 text-sm text-text"><Tag size={16} className="text-success" aria-hidden="true" /><span className="font-mono font-semibold">{coupon.code}</span> uygulandı ({coupon.discount_type === 'percent' ? `%${Number(coupon.value)}` : formatPrice(coupon.value)} indirim)</p>
                      <Button size="sm" variant="ghost" onClick={() => setCoupon(null)}>Kaldır</Button>
                    </div>
                  ) : (
                    <form className="flex flex-wrap items-start gap-2" onSubmit={(e) => { e.preventDefault(); applyCoupon() }}>
                      <Input aria-label="Kupon kodu" placeholder="Örn. HOSGELDIN10" value={couponInput} onChange={(e) => setCouponInput(e.target.value)} error={couponError} className="max-w-xs" />
                      <Button type="submit" variant="outline" loading={couponBusy}>Uygula</Button>
                    </form>
                  )}
                </Panel>
                {quoteMessage && <Note tone="danger" icon={XCircle}>{quoteMessage}</Note>}
                <div className="flex justify-between gap-3">
                  <Button variant="ghost" onClick={() => go(1)}>Geri</Button>
                  <Button onClick={() => go(3)} disabled={nextDisabled}>Ödemeye geç</Button>
                </div>
              </div>
            )}

            {step === 3 && (
              <Panel title="Ödeme" footer={<>
                <Button variant="ghost" onClick={() => go(2)} disabled={submitting || Boolean(created)}>Geri</Button>
                <Button size="lg" onClick={complete} loading={submitting} disabled={!accepted || !quote.data}>
                  {created ? 'Ödemeyi tekrar dene' : `Rezervasyonu tamamla · ${quote.data ? formatPrice(quote.data.total_price) : ''}`}
                </Button>
              </>}>
                <fieldset>
                  <legend className="sr-only">Ödeme yöntemi</legend>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {[{ v: PAYMENT_METHOD.CARD, label: 'Kredi / Banka Kartı', icon: CreditCard, hint: 'Visa, Mastercard, Troy' }, { v: PAYMENT_METHOD.CASH, label: 'Şubede nakit', icon: Store, hint: 'Teslimde şubede ödenir' }].map(({ v, label, icon: Icon, hint }) => (
                      <label key={v} className={cn('flex cursor-pointer items-center gap-3 rounded-sm border p-4', method === v ? 'border-primary bg-primary-soft' : 'border-border hover:bg-surface')}>
                        <input type="radio" name="method" value={v} checked={method === v} onChange={() => setMethod(v)} className="h-4 w-4 accent-primary" />
                        <Icon size={20} className="text-muted" aria-hidden="true" />
                        <span><span className="block font-semibold text-text">{label}</span><span className="text-xs text-muted">{hint}</span></span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                {method === PAYMENT_METHOD.CARD && (
                  <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_8rem_6rem]">
                    <Input label="Kart numarası" inputMode="numeric" autoComplete="cc-number" placeholder="4242 4242 4242 4242" value={card.number}
                      onChange={(e) => setCard((c) => ({ ...c, number: groupCard(e.target.value) }))} error={cardErrors.card_number} required />
                    <Input label="Son kullanma" inputMode="numeric" autoComplete="cc-exp" placeholder="AA/YY" value={card.expiry}
                      onChange={(e) => setCard((c) => ({ ...c, expiry: formatExpiry(e.target.value) }))} error={cardErrors.card_expiry} required />
                    <Input label="CVV" inputMode="numeric" autoComplete="cc-csc" placeholder="123" value={card.cvv} maxLength={4}
                      onChange={(e) => setCard((c) => ({ ...c, cvv: e.target.value.replace(/\D/g, '').slice(0, 4) }))} error={cardErrors.card_cvv} required />
                    <p className="text-xs text-muted sm:col-span-3">Kart numaranız ve güvenlik kodunuz saklanmaz.</p>
                  </div>
                )}
                {created && <div className="mt-5"><Note tone="danger" icon={XCircle}>Rezervasyon #{created.id} oluşturuldu ancak ödeme alınamadı. Kart bilgilerini kontrol edip tekrar deneyin veya şubede nakit ödemeyi seçin.</Note></div>}
                <label className="mt-6 flex cursor-pointer items-start gap-3 text-sm text-text">
                  <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-primary" />
                  <span><Link to={ROUTES.TERMS} target="_blank" className="font-semibold text-primary underline">Kiralama Koşulları</Link>'nı okudum ve kabul ediyorum.</span>
                </label>
              </Panel>
            )}
          </div>

          <Summary vehicle={vehicle} start={start} end={end} returnBranch={returnBranch} quote={quote} />
        </div>
      </Container>
    </>
  )
}
