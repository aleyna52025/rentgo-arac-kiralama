import { memo } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Car, Fuel, Gauge, MapPin, Settings2, Users } from 'lucide-react'
import { Button, StarRating, VehicleImage } from '../ui'
import { BODY_TYPE_LABELS, FUEL_LABELS, ROUTES, TRANSMISSION_LABELS, VEHICLE_STATUS } from '../../utils/constants'
import { formatKm, formatPrice } from '../../utils/format'
import { vehiclePhoto } from '../../utils/vehiclePhotos'
import { DURATION, EASE } from '../../styles/motion'
import { tx } from '../../i18n'

function Feature({ icon: Icon, children }) {
  return (
    <li className="inline-flex items-center gap-1.5 rounded-sm border border-border px-2.5 py-1 text-[13px] text-text">
      <Icon size={15} strokeWidth={1.6} className="text-muted" aria-hidden="true" />
      {children}
    </li>
  )
}

function VehicleRow({ vehicle, query = '', driverAge }) {
  const title = `${vehicle.brand} ${vehicle.model}`
  const to = `${ROUTES.vehicle(vehicle.id)}${query}`
  const maintenance = vehicle.status === VEHICLE_STATUS.MAINTENANCE
  const tooYoung = driverAge !== undefined && vehicle.category.min_age > driverAge
  const blocked = maintenance || tooYoung

  return (
    <motion.article
      className="group grid overflow-hidden rounded-md border border-border bg-white shadow-card transition-colors duration-200 hover:border-primary md:grid-cols-[280px_1fr_220px]"
      whileHover={{ y: -1 }}
      transition={{ duration: DURATION.fast, ease: EASE }}
    >
      <Link to={to} className="relative block overflow-hidden border-b border-border md:border-b-0 md:border-r" aria-label={tx('{title} detayları', { title })} tabIndex={-1}>
        <VehicleImage
          src={vehiclePhoto(vehicle)}
          alt={`${title}, ${vehicle.year}`}
          ratio="aspect-[4/3] md:h-full md:min-h-[190px]"
          className="[&_img]:transition-transform [&_img]:duration-500 [&_img]:ease-out group-hover:[&_img]:scale-[1.04]"
        />
      </Link>

      <div className="flex min-w-0 flex-col justify-center p-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">{tx(vehicle.category.name)}</p>
        <h3 className="mt-1 text-xl font-semibold text-text">
          <Link to={to} className="hover:text-primary">{title}</Link>
          <span className="ml-2 text-base font-normal text-muted">{vehicle.year}</span>
        </h3>
        <ul className="mt-3 flex flex-wrap gap-2" aria-label={tx('Araç özellikleri')}>
          <Feature icon={Settings2}>{TRANSMISSION_LABELS[vehicle.transmission]}</Feature>
          <Feature icon={Fuel}>{FUEL_LABELS[vehicle.fuel]}</Feature>
          <Feature icon={Users}>{vehicle.seats} {tx('Koltuk')}</Feature>
          <Feature icon={Car}>{BODY_TYPE_LABELS[vehicle.body_type]}</Feature>
          <Feature icon={Gauge}>{formatKm(vehicle.mileage)}</Feature>
        </ul>
        <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted">
          <span className="inline-flex items-center gap-1.5"><MapPin size={14} aria-hidden="true" />{vehicle.branch.name}, {vehicle.branch.city}</span>
          {vehicle.review_count > 0 && <StarRating value={vehicle.avg_rating ?? 0} count={vehicle.review_count} size={13} />}
        </p>
      </div>

      <div className="flex flex-col justify-center gap-3 border-t border-border bg-surface p-5 md:border-l md:border-t-0">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted">{tx('Günlük')}</p>
          <motion.p className="text-[28px] font-bold leading-none text-primary" whileHover={{ y: -1 }} transition={{ duration: DURATION.fast }}>
            {formatPrice(vehicle.daily_price, { round: true })}
          </motion.p>
          <dl className="mt-2 space-y-0.5 text-xs text-muted">
            <div className="flex justify-between gap-3"><dt>{tx('Haftalık')}</dt><dd className="font-medium text-text">{formatPrice(vehicle.weekly_price, { round: true })}</dd></div>
            <div className="flex justify-between gap-3"><dt>{tx('Aylık')}</dt><dd className="font-medium text-text">{formatPrice(vehicle.monthly_price, { round: true })}</dd></div>
          </dl>
        </div>
        {tooYoung && <p className="text-xs font-medium text-warning">{tx('Bu araç için sürücü yaşı en az')} {vehicle.category.min_age} {tx('olmalıdır.')}</p>}
        {maintenance && <p className="text-xs font-medium text-danger">{tx('Şu anda bakımda.')}</p>}
        <Button as={Link} to={to} fullWidth aria-disabled={blocked || undefined}>{tx('Seç')}</Button>
      </div>
    </motion.article>
  )
}

export default memo(VehicleRow)
