import { format, parse, isValid, startOfDay } from 'date-fns'
import { enGB, tr } from 'date-fns/locale'
import { isEnglish } from '../i18n'

const locale = isEnglish ? 'en-GB' : 'tr-TR'

const currency = new Intl.NumberFormat(locale, { style: 'currency', currency: 'TRY', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 2 })
const currencyRound = new Intl.NumberFormat(locale, { style: 'currency', currency: 'TRY', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 })

export function formatPrice(value, { round = false } = {}) {
  const n = Number(value)
  if (value === null || value === undefined || value === '' || Number.isNaN(n)) return '-'
  return (round ? currencyRound : currency).format(n)
}

export const formatPercent = (value) => (isEnglish ? `${Number(value)}%` : `%${Number(value)}`)

export function fromApiDate(value) {
  if (!value) return null
  if (value instanceof Date) return value
  const d = String(value).length <= 10 ? parse(value, 'yyyy-MM-dd', new Date()) : new Date(value)
  return isValid(d) ? d : null
}

export function toApiDate(date) {
  return date && isValid(date) ? format(date, 'yyyy-MM-dd') : ''
}

export function formatDate(value, pattern = 'd MMM yyyy') {
  const d = fromApiDate(value)
  return d ? format(d, pattern, { locale: isEnglish ? enGB : tr }) : '-'
}

export function formatDateTime(value) {
  return formatDate(value, 'd MMM yyyy HH:mm')
}

export const formatKm = (km) => (Number.isFinite(Number(km)) ? `${new Intl.NumberFormat(locale).format(Number(km))} km` : '-')

export const today = () => startOfDay(new Date())

export function initials(firstName = '', lastName = '') {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || '?'
}

export const fullName = (user) => [user?.first_name, user?.last_name].filter(Boolean).join(' ') || user?.email || ''

export function cleanParams(params) {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined),
  )
}
