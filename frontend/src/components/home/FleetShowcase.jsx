import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, animate, motion, useInView, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform } from 'framer-motion'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Button } from '../ui'
import { useVehicleList } from '../../hooks/queries'
import { cn } from '../../utils/cn'
import { FUEL_LABELS, ROUTES, TRANSMISSION_LABELS } from '../../utils/constants'
import { fleetShowcaseItems } from '../../utils/fleetCutouts'
import { formatKm, formatPrice } from '../../utils/format'
import { EASE } from '../../styles/motion'
import { tx } from '../../i18n'

const AUTOPLAY_MS = 3800
const mod = (v, n) => ((v % n) + n) % n
const wrap = (v, n) => mod(v + n / 2, n) - n / 2

function useWidth(ref, ready) {
  const [width, setWidth] = useState(1100)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const update = () => setWidth(el.clientWidth || 1100)
    update()
    if (typeof ResizeObserver === 'undefined') return undefined
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref, ready])
  return width
}

function CarSlide({ item, index, count, progress, slot, carW, active }) {
  const offset = useTransform(progress, (p) => wrap(index - p, count))
  const x = useTransform(offset, (o) => o * slot)
  const scale = useTransform(offset, [-2, -1, 0, 1, 2], [0.45, 0.6, 1, 0.6, 0.45], { clamp: true })
  const opacity = useTransform(offset, [-2, -1.4, -1, 0, 1, 1.4, 2], [0, 0.2, 0.55, 1, 0.55, 0.2, 0], { clamp: true })
  const zIndex = useTransform(offset, (o) => 20 - Math.round(Math.abs(o) * 4))
  const imgX = useTransform(offset, (o) => o * -56)
  const { vehicle, src } = item

  return (
    <motion.div
      className="absolute bottom-[58px] left-1/2"
      style={{ x, scale, opacity, zIndex, width: carW, marginLeft: -carW / 2, transformOrigin: '50% 100%' }}
      role="group"
      aria-roledescription={tx('slayt')}
      aria-label={`${index + 1} / ${count}`}
      aria-hidden={!active}
    >
      <motion.img
        src={src}
        alt={active ? `${vehicle.brand} ${vehicle.model}` : ''}
        width="900"
        height="400"
        draggable={false}
        style={{ x: imgX }}
        className="pointer-events-none block h-auto w-full select-none drop-shadow-[0_18px_14px_rgb(16_24_40/0.18)]"
      />
      <span className="pointer-events-none absolute -bottom-1.5 left-[6%] right-[6%] h-3 rounded-[50%] bg-black/25 blur-md" aria-hidden="true" />
    </motion.div>
  )
}

function GiantWord({ text, index, count, progress, slot }) {
  const offset = useTransform(progress, (p) => wrap(index - p, count))
  const x = useTransform(offset, (o) => o * slot * 0.55)
  const opacity = useTransform(offset, [-1, -0.5, 0, 0.5, 1], [0, 0.4, 1, 0.4, 0], { clamp: true })
  return (
    <motion.span
      style={{ x, opacity }}
      className="pointer-events-none absolute inset-x-0 top-[6%] select-none whitespace-nowrap text-center text-[clamp(88px,17vw,230px)] font-extrabold uppercase leading-none tracking-tight text-text/[0.055]"
      aria-hidden="true"
    >
      {text}
    </motion.span>
  )
}

export default function FleetShowcase({ initialIndex = 0 }) {
  const { data } = useVehicleList({}, 100)
  const items = fleetShowcaseItems(data?.results)
  const count = items.length

  const reduced = useReducedMotion()
  const rootRef = useRef(null)
  const stageRef = useRef(null)
  const width = useWidth(stageRef, count > 0)
  const inView = useInView(rootRef, { amount: 0.35, initial: true })

  const progress = useMotionValue(initialIndex)
  const animRef = useRef(null)
  const panBase = useRef(0)
  const [activeState, setActive] = useState(null)
  const active = activeState ?? mod(initialIndex, Math.max(count, 1))
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)

  const narrow = width < 640
  const slot = narrow ? width * 0.7 : Math.min(width * 0.4, 480)
  const carW = narrow ? width * 0.8 : Math.min(slot * 1.05, 500)
  const discD = carW * (narrow ? 0.78 : 0.7)
  const discBottom = Math.max(8, 58 + carW * 0.2 + 22 - discD / 2)

  useMotionValueEvent(progress, 'change', (p) => {
    const idx = mod(Math.round(p), Math.max(count, 1))
    setActive((prev) => (prev === idx ? prev : idx))
  })

  const goTo = useCallback(
    (target) => {
      animRef.current?.stop()
      if (reduced) {
        progress.set(target)
        return
      }
      animRef.current = animate(progress, target, { duration: 0.95, ease: EASE })
    },
    [progress, reduced],
  )
  const next = useCallback(() => goTo(Math.round(progress.get()) + 1), [goTo, progress])
  const prev = useCallback(() => goTo(Math.round(progress.get()) - 1), [goTo, progress])

  const discScale = useTransform(progress, (p) => 1 - Math.abs(p - Math.round(p)) * 0.45)
  const ringScale = useTransform(progress, (p) => 1.16 + Math.abs(p - Math.round(p)) * 0.5)
  const discRotate = useTransform(progress, (p) => p * -24)

  if (count === 0) return null

  const paused = hovered || focused || !inView || reduced
  const current = items[active]
  const v = current.vehicle

  return (
    <section
      ref={rootRef}
      aria-roledescription={tx('karusel')}
      aria-label={tx('Filomuz')}
      className="overflow-hidden bg-surface py-14 md:py-20"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') next()
        if (e.key === 'ArrowLeft') prev()
      }}
    >
      <div className="mx-auto max-w-site px-5 text-center md:px-6">
        <h2 className="text-[28px] font-bold text-text md:text-[32px]">{tx('Filomuzla Tanışın')}</h2>
        <p className="mx-auto mt-2 max-w-2xl text-muted">{tx('Şehir içi ekonomik araçlardan SUV ve üst segmente, her yolculuğa uygun bir araç.')}</p>
      </div>

      <motion.div
        ref={stageRef}
        className="relative mx-auto mt-6 h-[300px] max-w-site cursor-grab select-none active:cursor-grabbing sm:h-[400px] md:h-[420px]"
        style={{ touchAction: 'pan-y' }}
        onPanStart={() => {
          animRef.current?.stop()
          panBase.current = progress.get()
        }}
        onPan={(_, info) => progress.set(panBase.current - info.offset.x / slot)}
        onPanEnd={(_, info) => goTo(Math.round(progress.get() - info.velocity.x / (slot * 5)))}
      >
        {items.map((it, i) => (
          <GiantWord key={`w-${it.vehicle.id}`} text={tx(it.vehicle.category.name)} index={i} count={count} progress={progress} slot={slot} />
        ))}

        <motion.div
          className="pointer-events-none absolute left-1/2 rounded-full bg-primary"
          style={{ width: discD, height: discD, marginLeft: -discD / 2, bottom: discBottom, scale: discScale, rotate: discRotate }}
          aria-hidden="true"
        />
        <motion.div
          className="pointer-events-none absolute left-1/2 rounded-full border border-primary/30"
          style={{ width: discD, height: discD, marginLeft: -discD / 2, bottom: discBottom, scale: ringScale }}
          aria-hidden="true"
        />

        <div className="pointer-events-none absolute inset-x-0 bottom-[58px] h-px bg-border" aria-hidden="true" />

        {items.map((it, i) => (
          <CarSlide key={it.vehicle.id} item={it} index={i} count={count} progress={progress} slot={slot} carW={carW} active={i === active} />
        ))}

        <button
          type="button"
          onClick={prev}
          aria-label={tx('Önceki araç')}
          className="absolute left-3 top-1/2 z-30 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-sm border border-border bg-white text-text transition-colors hover:border-primary hover:text-primary md:flex"
        >
          <ArrowLeft size={20} />
        </button>
        <button
          type="button"
          onClick={next}
          aria-label={tx('Sonraki araç')}
          className="absolute right-3 top-1/2 z-30 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-sm border border-border bg-white text-text transition-colors hover:border-primary hover:text-primary md:flex"
        >
          <ArrowRight size={20} />
        </button>
      </motion.div>

      <div className="mx-auto mt-8 min-h-[188px] max-w-site px-5 text-center md:px-6" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={v.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3, ease: EASE }}
          >
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">{tx(v.category.name)}</p>
            <h3 className="mt-1 text-[28px] font-bold text-text">{v.brand} {v.model}</h3>
            <p className="mt-1.5 text-sm text-muted">
              {v.year} · {TRANSMISSION_LABELS[v.transmission]} · {FUEL_LABELS[v.fuel]} · {v.seats} {tx('Koltuk ·')} {formatKm(v.mileage)}
            </p>
            <p className="mt-3 text-sm text-muted">
              {tx('Günlük')} <span className="text-xl font-bold text-primary">{formatPrice(v.daily_price, { round: true })}</span>
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-4">
              <Button as={Link} to={`${ROUTES.VEHICLES}?category=${v.category.id}`}>{tx('{name} Araçlarını Gör', { name: tx(v.category.name) })}</Button>
              <Link to={ROUTES.vehicle(v.id)} className="text-sm font-semibold text-text underline-offset-4 hover:text-primary hover:underline">{tx('Bu aracı incele')}</Link>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mx-auto mt-4 flex max-w-xs items-center justify-center gap-2 px-5" role="tablist" aria-label={tx('Araç seçimi')}>
        {items.map((it, i) => (
          <button
            key={it.vehicle.id}
            type="button"
            role="tab"
            aria-selected={i === active}
            aria-label={`${it.vehicle.brand} ${it.vehicle.model}`}
            onClick={() => goTo(Math.round(progress.get()) + wrap(i - progress.get(), count))}
            className={cn('relative h-1.5 overflow-hidden rounded-full bg-border transition-all duration-300', i === active ? 'w-12' : 'w-6 hover:bg-[#c3c8cf]')}
          >
            {i === active && (
              <span
                key={`${active}-${paused}`}
                className={cn('absolute inset-0 origin-left bg-primary', !reduced && 'animate-fill-bar')}
                style={{
                  animationDuration: `${AUTOPLAY_MS}ms`,
                  animationPlayState: paused ? 'paused' : 'running',
                  transform: reduced ? 'scaleX(1)' : undefined,
                }}
                onAnimationEnd={() => !paused && next()}
              />
            )}
          </button>
        ))}
      </div>
    </section>
  )
}
