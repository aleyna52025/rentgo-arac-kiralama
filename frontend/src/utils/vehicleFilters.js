import { tx } from '../i18n'

export const FILTER_KEYS = [
  'age', 'category', 'body_type', 'transmission', 'fuel', 'min_price', 'max_price', 'min_seats', 'ordering', 'search',
  'start', 'end', 'pickup_branch', 'return_branch', 'page',
]

export const TRIP_KEYS = ['start', 'end', 'pickup_branch', 'return_branch', 'age']

export const PRICE_MIN = 0
export const PRICE_MAX = 7000
export const PRICE_STEP = 100

export const SORT_OPTIONS = [
  { value: '', label: tx('Önerilen') },
  { value: 'daily_price', label: tx('Fiyat: düşükten yükseğe') },
  { value: '-daily_price', label: tx('Fiyat: yüksekten düşüğe') },
  { value: '-year', label: tx('Model yılı: yeniden eskiye') },
  { value: 'brand', label: tx('Marka: A-Z') },
]

export function parseFilters(searchParams) {
  const filters = {}
  for (const key of FILTER_KEYS) {
    const value = searchParams.get(key)
    if (value) filters[key] = value
  }
  return filters
}

export function toSearchParams(filters) {
  const params = new URLSearchParams()
  for (const key of FILTER_KEYS) {
    const value = filters[key]
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value))
  }
  return params
}

export function activeFilterCount(filters) {
  return ['category', 'body_type', 'transmission', 'fuel', 'min_price', 'max_price', 'min_seats'].filter((k) => filters[k]).length
}

export const hasTripDates = (filters) => Boolean(filters.start && filters.end)

export function tripQuery(filters) {
  const params = new URLSearchParams()
  for (const key of TRIP_KEYS) if (filters[key]) params.set(key, filters[key])
  const q = params.toString()
  return q ? `?${q}` : ''
}

export function toApiParams(filters, pageSize) {
  const { return_branch: _returnBranch, age: _age, ...rest } = filters
  const params = { ...rest, page_size: pageSize }
  if (!hasTripDates(filters)) {
    delete params.start
    delete params.end
    delete params.pickup_branch
    if (filters.pickup_branch) params.branch = filters.pickup_branch
  }
  return params
}
