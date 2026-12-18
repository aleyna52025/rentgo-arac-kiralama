import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { PageSpinner } from '../components/ui'
import { ROLES, homeForRole } from '../utils/constants'
import { useAuth } from '../hooks/useAuth'
import { tx } from '../i18n'

export default function GuestRoute() {
  const { isAuthenticated, isLoading, role } = useAuth()
  const location = useLocation()
  if (isLoading) return <PageSpinner label={tx('Oturum kontrol ediliyor…')} />
  if (isAuthenticated) {
    const from = location.state?.from
    const home = homeForRole(role)
    const canReturn = from && (role === ROLES.CUSTOMER || from.pathname.startsWith(home))
    const target = canReturn ? `${from.pathname}${from.search ?? ''}` : home
    return <Navigate to={target} replace />
  }
  return <Outlet />
}
