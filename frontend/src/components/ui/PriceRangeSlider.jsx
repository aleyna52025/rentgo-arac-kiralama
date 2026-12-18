import { useId, useState } from 'react'
import { formatPrice } from '../../utils/format'
import { PRICE_MAX, PRICE_MIN, PRICE_STEP } from '../../utils/vehicleFilters'
import { tx } from '../../i18n'

export default function PriceRangeSlider({ value, onCommit }) {
  const id = useId()
  const [draft, setDraft] = useState(null)
  const current = draft ?? value
  const span = PRICE_MAX - PRICE_MIN
  const left = ((current.min - PRICE_MIN) / span) * 100
  const right = 100 - ((current.max - PRICE_MIN) / span) * 100

  const commit = () => {
    if (draft) onCommit(draft)
    setDraft(null)
  }

  const input = 'pointer-events-none absolute inset-0 h-6 w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:shadow-md [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-primary'

  return (
    <div>
      <div className="mb-4 flex items-center justify-between text-sm font-semibold text-text">
        <span>{formatPrice(current.min, { round: true })}</span>
        <span>{current.max >= PRICE_MAX ? `${formatPrice(PRICE_MAX, { round: true })}+` : formatPrice(current.max, { round: true })}</span>
      </div>
      <div className="relative h-6">
        <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-sm bg-surface-alt" />
        <div className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-sm bg-primary" style={{ left: `${left}%`, right: `${right}%` }} />
        <input
          type="range"
          aria-label={tx('En düşük günlük fiyat')}
          id={`${id}-min`}
          min={PRICE_MIN}
          max={PRICE_MAX}
          step={PRICE_STEP}
          value={current.min}
          onChange={(e) => setDraft({ ...current, min: Math.min(Number(e.target.value), current.max - PRICE_STEP) })}
          onPointerUp={commit}
          onKeyUp={commit}
          onBlur={commit}
          className={input}
        />
        <input
          type="range"
          aria-label={tx('En yüksek günlük fiyat')}
          id={`${id}-max`}
          min={PRICE_MIN}
          max={PRICE_MAX}
          step={PRICE_STEP}
          value={current.max}
          onChange={(e) => setDraft({ ...current, max: Math.max(Number(e.target.value), current.min + PRICE_STEP) })}
          onPointerUp={commit}
          onKeyUp={commit}
          onBlur={commit}
          className={input}
        />
      </div>
      <p className="mt-2 text-xs text-muted">{tx('Günlük kira bedeli')}</p>
    </div>
  )
}
