import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Menu, X } from 'lucide-react'
import { Button } from '../ui'
import { useAuth } from '../../hooks/useAuth'
import { cn } from '../../utils/cn'
import { ROLES, ROUTES, homeForRole } from '../../utils/constants'
import { DURATION, EASE } from '../../styles/motion'
import AccountMenu from './AccountMenu'
import LanguageSwitch from './LanguageSwitch'
import Logo from './Logo'
import { MAIN_LINKS } from './siteNav'
import { tx } from '../../i18n'

function MobileMenu({ open, onClose }) {
  const { isAuthenticated, role, logout } = useAuth()
  const row = 'block border-b border-border py-4 text-lg font-semibold text-text'
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label={tx('Menü')}
          className="fixed inset-0 z-[70] flex flex-col overflow-y-auto bg-white md:hidden"
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: DURATION.base, ease: EASE }}
        >
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-5">
            <Logo />
            <LanguageSwitch className="ml-auto mr-3" />
            <button type="button" onClick={onClose} aria-label={tx('Menüyü kapat')} className="flex h-10 w-10 items-center justify-center rounded-sm hover:bg-surface"><X size={24} /></button>
          </div>
          <nav aria-label={tx('Mobil menü')} className="flex-1 px-5 py-2">
            {MAIN_LINKS.map((l) => (
              <NavLink key={l.label} to={l.to} end={l.end} className={({ isActive }) => cn(row, isActive && 'text-primary')} onClick={onClose}>{l.label}</NavLink>
            ))}
            {isAuthenticated && role === ROLES.CUSTOMER && <Link to={ROUTES.MY_RESERVATIONS} className={row} onClick={onClose}>{tx('Rezervasyonlarım')}</Link>}
            {isAuthenticated && role === ROLES.OWNER && <Link to={ROUTES.OWNER} className={row} onClick={onClose}>{tx('Araç Sahibi Paneli')}</Link>}
            {isAuthenticated && role === ROLES.STAFF && <Link to={ROUTES.STAFF} className={row} onClick={onClose}>{tx('Personel Paneli')}</Link>}
            {isAuthenticated && role === ROLES.MANAGER && <Link to={ROUTES.MANAGER} className={row} onClick={onClose}>{tx('Şube Paneli')}</Link>}
            {isAuthenticated && role === ROLES.ADMIN && <Link to={ROUTES.ADMIN} className={row} onClick={onClose}>{tx('Yönetim Paneli')}</Link>}
            <Link to={ROUTES.CONTACT} className={row} onClick={onClose}>{tx('İletişim')}</Link>
          </nav>
          <div className="space-y-3 border-t border-border px-5 py-5">
            {isAuthenticated ? (
              <>
                <Button as={Link} to={ROUTES.PROFILE} variant="outline" fullWidth onClick={onClose}>{tx('Profilim')}</Button>
                <Button variant="ghost" fullWidth onClick={() => { onClose(); logout() }}>{tx('Çıkış Yap')}</Button>
              </>
            ) : (
              <>
                <Button as={Link} to={ROUTES.LOGIN} fullWidth onClick={onClose}>{tx('Giriş Yap')}</Button>
                <Button as={Link} to={ROUTES.REGISTER} variant="outline" fullWidth onClick={onClose}>{tx('Üye Ol')}</Button>
              </>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default function SiteHeader() {
  const { isAuthenticated, isLoading, role } = useAuth()
  const { pathname } = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const [openAt, setOpenAt] = useState(null)
  const open = openAt === pathname

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const reservationTo = !isAuthenticated ? ROUTES.LOGIN : role === ROLES.CUSTOMER ? ROUTES.MY_RESERVATIONS : homeForRole(role)
  const reservationState = isAuthenticated ? undefined : { from: { pathname: ROUTES.MY_RESERVATIONS, search: '' } }

  return (
    <>
      <header className={cn('sticky top-0 z-50 bg-white transition-shadow duration-200', scrolled ? 'shadow-nav' : 'border-b border-border')}>
        <nav aria-label={tx('Ana menü')} className="mx-auto flex h-[68px] max-w-site items-center justify-between gap-6 px-5 md:px-6">
          <Logo />

          <ul className="hidden items-center gap-1 lg:flex">
            {MAIN_LINKS.filter((l) => !l.mobileOnly).map((l) => (
              <li key={l.label}>
                <NavLink
                  to={l.to}
                  end={l.end}
                  className={({ isActive }) =>
                    cn(
                      'relative inline-block whitespace-nowrap px-2.5 py-6 text-[15px] font-medium xl:px-3.5 transition-colors hover:text-primary',
                      isActive ? 'text-primary after:absolute after:inset-x-2.5 after:bottom-0 xl:after:inset-x-3.5 after:h-[3px] after:bg-primary' : 'text-text',
                    )
                  }
                >
                  {l.label}
                </NavLink>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-3">
            <LanguageSwitch />
            <Button as={Link} to={reservationTo} state={reservationState} variant="brandOutline" size="sm" className={cn('whitespace-nowrap max-md:hidden', !isAuthenticated && 'lg:max-xl:hidden')}>{tx('Rezervasyonum')}</Button>
            <div className="hidden items-center gap-1 md:flex">
              {isLoading ? (
                <span className="h-10 w-24 animate-pulse rounded-sm bg-surface" aria-hidden="true" />
              ) : isAuthenticated ? (
                <AccountMenu />
              ) : (
                <>
                  <Link to={ROUTES.LOGIN} className="whitespace-nowrap px-3 py-2 text-[15px] font-medium text-text transition-colors hover:text-primary">{tx('Giriş Yap')}</Link>
                  <Button as={Link} to={ROUTES.REGISTER} size="sm" className="whitespace-nowrap">{tx('Üye Ol')}</Button>
                </>
              )}
            </div>
            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center rounded-sm text-text hover:bg-surface md:hidden"
              onClick={() => setOpenAt(open ? null : pathname)}
              aria-label={tx('Menüyü aç')}
              aria-expanded={open}
              aria-controls="mobile-menu"
            >
              <Menu size={24} />
            </button>
          </div>
        </nav>
      </header>
      <MobileMenu open={open} onClose={() => setOpenAt(null)} />
    </>
  )
}
