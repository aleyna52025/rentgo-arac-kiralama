import { Outlet, useLocation } from 'react-router-dom'
import Footer from '../components/layout/Footer'
import { CTA_PATHS } from '../components/layout/ctaPaths'
import MobileCtaBar from '../components/layout/MobileCtaBar'
import SiteHeader from '../components/layout/SiteHeader'
import { cn } from '../utils/cn'
import { tx } from '../i18n'

export default function PublicLayout({ children }) {
  const { pathname } = useLocation()
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <a
        href="#icerik"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-sm focus:bg-primary focus:px-4 focus:py-2 focus:font-semibold focus:text-white"
      >
        {tx('İçeriğe geç')}
      </a>
      <SiteHeader />
      <main id="icerik" key={pathname} className={cn('flex-1 animate-fade-up', CTA_PATHS.includes(pathname) && 'pb-20 md:pb-0')}>
        {children ?? <Outlet />}
      </main>
      <Footer />
      <MobileCtaBar />
    </div>
  )
}
