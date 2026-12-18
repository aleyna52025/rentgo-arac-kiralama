import axios from 'axios'
import { lang } from '../i18n'
import { tokenStore } from './tokenStore'

export const API_URL = (import.meta.env?.VITE_API_URL || 'http://localhost:8000/api/v1').replace(/\/$/, '')

export const AUTH_LOGOUT_EVENT = 'auth:logout'

export const api = axios.create({
  baseURL: API_URL,
  headers: { Accept: 'application/json', 'Accept-Language': lang },
  timeout: 20000,
})

export const refreshClient = axios.create({ baseURL: API_URL, headers: { 'Accept-Language': lang }, timeout: 20000 })

const AUTH_PATHS = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/verify-email', '/auth/resend-verification', '/auth/password-reset']
const isAuthPath = (url = '') => AUTH_PATHS.some((p) => url.includes(p))

let refreshPromise = null

export function refreshAccessToken() {
  if (!refreshPromise) {
    const refresh = tokenStore.getRefresh()
    if (!refresh) return Promise.reject(new Error('refresh token yok'))
    refreshPromise = refreshClient
      .post('/auth/refresh', { refresh })
      .then((res) => {
        tokenStore.setTokens(res.data)
        return res.data.access
      })
      .finally(() => {
        refreshPromise = null
      })
  }
  return refreshPromise
}

api.interceptors.request.use((config) => {
  const token = tokenStore.getAccess()
  if (token && !config.headers.Authorization) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const { response, config } = error
    const canRefresh =
      response?.status === 401 && config && !config._retry && !isAuthPath(config.url) && tokenStore.getRefresh()
    if (!canRefresh) throw error

    config._retry = true
    const current = tokenStore.getAccess()
    const sentWith = config.headers?.Authorization
    try {
      const access = current && sentWith && sentWith !== `Bearer ${current}` ? current : await refreshAccessToken()
      config.headers.Authorization = `Bearer ${access}`
      return await api(config)
    } catch (refreshError) {
      const status = refreshError?.response?.status
      if (refreshError?.config?.url?.includes('/auth/refresh') && (status === 401 || status === 400)) {
        tokenStore.clear()
        window.dispatchEvent(new Event(AUTH_LOGOUT_EVENT))
      }
      throw refreshError?.config?.url?.includes('/auth/refresh') ? error : refreshError
    }
  },
)

export const unwrap = (promise) => promise.then((res) => res.data)
