import { Link, useLocation } from 'react-router-dom'
import { Search } from 'lucide-react'
import { Button } from '../ui'
import { ROUTES } from '../../utils/constants'
import { CTA_PATHS } from './ctaPaths'
import { tx } from '../../i18n'

export default function MobileCtaBar() {
  const { pathname } = useLocation()
  if (!CTA_PATHS.includes(pathname)) return null
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-pop md:hidden">
      <Button as={Link} to={ROUTES.VEHICLES} size="lg" fullWidth leftIcon={<Search size={18} />}>
        {tx('Araç Bul ve Rezerve Et')}
      </Button>
    </div>
  )
}
