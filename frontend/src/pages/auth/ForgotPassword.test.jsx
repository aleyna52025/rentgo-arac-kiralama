import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { guestAuth, renderWithProviders } from '../../test/renderWithProviders'
import { requestPasswordReset, resetPassword } from '../../api/auth'
import ForgotPassword from './ForgotPassword'
import Login from './Login'

vi.mock('../../api/auth', () => ({ requestPasswordReset: vi.fn(), resetPassword: vi.fn(), resendVerification: vi.fn() }))

const apiError = (status, data) => ({ isAxiosError: true, response: { status, data } })
const navigate = vi.fn()
vi.mock('react-router-dom', async (orig) => ({ ...(await orig()), useNavigate: () => navigate }))

beforeEach(() => {
  vi.clearAllMocks()
  requestPasswordReset.mockResolvedValue({ detail: 'ok' })
})

const toCodeStep = async (user, email = 'cem@x.com') => {
  await user.type(screen.getByLabelText(/E-posta/), `  ${email} `)
  await user.click(screen.getByRole('button', { name: 'Sıfırlama Kodu Gönder' }))
  await screen.findByRole('button', { name: 'Parolayı Değiştir' })
}

const fillCodeStep = async (user, { code = '123456', password = 'Yeni-Parola-42!', password2 = password } = {}) => {
  await user.type(screen.getByLabelText(/Doğrulama kodu/), code)
  const [first, second] = screen.getAllByLabelText(/Yeni parola/, { selector: 'input' })
  await user.type(first, password)
  if (password2) await user.type(second, password2)
}

describe('Şifremi unuttum', () => {
  it('giriş sayfasındaki bağlantı yazılan e-postayla sıfırlama sayfasına gider', async () => {
    const user = userEvent.setup()
    renderWithProviders(<Login />, { auth: guestAuth })
    await user.type(screen.getByLabelText(/E-posta/), 'cem@x.com')
    await user.click(screen.getByRole('link', { name: 'Şifremi unuttum' }))
    expect(navigate).toHaveBeenCalledWith('/sifremi-unuttum', { state: { email: 'cem@x.com' } })
  })

  it('e-posta boş veya geçersizse istek göndermez', async () => {
    const user = userEvent.setup()
    renderWithProviders(<ForgotPassword />)
    await user.click(screen.getByRole('button', { name: 'Sıfırlama Kodu Gönder' }))
    expect(screen.getByText('E-posta adresini girin')).toBeInTheDocument()
    await user.type(screen.getByLabelText(/E-posta/), 'bozuk')
    await user.click(screen.getByRole('button', { name: 'Sıfırlama Kodu Gönder' }))
    expect(screen.getByText('Geçerli bir e-posta adresi girin')).toBeInTheDocument()
    expect(requestPasswordReset).not.toHaveBeenCalled()
  })

  it('giriş sayfasından gelen e-postayı doldurur, kodu ister ve kod adımına geçer', async () => {
    const user = userEvent.setup()
    renderWithProviders(<ForgotPassword />, { route: { pathname: '/sifremi-unuttum', state: { email: 'ali@x.com' } } })
    expect(screen.getByLabelText(/E-posta/)).toHaveValue('ali@x.com')
    await user.click(screen.getByRole('button', { name: 'Sıfırlama Kodu Gönder' }))
    expect(requestPasswordReset).toHaveBeenCalledWith('ali@x.com')
    expect(await screen.findByText('ali@x.com')).toBeInTheDocument()
  })

  it('parolalar eşleşmezse sunucuya gitmez', async () => {
    const user = userEvent.setup()
    renderWithProviders(<ForgotPassword />)
    await toCodeStep(user)
    await fillCodeStep(user, { password2: 'Baska-Parola-1!' })
    await user.click(screen.getByRole('button', { name: 'Parolayı Değiştir' }))
    expect(screen.getByText('Parolalar eşleşmiyor')).toBeInTheDocument()
    expect(resetPassword).not.toHaveBeenCalled()
  })

  it('doğru kodla parolayı değiştirir ve girişe e-postayla döner', async () => {
    const user = userEvent.setup()
    resetPassword.mockResolvedValue({ detail: 'ok' })
    renderWithProviders(<ForgotPassword />)
    await toCodeStep(user)
    expect(requestPasswordReset).toHaveBeenCalledWith('cem@x.com')
    await fillCodeStep(user)
    await user.click(screen.getByRole('button', { name: 'Parolayı Değiştir' }))
    await waitFor(() => expect(resetPassword).toHaveBeenCalledWith({ email: 'cem@x.com', code: '123456', new_password: 'Yeni-Parola-42!' }))
    expect(navigate).toHaveBeenCalledWith('/giris', { replace: true, state: { email: 'cem@x.com' } })
  })

  it('yanlış kodu ve zayıf parolayı sunucu mesajıyla gösterir', async () => {
    const user = userEvent.setup()
    resetPassword
      .mockRejectedValueOnce(apiError(400, { detail: 'Kod hatalı. 4 deneme hakkınız kaldı.', code: 'invalid_code', errors: {} }))
      .mockRejectedValueOnce(apiError(400, { detail: 'Girilen bilgilerde hata var.', code: 'validation_error',
        errors: { new_password: ['Bu parola çok yaygın.'] } }))
    renderWithProviders(<ForgotPassword />)
    await toCodeStep(user)
    await fillCodeStep(user)
    await user.click(screen.getByRole('button', { name: 'Parolayı Değiştir' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('4 deneme hakkınız kaldı')
    await user.click(screen.getByRole('button', { name: 'Parolayı Değiştir' }))
    expect(await screen.findByText('Bu parola çok yaygın.')).toBeInTheDocument()
    expect(navigate).not.toHaveBeenCalled()
  })
})
