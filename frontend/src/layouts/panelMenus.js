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

export const STAFF_MENU = [
  { to: ROUTES.STAFF, label: 'Günlük Özet', icon: Gauge, end: true },
  { to: ROUTES.STAFF_PENDING, label: 'Bekleyen Talepler', icon: Inbox },
  { to: ROUTES.STAFF_OPERATIONS, label: 'Teslim ve İade', icon: ClipboardCheck },
]

export const MANAGER_MENU = [
  { to: ROUTES.MANAGER, label: 'Şube Özeti', icon: Gauge, end: true },
  { to: ROUTES.MANAGER_RESERVATIONS, label: 'Rezervasyonlar', icon: CalendarCheck },
  { to: ROUTES.MANAGER_MESSAGES, label: 'Mesajlar', icon: MessageSquare },
  { to: ROUTES.MANAGER_APPLICATIONS, label: 'Araç Başvuruları', icon: CarTaxiFront },
]

export const OWNER_MENU = [
  { to: ROUTES.OWNER, label: 'Kazanç Özeti', icon: Wallet, end: true },
  { to: ROUTES.OWNER_APPLICATIONS, label: 'Başvurularım', icon: ClipboardCheck, end: true },
  { to: ROUTES.OWNER_NEW_APPLICATION, label: 'Yeni Araç Ekle', icon: PackagePlus },
  { to: ROUTES.OWNER_RENTALS, label: 'Kiralamalar', icon: CalendarCheck },
]

export const ADMIN_MENU = [
  { to: ROUTES.ADMIN, label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: ROUTES.ADMIN_VEHICLES, label: 'Araçlar', icon: CarFront },
  { to: ROUTES.ADMIN_CATEGORIES, label: 'Kategoriler', icon: Tag },
  { to: ROUTES.ADMIN_BRANCHES, label: 'Şubeler', icon: Building2 },
  { to: ROUTES.ADMIN_EXTRAS, label: 'Ek Hizmetler', icon: PackagePlus },
  { to: ROUTES.ADMIN_COUPONS, label: 'Kampanyalar', icon: Ticket },
  { to: ROUTES.ADMIN_RESERVATIONS, label: 'Rezervasyonlar', icon: CalendarCheck },
  { to: ROUTES.ADMIN_USERS, label: 'Kullanıcılar', icon: Users },
  { to: ROUTES.ADMIN_REVIEWS, label: 'Yorumlar', icon: Star },
  { to: ROUTES.ADMIN_MESSAGES, label: 'Mesajlar', icon: MessageSquare },
]
