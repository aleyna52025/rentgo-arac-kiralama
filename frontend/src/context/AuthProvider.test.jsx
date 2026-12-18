import { useEffect } from 'react'
import { act, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as authApi from '../api/auth'
import { AUTH_LOGOUT_EVENT, refreshAccessToken } from '../api/client'
import { tokenStore } from '../api/tokenStore'
import { useAuth } from '../hooks/useAuth'
import AuthProvider from './AuthProvider'

vi.mock('../api/auth', () => ({ login: vi.fn(), register: vi.fn(), verifyEmail: vi.fn(), verifyLogin: vi.fn(), logout: vi.fn(), getMe: vi.fn() }))
vi.mock('../api/client', async (importOriginal) => ({ ...(await importOriginal()), refreshAccessToken: vi.fn() }))

const USER = { id: 3, email: 'cem@x.com', first_name: 'Cem', role: 'customer' }

const authRef = { current: null }
function Probe() {
  const auth = useAuth()
  useEffect(() => {
    authRef.current = auth
  })
  return <p data-testid="status">{auth.status}{auth.user ? `:${auth.user.email}` : ''}</p>
}

const mount = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AuthProvider>
        <Probe />
      </AuthProvider>
    </QueryClientProvider>,
  )

describe('AuthProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    tokenStore.clear()
  })

  it('refresh token yoksa doğrudan misafirdir ve ağ isteği yapmaz', () => {
    mount()
    expect(screen.getByTestId('status')).toHaveTextContent('guest')
    expect(refreshAccessToken).not.toHaveBeenCalled()
  })

  it('sayfa yenilendiğinde refresh token ile oturumu geri yükler', async () => {
    tokenStore.setRefresh('r-1')
    refreshAccessToken.mockResolvedValue('yeni-access')
    authApi.getMe.mockResolvedValue(USER)
    mount()
    expect(screen.getByTestId('status')).toHaveTextContent('loading')
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('authenticated:cem@x.com'))
  })

  it('refresh reddedilirse misafir olur ve token\'ı temizler', async () => {
    tokenStore.setRefresh('r-eski')
    refreshAccessToken.mockRejectedValue({ response: { status: 401 } })
    mount()
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('guest'))
    expect(tokenStore.getRefresh()).toBeNull()
  })

  it('ağ hatasında (yanıt yok) misafir görünür ama refresh token silinmez', async () => {
    tokenStore.setRefresh('r-1')
    refreshAccessToken.mockRejectedValue(new Error('Network Error'))
    mount()
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('guest'))
    expect(tokenStore.getRefresh()).toBe('r-1')
  })

  it('login token\'ları saklar ve kullanıcıyı ayarlar', async () => {
    authApi.login.mockResolvedValue({ access: 'a-1', refresh: 'r-9', user: USER })
    mount()
    await act(() => authRef.current.login('cem@x.com', 'Parola-1!'))
    expect(screen.getByTestId('status')).toHaveTextContent('authenticated:cem@x.com')
    expect(tokenStore.getAccess()).toBe('a-1')
    expect(tokenStore.getRefresh()).toBe('r-9')
  })

  it('register hesabı açar ama oturum açmaz (önce e-posta doğrulanmalı)', async () => {
    authApi.register.mockResolvedValue({ email: 'cem@x.com', email_sent: true })
    mount()
    const created = await act(() => authRef.current.register({ email: 'cem@x.com', password: 'Parola-1!' }))
    expect(created).toEqual({ email: 'cem@x.com', email_sent: true })
    expect(authApi.login).not.toHaveBeenCalled()
    expect(screen.getByTestId('status')).toHaveTextContent('guest')
    expect(tokenStore.getRefresh()).toBeNull()
  })

  it('verifyEmail doğru kodda token\'ları saklar ve oturum açar', async () => {
    authApi.verifyEmail.mockResolvedValue({ access: 'a', refresh: 'r-v', user: USER })
    mount()
    await act(() => authRef.current.verifyEmail('cem@x.com', '123456'))
    expect(authApi.verifyEmail).toHaveBeenCalledWith('cem@x.com', '123456')
    expect(screen.getByTestId('status')).toHaveTextContent('authenticated')
    expect(tokenStore.getRefresh()).toBe('r-v')
  })

  it('logout sunucuda refresh token\'ı iptal eder ve yerel oturumu kapatır', async () => {
    authApi.login.mockResolvedValue({ access: 'a', refresh: 'r-9', user: USER })
    authApi.logout.mockResolvedValue({})
    mount()
    await act(() => authRef.current.login('cem@x.com', 'x'))
    await act(() => authRef.current.logout())
    expect(authApi.logout).toHaveBeenCalledWith('r-9')
    expect(screen.getByTestId('status')).toHaveTextContent('guest')
    expect(tokenStore.getRefresh()).toBeNull()
  })

  it('sunucu çıkışı başarısız olsa bile yerel oturum kapanır', async () => {
    authApi.login.mockResolvedValue({ access: 'a', refresh: 'r', user: USER })
    authApi.logout.mockRejectedValue(new Error('Network Error'))
    mount()
    await act(() => authRef.current.login('cem@x.com', 'x'))
    await act(() => authRef.current.logout())
    expect(screen.getByTestId('status')).toHaveTextContent('guest')
  })

  it('axios interceptor oturum kapatma olayı yayınlayınca misafir olur', async () => {
    authApi.login.mockResolvedValue({ access: 'a', refresh: 'r', user: USER })
    mount()
    await act(() => authRef.current.login('cem@x.com', 'x'))
    act(() => {
      window.dispatchEvent(new Event(AUTH_LOGOUT_EVENT))
    })
    expect(screen.getByTestId('status')).toHaveTextContent('guest')
  })

  it('iki adımlı girişte login oturum açmaz; verifyLogin açar', async () => {
    authApi.login.mockResolvedValue({ code_required: true, challenge: 'b-1', email: 'cem@gmail.com', email_sent: true })
    authApi.verifyLogin.mockResolvedValue({ access: 'a', refresh: 'r-2', user: USER })
    mount()
    const result = await act(() => authRef.current.login('cem@gmail.com', 'x'))
    expect(result).toEqual({ codeRequired: true, challenge: 'b-1', email: 'cem@gmail.com', emailSent: true })
    expect(screen.getByTestId('status')).toHaveTextContent('guest')
    expect(tokenStore.getRefresh()).toBeNull()
    await act(() => authRef.current.verifyLogin('b-1', '123456'))
    expect(authApi.verifyLogin).toHaveBeenCalledWith('b-1', '123456')
    expect(screen.getByTestId('status')).toHaveTextContent('authenticated')
    expect(tokenStore.getRefresh()).toBe('r-2')
  })
})
