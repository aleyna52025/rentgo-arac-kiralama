import { beforeEach, describe, expect, it, vi } from 'vitest'
import toast from 'react-hot-toast'
import { handleApiError, parseApiError } from './errors'

vi.mock('react-hot-toast', () => ({ default: { error: vi.fn(), success: vi.fn() } }))

const apiError = (status, data) => ({ isAxiosError: true, response: { status, data } })

describe('parseApiError', () => {
  it('backend formatını çözer: detail, code, alan hataları', () => {
    const parsed = parseApiError(
      apiError(400, { detail: 'Girilen bilgilerde hata var.', code: 'validation_error', errors: { email: ['Bu e-posta zaten kayıtlı.'] } }),
    )
    expect(parsed).toMatchObject({ status: 400, code: 'validation_error', message: 'Girilen bilgilerde hata var.' })
    expect(parsed.fieldErrors).toEqual({ email: ['Bu e-posta zaten kayıtlı.'] })
  })

  it('ağ hatasını (yanıt yok) anlaşılır mesaja çevirir', () => {
    const parsed = parseApiError({ isAxiosError: true, message: 'Network Error' })
    expect(parsed.isNetwork).toBe(true)
    expect(parsed.message).toMatch(/Sunucuya ulaşılamıyor/)
  })

  it('JSON olmayan 500 yanıtında iç ayrıntı göstermez', () => {
    const parsed = parseApiError(apiError(500, '<html>Traceback ...</html>'))
    expect(parsed.message).toBe('Sunucuda beklenmeyen bir hata oluştu. Lütfen daha sonra tekrar deneyin.')
  })

  it('tek string olarak gelen alan hatasını diziye çevirir', () => {
    const parsed = parseApiError(apiError(400, { detail: 'x', code: 'validation_error', errors: { phone: 'Geçersiz' } }))
    expect(parsed.fieldErrors.phone).toEqual(['Geçersiz'])
  })
})

describe('handleApiError', () => {
  beforeEach(() => vi.clearAllMocks())

  it('alan hatalarını forma yazar, toast göstermez', () => {
    const setError = vi.fn()
    const result = handleApiError(
      apiError(400, { detail: 'Hata', code: 'validation_error', errors: { email: ['Zaten kayıtlı'], password: ['Çok kısa'] } }),
      { setError, fields: ['email', 'password'] },
    )
    expect(setError).toHaveBeenCalledWith('email', { type: 'server', message: 'Zaten kayıtlı' })
    expect(setError).toHaveBeenCalledWith('password', { type: 'server', message: 'Çok kısa' })
    expect(toast.error).not.toHaveBeenCalled()
    expect(result.appliedToFields).toBe(2)
  })

  it('formda olmayan alan ve non_field_errors için toast gösterir', () => {
    const setError = vi.fn()
    handleApiError(
      apiError(400, { detail: 'Hata', code: 'validation_error', errors: { non_field_errors: ["'Premium' için en az 25 yaşında olmalısınız."], unknown: ['x'] } }),
      { setError, fields: ['email'] },
    )
    expect(setError).not.toHaveBeenCalled()
    expect(toast.error).toHaveBeenCalledWith("'Premium' için en az 25 yaşında olmalısınız.")
    expect(toast.error).toHaveBeenCalledWith('x')
  })

  it('alan hatası yoksa genel mesajı (detail) toast ile gösterir', () => {
    handleApiError(apiError(409, { detail: 'Araç seçilen tarihlerde müsait değil.', code: 'vehicle_unavailable', errors: {} }))
    expect(toast.error).toHaveBeenCalledWith('Araç seçilen tarihlerde müsait değil.')
  })

  it('silent: true ise toast göstermez', () => {
    handleApiError(apiError(404, { detail: 'Kayıt bulunamadı.', code: 'not_found', errors: {} }), { silent: true })
    expect(toast.error).not.toHaveBeenCalled()
  })
})
