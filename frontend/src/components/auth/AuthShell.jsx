import { CheckCircle2 } from 'lucide-react'
import { tx } from '../../i18n'

const PERKS = [
  tx('Rezervasyonlarını tek ekrandan takip et'),
  tx('Toplam fiyatı ödemeden önce gör'),
  tx('Kuponlardan ve kampanyalardan yararlan'),
]

export default function AuthShell({ title, subtitle, children, footer, wide = false }) {
  return (
    <div className="mx-auto grid min-h-[calc(100vh-10rem)] max-w-site lg:grid-cols-[1fr_1.1fr]">
      <aside className="relative hidden overflow-hidden lg:block" aria-hidden="true">
        <img src="/images/hero-yol-dikey.webp" alt="" width="1000" height="1243" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-text/45" />
        <div className="relative flex h-full flex-col justify-end p-10 text-white">
          <h2 className="text-3xl font-bold leading-tight">{tx('Yolculuğun burada başlıyor.')}</h2>
          <ul className="mt-6 space-y-3">
            {PERKS.map((p) => (
              <li key={p} className="flex items-center gap-3 text-base">
                <CheckCircle2 size={20} className="shrink-0" /> {p}
              </li>
            ))}
          </ul>
        </div>
      </aside>

      <div className="flex items-center justify-center px-5 py-12 sm:px-8">
        <div className={`w-full ${wide ? 'max-w-xl' : 'max-w-md'}`}>
          <h1 className="text-[28px] font-bold text-text">{title}</h1>
          {subtitle && <p className="mt-2 text-muted">{subtitle}</p>}
          <div className="mt-8">{children}</div>
          {footer && <p className="mt-8 text-center text-sm text-muted">{footer}</p>}
        </div>
      </div>
    </div>
  )
}
