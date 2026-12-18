import { Navigate, Outlet } from 'react-router-dom'
import { homeForRole } from '../utils/constants'
import { useAuth } from '../hooks/useAuth'

export default function RoleRoute({ roles }) {
  const { role } = useAuth()
  if (!roles.includes(role)) return <Navigate to={homeForRole(role)} replace />
  return <Outlet />
}
