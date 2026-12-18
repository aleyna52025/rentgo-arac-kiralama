import { useCallback, useEffect, useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import * as authApi from '../api/auth'
import { AUTH_LOGOUT_EVENT, refreshAccessToken } from '../api/client'
import { tokenStore } from '../api/tokenStore'
import { AuthContext } from './authContext'

export default function AuthProvider({ children }) {
  const queryClient = useQueryClient()
  const [user, setUser] = useState(null)
  const [status, setStatus] = useState(() => (tokenStore.getRefresh() ? 'loading' : 'guest'))

  const clearSession = useCallback(() => {
    tokenStore.clear()
    setUser(null)
    setStatus('guest')
    queryClient.clear()
  }, [queryClient])

  useEffect(() => {
    let cancelled = false
    if (!tokenStore.getRefresh()) return undefined
    ;(async () => {
      try {
        await refreshAccessToken()
        const me = await authApi.getMe()
        if (!cancelled) {
          setUser(me)
          setStatus('authenticated')
        }
      } catch (error) {
        const rejected = error?.response?.status === 401 || error?.response?.status === 400
        if (!cancelled) {
          if (rejected || !error?.response) {
            if (rejected) tokenStore.clear()
            setUser(null)
            setStatus('guest')
          }
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    window.addEventListener(AUTH_LOGOUT_EVENT, clearSession)
    return () => window.removeEventListener(AUTH_LOGOUT_EVENT, clearSession)
  }, [clearSession])

  const startSession = useCallback((data) => {
    tokenStore.setTokens(data)
    setUser(data.user)
    setStatus('authenticated')
    return data.user
  }, [])

  const login = useCallback(async (email, password) => {
    const data = await authApi.login(email, password)
    if (data.code_required) {
      return { codeRequired: true, challenge: data.challenge, email: data.email, emailSent: data.email_sent }
    }
    return startSession(data)
  }, [startSession])

  const verifyLogin = useCallback(
    async (challenge, code) => startSession(await authApi.verifyLogin(challenge, code)),
    [startSession],
  )

  const register = useCallback((payload) => authApi.register(payload), [])

  const verifyEmail = useCallback(
    async (email, code) => startSession(await authApi.verifyEmail(email, code)),
    [startSession],
  )

  const logout = useCallback(async () => {
    const refresh = tokenStore.getRefresh()
    try {
      if (refresh) await authApi.logout(refresh)
    } catch {
    }
    clearSession()
  }, [clearSession])

  const reloadUser = useCallback(async () => {
    const me = await authApi.getMe()
    setUser(me)
    return me
  }, [])

  const value = useMemo(
    () => ({
      user,
      role: user?.role ?? null,
      status,
      isLoading: status === 'loading',
      isAuthenticated: status === 'authenticated',
      login,
      register,
      verifyEmail,
      verifyLogin,
      logout,
      reloadUser,
      setUser,
    }),
    [user, status, login, register, verifyEmail, verifyLogin, logout, reloadUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
