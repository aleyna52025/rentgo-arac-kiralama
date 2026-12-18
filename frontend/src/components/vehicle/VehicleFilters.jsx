import { RotateCcw } from 'lucide-react'
import { Button } from '../ui'
import PriceRangeSlider from '../ui/PriceRangeSlider'
import { BODY_TYPE_LABELS, FUEL_LABELS, TRANSMISSION_LABELS, toOptions } from '../../utils/constants'
import { PRICE_MAX, PRICE_MIN, SORT_OPTIONS, activeFilterCount } from '../../utils/vehicleFilters'
import { tx } from '../../i18n'

function Group({ title, children }) {
  return (
    <fieldset className="border-b border-border py-5 first:pt-0 last:border-0">
      <legend className="mb-3 text-sm font-semibold text-text">{title}</legend>
      {children}
    </fieldset>
  )
}

function RadioGroup({ name, value, options, onChange, allLabel = tx('Tümü') }) {
  const items = [{ value: '', label: allLabel }, ...options]
  return (
    <div className="flex flex-col gap-1.5">
      {items.map((o) => (
        <label key={o.value} className="flex cursor-pointer items-center gap-2.5 rounded-sm px-2 py-1.5 text-sm text-text hover:bg-surface">
          <input
            type="radio"
            name={name}
            value={o.value}
            checked={(value ?? '') === o.value}
            onChange={() => onChange(o.value)}
            className="h-4 w-4 accent-primary"
          />
          {o.label}
        </label>
      ))}
    </div>
  )
}

export default function VehicleFilters({ filters, categories = [], onChange, onClear }) {
  const count = activeFilterCount(filters)
  const priceValue = {
    min: filters.min_price ? Number(filters.min_price) : PRICE_MIN,
    max: filters.max_price ? Number(filters.max_price) : PRICE_MAX,
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-text">{tx('Filtreler')}{count > 0 && <span className="ml-2 rounded-sm bg-primary px-2 py-0.5 text-xs text-white">{count}</span>}</h2>
        {count > 0 && (
          <Button variant="ghost" size="sm" onClick={onClear} leftIcon={<RotateCcw size={14} />}>{tx('Temizle')}</Button>
        )}
      </div>

      <Group title={tx('Sıralama')}>
        <label className="sr-only" htmlFor="sort-select">{tx('Sıralama')}</label>
        <select
          id="sort-select"
          value={filters.ordering ?? ''}
          onChange={(e) => onChange({ ordering: e.target.value })}
          className="h-10 w-full rounded-sm border border-border bg-white px-3 text-sm text-text focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
        >
          {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </Group>

      <Group title={tx('Kategori')}>
        <RadioGroup name="category" value={filters.category} onChange={(v) => onChange({ category: v })}
          options={categories.map((c) => ({ value: String(c.id), label: tx(c.name) }))} />
      </Group>

      <Group title={tx('Fiyat aralığı')}>
        <PriceRangeSlider
          value={priceValue}
          onCommit={({ min, max }) => onChange({ min_price: min > PRICE_MIN ? min : '', max_price: max < PRICE_MAX ? max : '' })}
        />
      </Group>

      <Group title={tx('Gövde tipi')}>
        <RadioGroup name="body_type" value={filters.body_type} onChange={(v) => onChange({ body_type: v })} options={toOptions(BODY_TYPE_LABELS)} />
      </Group>

      <Group title={tx('Vites')}>
        <RadioGroup name="transmission" value={filters.transmission} onChange={(v) => onChange({ transmission: v })} options={toOptions(TRANSMISSION_LABELS)} />
      </Group>

      <Group title={tx('Yakıt')}>
        <RadioGroup name="fuel" value={filters.fuel} onChange={(v) => onChange({ fuel: v })} options={toOptions(FUEL_LABELS)} />
      </Group>

      <Group title={tx('Koltuk sayısı')}>
        <RadioGroup name="min_seats" value={filters.min_seats} onChange={(v) => onChange({ min_seats: v })} allLabel={tx('Fark etmez')}
          options={[{ value: '5', label: tx('5 ve üzeri') }, { value: '7', label: tx('7 ve üzeri') }]} />
      </Group>
    </div>
  )
}
