import { Link } from 'react-router-dom'
import { Mail, MapPin, Phone } from 'lucide-react'
import { BRAND } from '../../config/brand'
import { ROUTES } from '../../utils/constants'
import Logo from './Logo'
import { EXTRA_ROUTES } from './siteNav'
import { tx } from '../../i18n'

const COLUMNS = [
  {
    title: tx('Kiralama'),
    links: [
      { to: ROUTES.VEHICLES, label: tx('Filomuz') },
      { to: EXTRA_ROUTES.CAMPAIGNS, label: tx('Kampanyalar') },
      { to: EXTRA_ROUTES.BRANCHES, label: tx('Şubeler') },
      { to: ROUTES.TERMS, label: tx('Kiralama Koşulları') },
    ],
  },
  {
    title: tx('Kurumsal'),
    links: [
      { to: ROUTES.ABOUT, label: tx('Hakkımızda') },
      { to: EXTRA_ROUTES.CORPORATE, label: tx('Kurumsal Kiralama') },
      { to: ROUTES.OWNER_PROGRAM, label: tx('Aracını Kiraya Ver') },
      { to: ROUTES.FAQ, label: tx('Yardım') },
      { to: ROUTES.CONTACT, label: tx('İletişim') },
    ],
  },
  {
    title: tx('Yasal'),
    links: [
      { to: ROUTES.KVKK, label: tx('KVKK Aydınlatma Metni') },
      { to: ROUTES.PRIVACY, label: tx('Gizlilik Politikası') },
      { to: ROUTES.TERMS, label: tx('Kullanım Koşulları') },
    ],
  },
]

const YEAR = new Date().getFullYear()

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-border bg-surface">
      <div className="mx-auto grid max-w-site gap-10 px-5 py-12 md:grid-cols-[1.4fr_repeat(3,1fr)] md:px-6">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">
            {tx('Şeffaf fiyat, tam kasko seçeneği ve 7/24 destekle yolculuğunuza hemen başlayın.')}
          </p>
          <address className="mt-5 space-y-2 text-sm not-italic text-text">
            <p className="flex items-center gap-2.5"><Phone size={15} className="text-muted" aria-hidden="true" /> {BRAND.phone}</p>
            <p className="flex items-center gap-2.5"><Mail size={15} className="text-muted" aria-hidden="true" /> {BRAND.email}</p>
            <p className="flex items-center gap-2.5"><MapPin size={15} className="text-muted" aria-hidden="true" /> {tx('İstanbul, Türkiye')}</p>
          </address>
        </div>
        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h2 className="text-sm font-semibold text-text">{col.title}</h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link to={l.to} className="text-muted transition-colors hover:text-primary hover:underline">{l.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-border bg-white">
        <p className="mx-auto max-w-site px-5 py-4 text-xs text-muted md:px-6">
          © {YEAR} {BRAND.legalName}{tx('. Tüm hakları saklıdır.')}
        </p>
      </div>
    </footer>
  )
}
