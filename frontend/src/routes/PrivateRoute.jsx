import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { PageSpinner } from '../components/ui'
import { ROUTES } from '../utils/constants'
import { useAuth } from '../hooks/useAuth'
import { tx } from '../i18n'

export default function PrivateRoute() {
  const { isAuthenticated, isLoading } = useAuth()
  const location = useLocation()
  if (isLoading) return <PageSpinner label={tx('Oturum kontrol ediliyor…')} />
  if (!isAuthenticated) return <Navigate to={ROUTES.LOGIN} state={{ from: location }} replace />
  return <Outlet />
}
