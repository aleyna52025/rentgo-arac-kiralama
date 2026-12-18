import { useContext } from 'react'
import { AuthContext } from '../context/authContext'

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth, <AuthProvider> içinde kullanılmalıdır')
  return ctx
}
