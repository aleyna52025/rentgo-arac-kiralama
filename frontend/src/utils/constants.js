import { BRAND } from '../config/brand'

export const APP_NAME = BRAND.name

export const ROLES = Object.freeze({
  CUSTOMER: 'customer',
  OWNER: 'owner',
  STAFF: 'staff',
  MANAGER: 'manager',
  ADMIN: 'admin',
})

export const ROLE_LABELS = {
  [ROLES.CUSTOMER]: 'Müşteri',
  [ROLES.OWNER]: 'Araç Sahibi',
  [ROLES.STAFF]: 'Personel',
  [ROLES.MANAGER]: 'Şube Yöneticisi',
  [ROLES.ADMIN]: 'Yönetici',
}

export const RESERVATION_STATUS = Object.freeze({
  PENDING: 'pending',
  APPROVED: 'approved',
  DELIVERED: 'delivered',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
})

export const RESERVATION_STATUS_LABELS = {
  [RESERVATION_STATUS.PENDING]: 'Beklemede',
  [RESERVATION_STATUS.APPROVED]: 'Onaylandı',
  [RESERVATION_STATUS.DELIVERED]: 'Teslim Edildi',
  [RESERVATION_STATUS.COMPLETED]: 'Tamamlandı',
  [RESERVATION_STATUS.CANCELLED]: 'İptal',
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
  [VEHICLE_STATUS.AVAILABLE]: 'Müsait',
  [VEHICLE_STATUS.RENTED]: 'Kirada',
  [VEHICLE_STATUS.MAINTENANCE]: 'Bakımda',
}

export const VEHICLE_STATUS_TONES = {
  [VEHICLE_STATUS.AVAILABLE]: 'success',
  [VEHICLE_STATUS.RENTED]: 'accent',
  [VEHICLE_STATUS.MAINTENANCE]: 'danger',
}

export const TRANSMISSION_LABELS = { manual: 'Manuel', automatic: 'Otomatik' }
export const FUEL_LABELS = { petrol: 'Benzin', diesel: 'Dizel', hybrid: 'Hibrit', electric: 'Elektrik', lpg: 'LPG' }
export const BODY_TYPE_LABELS = {
  sedan: 'Sedan',
  hatchback: 'Hatchback',
  suv: 'SUV',
  station: 'Station Wagon',
  van: 'Minivan',
  coupe: 'Coupe',
}

export const PAYMENT_METHOD = Object.freeze({ CARD: 'card', CASH: 'cash' })
export const PAYMENT_METHOD_LABELS = { card: 'Kredi / Banka Kartı', cash: 'Şubede Nakit' }

export const DISCOUNT_TYPE_LABELS = { percent: 'Yüzde', fixed: 'Sabit tutar' }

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
  { value: '18', label: '18 - 20 yaş' },
  { value: '21', label: '21 - 24 yaş' },
  { value: '25', label: '25 - 29 yaş' },
  { value: '30', label: '30 - 65 yaş' },
]

export const APPLICATION_STATUS = Object.freeze({
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  WITHDRAWN: 'withdrawn',
})

export const APPLICATION_STATUS_LABELS = {
  [APPLICATION_STATUS.PENDING]: 'İncelemede',
  [APPLICATION_STATUS.APPROVED]: 'Onaylandı',
  [APPLICATION_STATUS.REJECTED]: 'Reddedildi',
  [APPLICATION_STATUS.WITHDRAWN]: 'Geri çekildi',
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
