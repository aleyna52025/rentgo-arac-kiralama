import { useContext } from 'react'
import { AuthContext } from '../context/authContext'
import { tx } from '../i18n'

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error(tx('useAuth, <AuthProvider> içinde kullanılmalıdır'))
  return ctx
}
