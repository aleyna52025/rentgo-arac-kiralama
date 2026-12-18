import { AxiosError } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, AUTH_LOGOUT_EVENT, refreshClient } from './client'
import { tokenStore } from './tokenStore'

function fakeServer({ refreshFails = false, refreshNetworkError = false, alwaysUnauthorized = false } = {}) {
  const state = { validAccess: 'access-1', refreshCalls: 0, protectedCalls: 0, refreshToken: 'refresh-1', seq: 1 }

  const respond = (config, status, data) => {
    const response = { data, status, statusText: String(status), headers: {}, config }
    if (status >= 400) return Promise.reject(new AxiosError('fail', 'ERR_BAD_REQUEST', config, null, response))
    return Promise.resolve(response)
  }

  api.defaults.adapter = (config) => {
    if (config.url.includes('/auth/login')) return respond(config, 401, { detail: 'E-posta veya parola hatalı.', code: 'no_active_account', errors: {} })
    state.protectedCalls += 1
    return !alwaysUnauthorized && config.headers.Authorization === `Bearer ${state.validAccess}`
      ? respond(config, 200, { ok: true })
      : respond(config, 401, { detail: 'Oturum geçersiz', code: 'token_not_valid', errors: {} })
  }

  refreshClient.defaults.adapter = async (config) => {
    state.refreshCalls += 1
    await new Promise((r) => setTimeout(r, 10))
    if (refreshNetworkError) return Promise.reject(new AxiosError('Network Error', 'ERR_NETWORK', config))
    if (refreshFails || JSON.parse(config.data).refresh !== state.refreshToken) {
      return respond(config, 401, { detail: 'Token geçersiz', code: 'token_not_valid', errors: {} })
    }
    state.seq += 1
    state.validAccess = `access-${state.seq}`
    state.refreshToken = `refresh-${state.seq}`
    return respond(config, 200, { access: state.validAccess, refresh: state.refreshToken })
  }
  return state
}

describe('axios istemcisi: token yenileme', () => {
  beforeEach(() => {
    tokenStore.clear()
  })
  afterEach(() => vi.restoreAllMocks())

  it('Authorization başlığını access token ile ekler', async () => {
    fakeServer()
    tokenStore.setTokens({ access: 'access-1', refresh: 'refresh-1' })
    const res = await api.get('/korunan')
    expect(res.data).toEqual({ ok: true })
  })

  it('401 alınca refresh ile yeniler, isteği tekrar dener ve rotasyonlu yeni refresh token kaydeder', async () => {
    const server = fakeServer()
    tokenStore.setTokens({ access: 'eskimis', refresh: 'refresh-1' })
    const res = await api.get('/korunan')
    expect(res.data).toEqual({ ok: true })
    expect(server.refreshCalls).toBe(1)
    expect(tokenStore.getAccess()).toBe('access-2')
    expect(tokenStore.getRefresh()).toBe('refresh-2')
  })

  it('aynı anda gelen 3 istek TEK refresh isteği paylaşır (kuyruk)', async () => {
    const server = fakeServer()
    tokenStore.setTokens({ access: 'eskimis', refresh: 'refresh-1' })
    const results = await Promise.all([api.get('/a'), api.get('/b'), api.get('/c')])
    expect(results.every((r) => r.data.ok)).toBe(true)
    expect(server.refreshCalls).toBe(1)
  })

  it('refresh reddedilirse oturumu kapatır, olay yayınlar ve orijinal 401 hatasını fırlatır', async () => {
    fakeServer({ refreshFails: true })
    tokenStore.setTokens({ access: 'eskimis', refresh: 'refresh-1' })
    const onLogout = vi.fn()
    window.addEventListener(AUTH_LOGOUT_EVENT, onLogout)
    await expect(api.get('/korunan')).rejects.toMatchObject({ response: { status: 401 } })
    window.removeEventListener(AUTH_LOGOUT_EVENT, onLogout)
    expect(onLogout).toHaveBeenCalledTimes(1)
    expect(tokenStore.getAccess()).toBeNull()
    expect(tokenStore.getRefresh()).toBeNull()
  })

  it('refresh sırasında ağ hatası olursa token\'ları silmez (oturum düşmez)', async () => {
    fakeServer({ refreshNetworkError: true })
    tokenStore.setTokens({ access: 'eskimis', refresh: 'refresh-1' })
    const onLogout = vi.fn()
    window.addEventListener(AUTH_LOGOUT_EVENT, onLogout)
    await expect(api.get('/korunan')).rejects.toBeTruthy()
    window.removeEventListener(AUTH_LOGOUT_EVENT, onLogout)
    expect(onLogout).not.toHaveBeenCalled()
    expect(tokenStore.getRefresh()).toBe('refresh-1')
  })

  it('giriş isteğindeki 401 (yanlış parola) refresh denemesini tetiklemez', async () => {
    const server = fakeServer()
    tokenStore.setTokens({ access: 'a', refresh: 'refresh-1' })
    await expect(api.post('/auth/login', {})).rejects.toMatchObject({ response: { status: 401 } })
    expect(server.refreshCalls).toBe(0)
  })

  it('refresh token yoksa yenileme denemez', async () => {
    const server = fakeServer()
    await expect(api.get('/korunan')).rejects.toMatchObject({ response: { status: 401 } })
    expect(server.refreshCalls).toBe(0)
  })

  it('istek en fazla bir kez yeniden denenir (sonsuz döngü yok)', async () => {
    const server = fakeServer({ alwaysUnauthorized: true })
    tokenStore.setTokens({ access: 'eskimis', refresh: 'refresh-1' })
    await expect(api.get('/korunan')).rejects.toMatchObject({ response: { status: 401 } })
    expect(server.refreshCalls).toBe(1)
  })
})
