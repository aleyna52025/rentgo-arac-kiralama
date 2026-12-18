import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { cn } from '../../utils/cn'
import { tx } from '../../i18n'

export default function PageBanner({ title, description, breadcrumbs, actions, className, children }) {
  return (
    <div className={cn('border-b border-border bg-surface', className)}>
      <div className="mx-auto max-w-site px-5 py-8 md:px-6 md:py-10">
        {breadcrumbs?.length > 0 && (
          <nav aria-label={tx('Sayfa yolu')} className="mb-3">
            <ol className="flex flex-wrap items-center gap-1 text-[13px] text-muted">
              {breadcrumbs.map((b, i) => (
                <li key={b.label} className="flex items-center gap-1">
                  {i > 0 && <ChevronRight size={13} aria-hidden="true" />}
                  {b.to ? <Link to={b.to} className="hover:text-primary hover:underline">{b.label}</Link> : <span aria-current="page">{b.label}</span>}
                </li>
              ))}
            </ol>
          </nav>
        )}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-[28px] font-bold leading-tight text-text md:text-[34px]">{title}</h1>
            {description && <p className="mt-2 max-w-2xl text-[15px] text-muted">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
        </div>
        {children}
      </div>
    </div>
  )
}
