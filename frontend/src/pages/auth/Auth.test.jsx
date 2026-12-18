import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router-dom'
import { addYears, format, subYears } from 'date-fns'
import { describe, expect, it, vi } from 'vitest'
import { guestAuth, renderWithProviders } from '../../test/renderWithProviders'
import { passwordScore } from '../../schemas/auth'
import Login from './Login'
import Register from './Register'
import VerifyEmail from './VerifyEmail'
import { resendLoginCode, resendVerification } from '../../api/auth'
import LoginCode from './LoginCode'

vi.mock('../../api/auth', () => ({ resendVerification: vi.fn(), resendLoginCode: vi.fn() }))

const apiError = (status, data) => ({ isAxiosError: true, response: { status, data } })
const navigate = vi.fn()
vi.mock('react-router-dom', async (orig) => ({ ...(await orig()), useNavigate: () => navigate }))

describe('Login', () => {
  const setup = (login) => {
    const user = userEvent.setup()
    renderWithProviders(<Login />, { auth: { ...guestAuth, login } })
    return user
  }

  it('boş formda alan hatalarını gösterir ve giriş denemez', async () => {
    const login = vi.fn()
    const user = setup(login)
    await user.click(screen.getByRole('button', { name: 'Giriş Yap' }))
    expect(await screen.findByText('E-posta adresini girin')).toBeInTheDocument()
    expect(screen.getByText('Parolanızı girin')).toBeInTheDocument()
    expect(login).not.toHaveBeenCalled()
  })

  it('geçersiz e-postayı istemcide reddeder', async () => {
    const user = setup(vi.fn())
    await user.type(screen.getByLabelText(/E-posta/), 'bozuk')
    await user.type(screen.getByLabelText(/^Parola/, { selector: 'input' }), 'x')
    await user.click(screen.getByRole('button', { name: 'Giriş Yap' }))
    expect(await screen.findByText('Geçerli bir e-posta adresi girin')).toBeInTheDocument()
  })

  it('başarılı girişte e-postayı kırpıp login çağırır', async () => {
    const login = vi.fn().mockResolvedValue({ first_name: 'Cem', last_name: 'M', email: 'cem@x.com' })
    const user = setup(login)
    await user.type(screen.getByLabelText(/E-posta/), '  cem@x.com ')
    await user.type(screen.getByLabelText(/^Parola/, { selector: 'input' }), 'Gizli-1234')
    await user.click(screen.getByRole('button', { name: 'Giriş Yap' }))
    await waitFor(() => expect(login).toHaveBeenCalledWith('cem@x.com', 'Gizli-1234'))
  })

  it('yanlış parolada sunucu mesajını form üstünde gösterir', async () => {
    const login = vi.fn().mockRejectedValue(apiError(401, { detail: 'E-posta veya parola hatalı.', code: 'no_active_account', errors: {} }))
    const user = setup(login)
    await user.type(screen.getByLabelText(/E-posta/), 'cem@x.com')
    await user.type(screen.getByLabelText(/^Parola/, { selector: 'input' }), 'yanlis')
    await user.click(screen.getByRole('button', { name: 'Giriş Yap' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('E-posta veya parola hatalı.')
  })

  it('hız sınırı (429) mesajını gösterir', async () => {
    const login = vi.fn().mockRejectedValue(apiError(429, { detail: 'İstek kısıtlandı. 40 saniye sonra tekrar deneyin.', code: 'throttled', errors: {} }))
    const user = setup(login)
    await user.type(screen.getByLabelText(/E-posta/), 'cem@x.com')
    await user.type(screen.getByLabelText(/^Parola/, { selector: 'input' }), 'x')
    await user.click(screen.getByRole('button', { name: 'Giriş Yap' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('İstek kısıtlandı')
  })

  it('parola göster/gizle düğmesi çalışır', async () => {
    const user = setup(vi.fn())
    const input = screen.getByLabelText(/^Parola/, { selector: 'input' })
    expect(input).toHaveAttribute('type', 'password')
    await user.click(screen.getByRole('button', { name: 'Parolayı göster' }))
    expect(input).toHaveAttribute('type', 'text')
  })
})

describe('Register', () => {
  it('boş formda zorunlu alan hatalarını ve KVKK onayını ister', async () => {
    const register = vi.fn()
    const user = userEvent.setup()
    renderWithProviders(<Register />, { auth: { ...guestAuth, register } })
    await user.click(screen.getByRole('button', { name: 'Hesap Oluştur' }))
    expect(await screen.findByText('Adınızı girin')).toBeInTheDocument()
    expect(screen.getByText('Doğum tarihinizi seçin')).toBeInTheDocument()
    expect(screen.getByText('Devam etmek için aydınlatma metnini onaylamalısınız')).toBeInTheDocument()
    expect(register).not.toHaveBeenCalled()
  })

  it('18 yaşından küçükleri istemcide uyarır', async () => {
    const user = userEvent.setup()
    renderWithProviders(<Register />, { auth: guestAuth })
    await user.type(screen.getByLabelText(/Doğum tarihi/), format(subYears(new Date(), 16), 'dd.MM.yyyy'))
    await user.click(screen.getByRole('button', { name: 'Hesap Oluştur' }))
    expect(await screen.findByText('Kayıt için en az 18 yaşında olmalısınız')).toBeInTheDocument()
  })

  it('klavyeyle yazılan doğum tarihi bozulmadan kabul edilir (yıl 0001 hatası yok)', async () => {
    const user = userEvent.setup()
    renderWithProviders(<Register />, { auth: guestAuth })
    const input = screen.getByLabelText(/Doğum tarihi/)
    await user.type(input, '15.03.1998')
    await user.tab()
    expect(input).toHaveValue('15.03.1998')
  })

  it('takvim gelecekteki ehliyet tarihini kabul etmez', async () => {
    const user = userEvent.setup()
    renderWithProviders(<Register />, { auth: guestAuth })
    const input = screen.getByLabelText(/Ehliyet alım tarihi/)
    await user.type(input, format(addYears(new Date(), 1), 'dd.MM.yyyy'))
    await user.tab()
    expect(input).toHaveValue('')
  })

  it('parolalar eşleşmezse uyarır ve parola gücünü gösterir', async () => {
    const user = userEvent.setup()
    renderWithProviders(<Register />, { auth: guestAuth })
    const [pass, pass2] = screen.getAllByLabelText(/^Parola/, { selector: 'input' })
    await user.type(pass, 'Gizli-Parola-9!')
    expect(screen.getByText(/Parola gücü: Güçlü/)).toBeInTheDocument()
    await user.type(pass2, 'baska')
    await user.click(screen.getByRole('button', { name: 'Hesap Oluştur' }))
    expect(await screen.findByText('Parolalar eşleşmiyor')).toBeInTheDocument()
  })
})

describe('parola gücü', () => {
  it('kısa parola zayıf, karma uzun parola güçlü', () => {
    expect(passwordScore('')).toBe(0)
    expect(passwordScore('abc')).toBeLessThanOrEqual(1)
    expect(passwordScore('Gizli-Parola-9!')).toBe(4)
  })
})

describe('E-posta doğrulama akışı', () => {
  it('kayıt sonrası doğrulama ekranına gider', async () => {
    const user = userEvent.setup()
    const register = vi.fn().mockResolvedValue({ email: 'cem@x.com', email_sent: true })
    renderWithProviders(<Register />, { auth: { ...guestAuth, register } })
    await user.type(screen.getByLabelText(/^Ad/), 'Cem')
    await user.type(screen.getByLabelText(/^Soyad/), 'Kaya')
    await user.type(screen.getByLabelText(/^E-posta/), 'cem@x.com')
    await user.type(screen.getByLabelText(/Doğum tarihi/), format(subYears(new Date(), 25), 'dd.MM.yyyy'))
    await user.type(screen.getByLabelText(/Ehliyet alım tarihi/), format(subYears(new Date(), 5), 'dd.MM.yyyy'))
    const [pass, pass2] = screen.getAllByLabelText(/^Parola/, { selector: 'input' })
    await user.type(pass, 'Gizli-Parola-9!')
    await user.type(pass2, 'Gizli-Parola-9!')
    await user.click(screen.getByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: 'Hesap Oluştur' }))
    await waitFor(() => expect(navigate).toHaveBeenCalledWith('/eposta-dogrula?email=cem%40x.com', { state: { emailSent: true } }))
    expect(register).toHaveBeenCalledTimes(1)
  })

  it('doğrulanmamış hesapla girişte yeni kod ister ve doğrulama ekranına gider', async () => {
    resendVerification.mockResolvedValue({ detail: 'ok' })
    const login = vi.fn().mockRejectedValue(apiError(403, { detail: 'E-posta adresinizi doğrulamadan giriş yapamazsınız.', code: 'email_not_verified', errors: {} }))
    const user = userEvent.setup()
    renderWithProviders(<Login />, { auth: { ...guestAuth, login } })
    await user.type(screen.getByLabelText(/E-posta/), 'cem@x.com')
    await user.type(screen.getByLabelText(/^Parola/, { selector: 'input' }), 'Gizli-1234')
    await user.click(screen.getByRole('button', { name: 'Giriş Yap' }))
    await waitFor(() => expect(resendVerification).toHaveBeenCalledWith('cem@x.com'))
    await waitFor(() => expect(navigate).toHaveBeenCalledWith('/eposta-dogrula?email=cem%40x.com', { state: { emailSent: true, from: undefined } }))
  })

  it('kod 6 haneye ulaşınca doğrular; yanlış kodda sunucu mesajını gösterir', async () => {
    const user = userEvent.setup()
    const verifyEmail = vi.fn()
      .mockRejectedValueOnce(apiError(400, { detail: 'Kod hatalı. 4 deneme hakkınız kaldı.', code: 'invalid_code', errors: {} }))
      .mockResolvedValueOnce({ first_name: 'Cem', last_name: 'Kaya' })
    renderWithProviders(<VerifyEmail />, { route: '/eposta-dogrula?email=cem%40x.com', auth: { ...guestAuth, verifyEmail } })
    expect(screen.getByText('cem@x.com')).toBeInTheDocument()
    const submit = screen.getByRole('button', { name: 'Doğrula ve Devam Et' })
    const input = screen.getByLabelText(/Doğrulama kodu/)
    await user.type(input, '12a34')
    expect(input).toHaveValue('1234')
    expect(submit).toBeDisabled()
    await user.type(input, '569')
    expect(input).toHaveValue('123456')
    await user.click(submit)
    expect(await screen.findByRole('alert')).toHaveTextContent('4 deneme hakkınız kaldı')
    await user.click(submit)
    await waitFor(() => expect(verifyEmail).toHaveBeenLastCalledWith('cem@x.com', '123456'))
    expect(verifyEmail).toHaveBeenCalledTimes(2)
  })

  it('yeniden gönder: bekleme süresi dolunca kod ister', async () => {
    const user = userEvent.setup()
    resendVerification.mockResolvedValue({ detail: 'ok' })
    renderWithProviders(<VerifyEmail />, { route: '/eposta-dogrula?email=cem%40x.com' })
    await user.click(screen.getByRole('button', { name: 'Kodu yeniden gönder' }))
    expect(resendVerification).toHaveBeenCalledWith('cem@x.com')
    expect(await screen.findByRole('button', { name: /Kodu yeniden gönder \(\d+ sn\)/ })).toBeDisabled()
  })
})

describe('İki adımlı giriş', () => {
  const STATE = { challenge: 'bilet-1', email: 'cem@gmail.com', emailSent: true, from: { pathname: '/hesabim/profil' } }

  it('parola doğruysa kod ekranına bilet ve dönüş sayfasıyla gider', async () => {
    const user = userEvent.setup()
    const login = vi.fn().mockResolvedValue({ codeRequired: true, challenge: 'bilet-1', email: 'cem@gmail.com', emailSent: true })
    renderWithProviders(<Login />, { auth: { ...guestAuth, login } })
    await user.type(screen.getByLabelText(/E-posta/), 'cem@gmail.com')
    await user.type(screen.getByLabelText(/^Parola/, { selector: 'input' }), 'Gizli-1234')
    await user.click(screen.getByRole('button', { name: 'Giriş Yap' }))
    await waitFor(() => expect(navigate).toHaveBeenCalledWith('/giris/kod', {
      state: { challenge: 'bilet-1', email: 'cem@gmail.com', emailSent: true, from: undefined },
    }))
  })

  it('bilet yoksa giriş sayfasına döner', () => {
    renderWithProviders(
      <Routes>
        <Route path="/giris/kod" element={<LoginCode />} />
        <Route path="/giris" element={<p>giriş sayfası</p>} />
      </Routes>,
      { route: '/giris/kod' },
    )
    expect(screen.getByText('giriş sayfası')).toBeInTheDocument()
    expect(screen.queryByLabelText(/Doğrulama kodu/)).not.toBeInTheDocument()
  })

  it('kodu biletle doğrular, yeniden gönderir', async () => {
    const user = userEvent.setup()
    const verifyLogin = vi.fn().mockResolvedValue({ first_name: 'Cem', last_name: 'K' })
    resendLoginCode.mockResolvedValue({ detail: 'ok' })
    renderWithProviders(<MemoryLoginCode state={STATE} />, { auth: { ...guestAuth, verifyLogin } })
    expect(screen.getByText('cem@gmail.com')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Kodu yeniden gönder \(\d+ sn\)/ })).toBeDisabled()
    await user.type(screen.getByLabelText(/Doğrulama kodu/), '654321')
    await user.click(screen.getByRole('button', { name: 'Doğrula ve Devam Et' }))
    await waitFor(() => expect(verifyLogin).toHaveBeenCalledWith('bilet-1', '654321'))
  })

  it('bilet süresi dolduysa girişe geri gönderir', async () => {
    const user = userEvent.setup()
    const verifyLogin = vi.fn().mockRejectedValue(apiError(400, { detail: 'Giriş oturumunun süresi doldu. Lütfen tekrar giriş yapın.', code: 'login_expired', errors: {} }))
    renderWithProviders(<MemoryLoginCode state={STATE} />, { auth: { ...guestAuth, verifyLogin } })
    await user.type(screen.getByLabelText(/Doğrulama kodu/), '654321')
    await user.click(screen.getByRole('button', { name: 'Doğrula ve Devam Et' }))
    await waitFor(() => expect(navigate).toHaveBeenCalledWith('/giris', { replace: true, state: { from: STATE.from } }))
  })
})

function MemoryLoginCode({ state }) {
  return (
    <Routes location={{ pathname: '/giris/kod', state }}>
      <Route path="/giris/kod" element={<LoginCode />} />
    </Routes>
  )
}
