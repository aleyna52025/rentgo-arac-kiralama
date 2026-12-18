import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { LogOut, Menu, Globe, X } from 'lucide-react'
import toast from 'react-hot-toast'
import LanguageSwitch from '../components/layout/LanguageSwitch'
import Logo from '../components/layout/Logo'
import { useAuth } from '../hooks/useAuth'
import { cn } from '../utils/cn'
import { ROLE_LABELS, ROUTES } from '../utils/constants'
import { fullName } from '../utils/format'
import { ADMIN_MENU, MANAGER_MENU, OWNER_MENU, STAFF_MENU } from './panelMenus'
import { tx } from '../i18n'

const SECTIONS = {
  staff: { title: tx('Personel Paneli'), menu: STAFF_MENU },
  manager: { title: tx('Şube Paneli'), menu: MANAGER_MENU },
  owner: { title: tx('Araç Sahibi Paneli'), menu: OWNER_MENU },
  admin: { title: tx('Yönetim Paneli'), menu: ADMIN_MENU },
}

export default function PanelLayout({ section = 'admin' }) {
  const { title, menu } = SECTIONS[section]
  const { user, role, logout } = useAuth()
  const { pathname } = useLocation()
  const [openAt, setOpenAt] = useState(null)
  const open = openAt === pathname
  const setOpen = (value) => setOpenAt(value ? pathname : null)

  const handleLogout = async () => {
    await logout()
    toast.success(tx('Çıkış yaptınız.'))
  }

  const sidebar = (
    <nav aria-label={title} className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center border-b border-border px-5">
        <Logo />
      </div>
      <p className="px-5 pb-2 pt-5 text-xs font-semibold uppercase tracking-wider text-muted">{title}</p>
      <ul className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
        {menu.map(({ to, label, icon: Icon, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-sm border-l-[3px] px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive ? 'border-primary bg-primary-soft text-primary' : 'border-transparent text-text hover:bg-surface',
                )
              }
            >
              <Icon size={18} aria-hidden="true" />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
      <div className="space-y-1 border-t border-border p-3">
        <Link to={ROUTES.HOME} className="flex items-center gap-3 rounded-sm px-3 py-2.5 text-sm font-medium text-text hover:bg-surface">
          <Globe size={18} aria-hidden="true" /> {tx('Siteye dön')}
        </Link>
        <button type="button" onClick={handleLogout} className="flex w-full items-center gap-3 rounded-sm px-3 py-2.5 text-sm font-medium text-text hover:bg-surface">
          <LogOut size={18} aria-hidden="true" /> {tx('Çıkış yap')}
        </button>
      </div>
    </nav>
  )

  return (
    <div className="min-h-screen lg:pl-64">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-border bg-white lg:block">{sidebar}</aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-text/50" onClick={() => setOpen(false)} aria-hidden="true" />
          <aside className="relative h-full w-72 max-w-[85vw] animate-fade-up bg-white">
            <button type="button" onClick={() => setOpen(false)} aria-label={tx('Menüyü kapat')} className="absolute right-3 top-4 flex h-9 w-9 items-center justify-center rounded-sm text-text hover:bg-surface">
              <X size={20} />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="flex min-h-screen flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setOpen(true)} aria-label={tx('Menüyü aç')} aria-expanded={open} className="flex h-10 w-10 items-center justify-center rounded-sm text-text hover:bg-surface lg:hidden">
              <Menu size={22} />
            </button>
            <span className="font-semibold text-text">{title}</span>
            {user?.branch && <span className="hidden text-sm text-muted sm:inline">· {user.branch.name}</span>}
          </div>
          <div className="flex items-center gap-4">
            <LanguageSwitch />
            <div className="text-right text-sm">
              <p className="font-semibold text-text">{fullName(user)}</p>
              <p className="text-xs text-muted">{ROLE_LABELS[role]}</p>
            </div>
          </div>
        </header>
        <main id="icerik" key={pathname} className="flex-1 animate-fade-up bg-surface p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
