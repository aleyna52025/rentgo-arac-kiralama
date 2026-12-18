import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { addDays } from 'date-fns'
import { CalendarCheck, CheckCircle2, Info, LogIn, XCircle } from 'lucide-react'
import { Button, DatePicker, Select, Spinner } from '../ui'
import { useAuth } from '../../hooks/useAuth'
import { useBranches, useExtraServices, useQuote, useVehicleAvailability } from '../../hooks/queries'
import { ROLES, ROUTES, VEHICLE_STATUS } from '../../utils/constants'
import { firstErrorMessage } from '../../utils/errors'
import { formatPrice, fromApiDate, toApiDate, today } from '../../utils/format'
import { tx } from '../../i18n'

const UNIT_LABELS = { daily: tx('günlük'), weekly: tx('haftalık'), monthly: tx('aylık') }

function Banner({ tone, icon: Icon, children }) {
  const tones = {
    success: 'border-success/25 bg-success-soft text-success',
    danger: 'border-danger/25 bg-danger-soft text-danger',
    info: 'border-border bg-surface text-text',
  }
  return (
    <div role="status" className={`flex items-start gap-2.5 rounded-sm border px-3.5 py-3 text-sm font-medium ${tones[tone]}`}>
      <Icon size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
      <div>{children}</div>
    </div>
  )
}

export default function BookingCard({ vehicle, initial = {} }) {
  const { role, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const { data: branches = [] } = useBranches()
  const { data: extras = [] } = useExtraServices()

  const [start, setStart] = useState(() => fromApiDate(initial.start))
  const [end, setEnd] = useState(() => fromApiDate(initial.end))
  const [returnBranch, setReturnBranch] = useState(initial.return_branch ?? String(vehicle.branch.id))
  const [picked, setPicked] = useState([])

  const datesValid = Boolean(start && end && end > start && start >= today())
  const startStr = datesValid ? toApiDate(start) : ''
  const endStr = datesValid ? toApiDate(end) : ''
  const maintenance = vehicle.status === VEHICLE_STATUS.MAINTENANCE

  const availability = useVehicleAvailability(maintenance ? null : vehicle, startStr, endStr)
  const isAvailable = availability.data === true

  const isCustomer = role === ROLES.CUSTOMER
  const quotePayload = useMemo(
    () => datesValid && isAvailable
      ? {
          vehicle: vehicle.id,
          pickup_branch: vehicle.branch.id,
          return_branch: Number(returnBranch),
          start_date: startStr,
          end_date: endStr,
          extras: picked.map((id) => ({ extra_service: id, quantity: 1 })),
        }
      : null,
    [datesValid, isAvailable, vehicle, returnBranch, startStr, endStr, picked],
  )
  const quote = useQuote(quotePayload, isCustomer)

  const toggleExtra = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))

  const tripQuery = useMemo(() => {
    const q = new URLSearchParams({ start: startStr, end: endStr, return_branch: returnBranch })
    if (picked.length) q.set('extras', picked.join(','))
    return `?${q}`
  }, [startStr, endStr, returnBranch, picked])
  const bookingPath = ROUTES.booking(vehicle.id)

  const branchOptions = branches.map((b) => ({ value: String(b.id), label: `${b.name} (${b.city})` }))

  let action
  if (!isAuthenticated) {
    action = (
      <Button as={Link} to={ROUTES.LOGIN} state={{ from: { pathname: bookingPath, search: tripQuery } }} size="lg" fullWidth disabled={!isAvailable} leftIcon={<LogIn size={18} />}>
        {tx('Giriş yap ve rezerve et')}
      </Button>
    )
  } else if (!isCustomer) {
    action = <Banner tone="info" icon={Info}>{tx('Rezervasyon yalnızca müşteri hesaplarıyla yapılabilir.')}</Banner>
  } else {
    action = (
      <Button size="lg" fullWidth disabled={!isAvailable || quote.isError} onClick={() => navigate(`${bookingPath}${tripQuery}`)} leftIcon={<CalendarCheck size={18} />}>
        {tx('Rezerve Et')}
      </Button>
    )
  }

  return (
    <aside id="rezervasyon-karti" aria-label={tx('Rezervasyon')} className="rounded-md border border-border bg-white p-6 shadow-card lg:sticky lg:top-24">
      <p className="text-sm text-muted">{tx('Günlük başlayan fiyatlarla')}</p>
      <p className="mb-5">
        <span className="text-3xl font-bold text-primary">{formatPrice(vehicle.daily_price, { round: true })}</span>
        <span className="text-muted"> {tx('/ gün')}</span>
      </p>

      <div className="space-y-4">
        <DatePicker
          label={tx('Teslim alma tarihi')} value={start} minDate={today()} selectsStart startDate={start} endDate={end}
          onChange={(d) => { setStart(d); if (d && (!end || end <= d)) setEnd(addDays(d, 3)) }}
        />
        <DatePicker
          label={tx('İade tarihi')} value={end} minDate={start ? addDays(start, 1) : addDays(today(), 1)} selectsEnd startDate={start} endDate={end}
          onChange={setEnd}
          error={start && end && end <= start ? tx('İade tarihi teslim tarihinden sonra olmalı') : undefined}
        />
        <Select label={tx('İade şubesi')} options={branchOptions} value={returnBranch} onChange={(e) => setReturnBranch(e.target.value)} />
      </div>

      {extras.length > 0 && (
        <fieldset className="mt-5">
          <legend className="mb-2 text-sm font-semibold text-text">{tx('Ek hizmetler')}</legend>
          <div className="space-y-1.5">
            {extras.map((x) => (
              <label key={x.id} className="flex cursor-pointer items-center justify-between gap-3 rounded-sm border border-border px-3 py-2.5 text-sm hover:bg-surface">
                <span className="flex items-center gap-2.5">
                  <input type="checkbox" checked={picked.includes(x.id)} onChange={() => toggleExtra(x.id)} className="h-4 w-4 rounded accent-primary" />
                  <span className="font-medium text-text">{tx(x.name)}</span>
                </span>
                <span className="text-muted">{formatPrice(x.price_per_day, { round: true })}{tx('/gün')}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div className="mt-5 space-y-3" aria-live="polite">
        {maintenance && <Banner tone="danger" icon={XCircle}>{tx('Bu araç şu anda bakımda; kiralanamaz.')}</Banner>}
        {!maintenance && !datesValid && <Banner tone="info" icon={Info}>{tx('Müsaitlik ve net fiyat için tarihleri seçin.')}</Banner>}
        {datesValid && availability.isFetching && <p className="flex items-center gap-2 text-sm text-muted"><Spinner size={16} /> {tx('Müsaitlik kontrol ediliyor…')}</p>}
        {datesValid && availability.isError && <Banner tone="danger" icon={XCircle}>{tx('Müsaitlik kontrol edilemedi. Lütfen tekrar deneyin.')}</Banner>}
        {datesValid && availability.data === true && <Banner tone="success" icon={CheckCircle2}>{tx('Seçtiğiniz tarihlerde müsait.')}</Banner>}
        {datesValid && availability.data === false && (
          <Banner tone="danger" icon={XCircle}>
            {tx('Bu araç seçtiğiniz tarihlerde dolu.')}{' '}
            <Link className="underline" to={`${ROUTES.VEHICLES}?start=${startStr}&end=${endStr}&category=${vehicle.category.id}`}>{tx('Benzer müsait araçları gör')}</Link>
          </Banner>
        )}

        {isAvailable && isCustomer && quote.isError && <Banner tone="danger" icon={XCircle}>{firstErrorMessage(quote.error)}</Banner>}
        {isAvailable && isCustomer && quote.isFetching && !quote.data && <p className="flex items-center gap-2 text-sm text-muted"><Spinner size={16} /> {tx('Fiyat hesaplanıyor…')}</p>}
        {isAvailable && !isAuthenticated && <Banner tone="info" icon={Info}>{tx('Net fiyatı görmek ve rezervasyon yapmak için giriş yapın.')}</Banner>}
      </div>

      {quote.data && isCustomer && !quote.isError && (
        <dl className="mt-4 space-y-2 rounded-sm bg-surface p-4 text-sm" aria-label={tx('Fiyat özeti')}>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">{quote.data.days} {tx('günlük kiralama')}</p>
          {quote.data.pricing_breakdown.map((p) => (
            <div key={p.unit} className="flex justify-between gap-3">
              <dt className="text-muted">{p.count} × {UNIT_LABELS[p.unit]} {tx('paket')}</dt>
              <dd className="font-medium text-text">{formatPrice(p.subtotal)}</dd>
            </div>
          ))}
          {quote.data.extras.map((x) => (
            <div key={x.extra_service} className="flex justify-between gap-3">
              <dt className="text-muted">{tx(x.name)}</dt>
              <dd className="font-medium text-text">{formatPrice(x.line_total)}</dd>
            </div>
          ))}
          <div className="flex justify-between gap-3 border-t border-border pt-3 text-base">
            <dt className="font-bold text-text">{tx('Toplam')}</dt>
            <dd className="font-bold text-primary">{formatPrice(quote.data.total_price)}</dd>
          </div>
        </dl>
      )}

      <div className="mt-5">{action}</div>
    </aside>
  )
}
