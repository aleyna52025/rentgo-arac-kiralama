import { BRAND } from '../config/brand'
import { tx } from '../i18n'

export const APP_NAME = BRAND.name

export const ROLES = Object.freeze({
  CUSTOMER: 'customer',
  OWNER: 'owner',
  STAFF: 'staff',
  MANAGER: 'manager',
  ADMIN: 'admin',
})

export const ROLE_LABELS = {
  [ROLES.CUSTOMER]: tx('Müşteri'),
  [ROLES.OWNER]: tx('Araç Sahibi'),
  [ROLES.STAFF]: tx('Personel'),
  [ROLES.MANAGER]: tx('Şube Yöneticisi'),
  [ROLES.ADMIN]: tx('Yönetici'),
}

export const RESERVATION_STATUS = Object.freeze({
  PENDING: 'pending',
  APPROVED: 'approved',
  DELIVERED: 'delivered',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
})

export const RESERVATION_STATUS_LABELS = {
  [RESERVATION_STATUS.PENDING]: tx('Beklemede'),
  [RESERVATION_STATUS.APPROVED]: tx('Onaylandı'),
  [RESERVATION_STATUS.DELIVERED]: tx('Teslim Edildi'),
  [RESERVATION_STATUS.COMPLETED]: tx('Tamamlandı'),
  [RESERVATION_STATUS.CANCELLED]: tx('İptal'),
}

export const RESERVATION_STATUS_TONES = {
  [RESERVATION_STATUS.PENDING]: 'warning',
  [RESERVATION_STATUS.APPROVED]: 'info',
  [RESERVATION_STATUS.DELIVERED]: 'accent',
  [RESERVATION_STATUS.COMPLETED]: 'success',
  [RESERVATION_STATUS.CANCELLED]: 'danger',
}

export const VEHICLE_STATUS = Object.freeze({
  AVAILABLE: 'available',
  RENTED: 'rented',
  MAINTENANCE: 'maintenance',
})

export const VEHICLE_STATUS_LABELS = {
  [VEHICLE_STATUS.AVAILABLE]: tx('Müsait'),
  [VEHICLE_STATUS.RENTED]: tx('Kirada'),
  [VEHICLE_STATUS.MAINTENANCE]: tx('Bakımda'),
}

export const VEHICLE_STATUS_TONES = {
  [VEHICLE_STATUS.AVAILABLE]: 'success',
  [VEHICLE_STATUS.RENTED]: 'accent',
  [VEHICLE_STATUS.MAINTENANCE]: 'danger',
}

export const TRANSMISSION_LABELS = { manual: tx('Manuel'), automatic: tx('Otomatik') }
export const FUEL_LABELS = { petrol: tx('Benzin'), diesel: tx('Dizel'), hybrid: tx('Hibrit'), electric: tx('Elektrik'), lpg: 'LPG' }
export const BODY_TYPE_LABELS = {
  sedan: 'Sedan',
  hatchback: 'Hatchback',
  suv: 'SUV',
  station: 'Station Wagon',
  van: 'Minivan',
  coupe: 'Coupe',
}

export const PAYMENT_METHOD = Object.freeze({ CARD: 'card', CASH: 'cash' })
export const PAYMENT_METHOD_LABELS = { card: tx('Kredi / Banka Kartı'), cash: tx('Şubede Nakit') }

export const DISCOUNT_TYPE_LABELS = { percent: tx('Yüzde'), fixed: tx('Sabit tutar') }

export const toOptions = (labels) => Object.entries(labels).map(([value, label]) => ({ value, label }))

export const STORAGE_KEYS = Object.freeze({
  REFRESH_TOKEN: 'rotacar.refresh',
})

export const ROUTES = Object.freeze({
  HOME: '/',
  VEHICLES: '/araclar',
  vehicle: (id) => `/araclar/${id}`,
  LOGIN: '/giris',
  LOGIN_CODE: '/giris/kod',
  REGISTER: '/kayit',
  VERIFY_EMAIL: '/eposta-dogrula',
  FORGOT_PASSWORD: '/sifremi-unuttum',
  ABOUT: '/hakkimizda',
  CONTACT: '/iletisim',
  FAQ: '/sss',
  TERMS: '/kiralama-kosullari',
  KVKK: '/kvkk',
  PRIVACY: '/gizlilik',
  booking: (vehicleId) => `/rezervasyon/${vehicleId}`,
  MY_RESERVATIONS: '/hesabim/rezervasyonlarim',
  myReservation: (id) => `/hesabim/rezervasyonlar/${id}`,
  PROFILE: '/hesabim/profil',
  STAFF: '/personel',
  STAFF_PENDING: '/personel/bekleyenler',
  STAFF_OPERATIONS: '/personel/islemler',
  MANAGER: '/sube',
  MANAGER_RESERVATIONS: '/sube/rezervasyonlar',
  MANAGER_MESSAGES: '/sube/mesajlar',
  MANAGER_APPLICATIONS: '/sube/arac-basvurulari',
  OWNER_PROGRAM: '/aracini-kiraya-ver',
  OWNER: '/arac-sahibi',
  OWNER_APPLICATIONS: '/arac-sahibi/basvurular',
  OWNER_NEW_APPLICATION: '/arac-sahibi/basvurular/yeni',
  OWNER_RENTALS: '/arac-sahibi/kiralamalar',
  ADMIN: '/yonetim',
  ADMIN_VEHICLES: '/yonetim/araclar',
  ADMIN_CATEGORIES: '/yonetim/kategoriler',
  ADMIN_BRANCHES: '/yonetim/subeler',
  ADMIN_EXTRAS: '/yonetim/ek-hizmetler',
  ADMIN_COUPONS: '/yonetim/kuponlar',
  ADMIN_RESERVATIONS: '/yonetim/rezervasyonlar',
  ADMIN_USERS: '/yonetim/kullanicilar',
  ADMIN_REVIEWS: '/yonetim/yorumlar',
  ADMIN_MESSAGES: '/yonetim/mesajlar',
  FORBIDDEN: '/403',
})

export const homeForRole = (role) => {
  if (role === ROLES.ADMIN) return ROUTES.ADMIN
  if (role === ROLES.STAFF) return ROUTES.STAFF
  if (role === ROLES.MANAGER) return ROUTES.MANAGER
  if (role === ROLES.OWNER) return ROUTES.OWNER
  return ROUTES.HOME
}

export const verifyEmailPath = (email) => `${ROUTES.VERIFY_EMAIL}?email=${encodeURIComponent(email)}`

export const PAGE_SIZE = 12

export const DRIVER_AGE_OPTIONS = [
  { value: '18', label: tx('18 - 20 yaş') },
  { value: '21', label: tx('21 - 24 yaş') },
  { value: '25', label: tx('25 - 29 yaş') },
  { value: '30', label: tx('30 - 65 yaş') },
]

export const APPLICATION_STATUS = Object.freeze({
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  WITHDRAWN: 'withdrawn',
})

export const APPLICATION_STATUS_LABELS = {
  [APPLICATION_STATUS.PENDING]: tx('İncelemede'),
  [APPLICATION_STATUS.APPROVED]: tx('Onaylandı'),
  [APPLICATION_STATUS.REJECTED]: tx('Reddedildi'),
  [APPLICATION_STATUS.WITHDRAWN]: tx('Geri çekildi'),
}

export const APPLICATION_STATUS_TONES = {
  [APPLICATION_STATUS.PENDING]: 'warning',
  [APPLICATION_STATUS.APPROVED]: 'success',
  [APPLICATION_STATUS.REJECTED]: 'danger',
  [APPLICATION_STATUS.WITHDRAWN]: 'neutral',
}

export const TRANSMISSION_OPTIONS = toOptions(TRANSMISSION_LABELS)
export const FUEL_OPTIONS = toOptions(FUEL_LABELS)
export const BODY_TYPE_OPTIONS = toOptions(BODY_TYPE_LABELS)

export const MAX_PHOTOS = 8
export const MAX_PHOTO_MB = 5
