import { Link } from 'react-router-dom'
import { BRAND } from '../../config/brand'
import { cn } from '../../utils/cn'
import { ROUTES } from '../../utils/constants'
import { tx } from '../../i18n'

export default function Logo({ className, size = 'md' }) {
  const text = size === 'lg' ? 'text-[28px]' : 'text-2xl'
  const split = Math.max(1, Math.ceil(BRAND.name.length / 2))
  return (
    <Link to={ROUTES.HOME} className={cn('inline-flex items-center gap-2 font-extrabold tracking-tight text-text', className)} aria-label={tx('{name} ana sayfa', { name: BRAND.name })}>
      <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true" className="text-primary">
        <path d="M3 4 L11 11 L3 18" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="square" />
        <path d="M11 4 L19 11 L11 18" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="square" opacity="0.45" />
      </svg>
      <span className={text}>
        {BRAND.name.slice(0, split)}
        <span className="text-primary">{BRAND.name.slice(split)}</span>
      </span>
    </Link>
  )
}
