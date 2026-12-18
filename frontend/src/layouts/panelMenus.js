import {
  Building2,
  CalendarCheck,
  CarFront,
  CarTaxiFront,
  ClipboardCheck,
  Gauge,
  Inbox,
  LayoutDashboard,
  MessageSquare,
  PackagePlus,
  Star,
  Tag,
  Ticket,
  Users,
  Wallet,
} from 'lucide-react'
import { ROUTES } from '../utils/constants'
import { tx } from '../i18n'

export const STAFF_MENU = [
  { to: ROUTES.STAFF, label: tx('Günlük Özet'), icon: Gauge, end: true },
  { to: ROUTES.STAFF_PENDING, label: tx('Bekleyen Talepler'), icon: Inbox },
  { to: ROUTES.STAFF_OPERATIONS, label: tx('Teslim ve İade'), icon: ClipboardCheck },
]

export const MANAGER_MENU = [
  { to: ROUTES.MANAGER, label: tx('Şube Özeti'), icon: Gauge, end: true },
  { to: ROUTES.MANAGER_RESERVATIONS, label: tx('Rezervasyonlar'), icon: CalendarCheck },
  { to: ROUTES.MANAGER_MESSAGES, label: tx('Mesajlar'), icon: MessageSquare },
  { to: ROUTES.MANAGER_APPLICATIONS, label: tx('Araç Başvuruları'), icon: CarTaxiFront },
]

export const OWNER_MENU = [
  { to: ROUTES.OWNER, label: tx('Kazanç Özeti'), icon: Wallet, end: true },
  { to: ROUTES.OWNER_APPLICATIONS, label: tx('Başvurularım'), icon: ClipboardCheck, end: true },
  { to: ROUTES.OWNER_NEW_APPLICATION, label: tx('Yeni Araç Ekle'), icon: PackagePlus },
  { to: ROUTES.OWNER_RENTALS, label: tx('Kiralamalar'), icon: CalendarCheck },
]

export const ADMIN_MENU = [
  { to: ROUTES.ADMIN, label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: ROUTES.ADMIN_VEHICLES, label: tx('Araçlar'), icon: CarFront },
  { to: ROUTES.ADMIN_CATEGORIES, label: tx('Kategoriler'), icon: Tag },
  { to: ROUTES.ADMIN_BRANCHES, label: tx('Şubeler'), icon: Building2 },
  { to: ROUTES.ADMIN_EXTRAS, label: tx('Ek Hizmetler'), icon: PackagePlus },
  { to: ROUTES.ADMIN_COUPONS, label: tx('Kampanyalar'), icon: Ticket },
  { to: ROUTES.ADMIN_RESERVATIONS, label: tx('Rezervasyonlar'), icon: CalendarCheck },
  { to: ROUTES.ADMIN_USERS, label: tx('Kullanıcılar'), icon: Users },
  { to: ROUTES.ADMIN_REVIEWS, label: tx('Yorumlar'), icon: Star },
  { to: ROUTES.ADMIN_MESSAGES, label: tx('Mesajlar'), icon: MessageSquare },
]
