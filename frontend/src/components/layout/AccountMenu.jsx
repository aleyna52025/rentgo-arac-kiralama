import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarCheck, ChevronDown, LayoutDashboard, LogOut, User } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../../hooks/useAuth'
import { ROLES, ROLE_LABELS, ROUTES } from '../../utils/constants'
import { fullName, initials } from '../../utils/format'
import { tx } from '../../i18n'

export default function AccountMenu() {
  const { user, role, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const onClick = (e) => !ref.current?.contains(e.target) && setOpen(false)
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const item = 'flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm text-text hover:bg-surface'
  const close = () => setOpen(false)

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={tx('Hesap menüsü: {user}', { user: fullName(user) })}
        className="flex h-10 items-center gap-2 rounded-sm border border-border bg-white pl-1.5 pr-2.5 text-sm font-medium text-text transition-colors hover:border-text"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-white" aria-hidden="true">
          {initials(user?.first_name, user?.last_name)}
        </span>
        <span className="hidden max-w-32 truncate lg:block">{user?.first_name || tx('Hesabım')}</span>
        <ChevronDown size={15} aria-hidden="true" className={open ? 'rotate-180 transition-transform' : 'transition-transform'} />
      </button>

      {open && (
        <div role="menu" className="absolute right-0 top-full z-50 mt-2 w-64 animate-pop overflow-hidden rounded-md border border-border bg-white shadow-pop">
          <div className="border-b border-border px-4 py-3">
            <p className="truncate text-sm font-semibold text-text">{fullName(user)}</p>
            <p className="truncate text-xs text-muted">{user?.email}</p>
            <p className="mt-1.5 inline-block rounded-sm bg-surface px-2 py-0.5 text-xs font-medium text-muted">{ROLE_LABELS[role]}</p>
          </div>
          {role === ROLES.CUSTOMER && <Link role="menuitem" to={ROUTES.MY_RESERVATIONS} className={item} onClick={close}><CalendarCheck size={16} aria-hidden="true" /> {tx('Rezervasyonlarım')}</Link>}
          {role === ROLES.OWNER && <Link role="menuitem" to={ROUTES.OWNER} className={item} onClick={close}><LayoutDashboard size={16} aria-hidden="true" /> {tx('Araç Sahibi Paneli')}</Link>}
          {role === ROLES.STAFF && <Link role="menuitem" to={ROUTES.STAFF} className={item} onClick={close}><LayoutDashboard size={16} aria-hidden="true" /> {tx('Personel Paneli')}</Link>}
          {role === ROLES.MANAGER && <Link role="menuitem" to={ROUTES.MANAGER} className={item} onClick={close}><LayoutDashboard size={16} aria-hidden="true" /> {tx('Şube Paneli')}</Link>}
          {role === ROLES.ADMIN && <Link role="menuitem" to={ROUTES.ADMIN} className={item} onClick={close}><LayoutDashboard size={16} aria-hidden="true" /> {tx('Yönetim Paneli')}</Link>}
          <Link role="menuitem" to={ROUTES.PROFILE} className={item} onClick={close}><User size={16} aria-hidden="true" /> {tx('Profilim')}</Link>
          <button
            role="menuitem"
            type="button"
            className={`${item} border-t border-border text-danger`}
            onClick={async () => {
              close()
              await logout()
              toast.success(tx('Çıkış yaptınız.'))
            }}
          >
            <LogOut size={16} aria-hidden="true" /> {tx('Çıkış Yap')}
          </button>
        </div>
      )}
    </div>
  )
}
