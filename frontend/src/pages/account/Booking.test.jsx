import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createReservation, payReservation, quote, validateCoupon } from '../../api/reservations'
import { getVehicle, listAvailableVehicles } from '../../api/vehicles'
import { BRANCHES, makeVehicle, page } from '../../test/fixtures'
import { customerAuth, renderWithProviders } from '../../test/renderWithProviders'
import Booking from './Booking'

vi.mock('../../api/vehicles', () => ({
  getVehicle: vi.fn(), listAvailableVehicles: vi.fn(), listBranches: vi.fn(async () => BRANCHES),
  listExtraServices: vi.fn(async () => [{ id: 4, name: 'Tam kasko', description: 'Muafiyetsiz', price_per_day: '300.00', is_active: true }]),
}))
vi.mock('../../api/reservations', () => ({ quote: vi.fn(), createReservation: vi.fn(), payReservation: vi.fn(), validateCoupon: vi.fn() }))

const auth = { ...customerAuth, user: { ...customerAuth.user, birth_date: '1995-08-20', license_date: '2016-09-01' } }
const vehicle = makeVehicle()
const QUOTE = {
  days: 3, base_price: '3300.00', pricing_breakdown: [{ unit: 'daily', count: 3, price: '1100.00', subtotal: '3300.00' }],
  extras_price: '0.00', extras: [], subtotal: '3300.00', coupon_code: null, discount_amount: '0.00', total_price: '3300.00',
}
const reservation = {
  id: 40, vehicle: { id: 1, brand: 'Fiat', model: 'Egea', plate: '34 ABC 101', image: null }, pickup_branch: BRANCHES[0], return_branch: BRANCHES[0],
  start_date: '2030-05-10', end_date: '2030-05-13', days: 3, status: 'pending', total_price: '3300.00',
}

const renderBooking = (query = '?start=2030-05-10&end=2030-05-13') =>
  renderWithProviders(<Routes><Route path="/rezervasyon/:aracId" element={<Booking />} /></Routes>, { route: `/rezervasyon/1${query}`, auth })

async function goToPayment(user) {
  await user.click(await screen.findByRole('button', { name: 'Devam et' }, { timeout: 3000 }))
  await user.click(await screen.findByRole('button', { name: 'Devam et' }))
  await user.click(await screen.findByRole('button', { name: 'Ödemeye geç' }))
}

describe('Rezervasyon akışı', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getVehicle.mockResolvedValue(vehicle)
    listAvailableVehicles.mockResolvedValue(page([vehicle]))
    quote.mockResolvedValue(QUOTE)
  })

  it('tarihler bağlantıdan gelir; müsaitlik ve sunucu fiyatı gösterilir', async () => {
    renderBooking()
    expect(await screen.findByText('Araç seçtiğiniz tarihlerde müsait.')).toBeInTheDocument()
    const summary = screen.getByRole('complementary', { name: 'Rezervasyon özeti' })
    expect(await within(summary).findByText('Toplam')).toBeInTheDocument()
    expect(within(summary).getAllByText('₺3.300,00')).toHaveLength(2)
    expect(quote).toHaveBeenCalledWith(expect.objectContaining({ vehicle: 1, pickup_branch: 1, return_branch: 1, start_date: '2030-05-10', end_date: '2030-05-13' }))
  })

  it('araç doluysa devam edilemez', async () => {
    listAvailableVehicles.mockResolvedValue(page([]))
    renderBooking()
    expect(await screen.findByText(/seçtiğiniz tarihlerde dolu/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Devam et' })).toBeDisabled()
  })

  it('ek hizmet ve kupon fiyat isteğine eklenir; kartla ödeme sonrası onay gösterilir', async () => {
    const user = userEvent.setup()
    validateCoupon.mockResolvedValue({ code: 'HOSGELDIN10', discount_type: 'percent', value: '10.00' })
    createReservation.mockResolvedValue(reservation)
    payReservation.mockResolvedValue({ id: 1, method: 'card', status: 'success', card_last4: '4242', transaction_ref: 'RG-ABC', amount: '2970.00' })
    renderBooking()
    await user.click(await screen.findByRole('button', { name: 'Devam et' }, { timeout: 3000 }))
    await user.click(await screen.findByRole('checkbox', { name: /Tam kasko/ }))
    await user.click(screen.getByRole('button', { name: 'Devam et' }))
    await user.type(await screen.findByLabelText('Kupon kodu'), 'hosgeldin10')
    await user.click(screen.getByRole('button', { name: 'Uygula' }))
    expect(await screen.findByText(/uygulandı/)).toBeInTheDocument()
    await waitFor(() => expect(quote).toHaveBeenLastCalledWith(expect.objectContaining({ extras: [{ extra_service: 4, quantity: 1 }], coupon_code: 'HOSGELDIN10' })))
    await user.click(screen.getByRole('button', { name: 'Ödemeye geç' }))

    await user.type(screen.getByLabelText(/Kart numarası/), '4242424242424242')
    await user.type(screen.getByLabelText(/Son kullanma/), '1230')
    await user.type(screen.getByLabelText(/CVV/), '123')
    const submit = screen.getByRole('button', { name: /Rezervasyonu tamamla/ })
    expect(submit).toBeDisabled()
    await user.click(screen.getByRole('checkbox', { name: /Kiralama Koşulları/ }))
    await user.click(submit)
    await waitFor(() => expect(payReservation).toHaveBeenCalledWith(40, { method: 'card', card_number: '4242424242424242', card_expiry: '12/30', card_cvv: '123' }))
    expect(createReservation).toHaveBeenCalledWith(expect.objectContaining({ coupon_code: 'HOSGELDIN10' }))
    expect(await screen.findByRole('heading', { name: 'Rezervasyon talebiniz alındı' })).toBeInTheDocument()
    expect(screen.getByText('RG-ABC')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Rezervasyonu görüntüle' })).toHaveAttribute('href', '/hesabim/rezervasyonlar/40')
  })

  it('kart reddedilirse rezervasyon tekrar oluşturulmaz; nakit ile tamamlanır', async () => {
    const user = userEvent.setup()
    createReservation.mockResolvedValue(reservation)
    payReservation
      .mockRejectedValueOnce({ isAxiosError: true, response: { status: 400, data: { detail: 'Ödeme reddedildi. Kart bilgilerinizi kontrol edin.', code: 'payment_failed', errors: {} } } })
      .mockResolvedValueOnce({ id: 2, method: 'cash', status: 'success', card_last4: '', transaction_ref: 'RG-NAKIT', amount: '3300.00' })
    renderBooking()
    await goToPayment(user)
    await user.type(screen.getByLabelText(/Kart numarası/), '4000000000000002')
    await user.type(screen.getByLabelText(/Son kullanma/), '1230')
    await user.type(screen.getByLabelText(/CVV/), '123')
    await user.click(screen.getByRole('checkbox', { name: /Kiralama Koşulları/ }))
    await user.click(screen.getByRole('button', { name: /Rezervasyonu tamamla/ }))
    expect(await screen.findByText(/oluşturuldu ancak ödeme alınamadı/)).toBeInTheDocument()

    await user.click(screen.getByRole('radio', { name: /Şubede nakit/ }))
    await user.click(screen.getByRole('button', { name: 'Ödemeyi tekrar dene' }))
    await waitFor(() => expect(payReservation).toHaveBeenLastCalledWith(40, { method: 'cash' }))
    expect(createReservation).toHaveBeenCalledTimes(1)
    expect(await screen.findByText('RG-NAKIT')).toBeInTheDocument()
  })

  it('sunucunun kural hatasını (yaş) gösterir', async () => {
    const user = userEvent.setup()
    createReservation.mockRejectedValue({ isAxiosError: true, response: { status: 400, data: { detail: 'Hata', code: 'validation_error', errors: { non_field_errors: ["'Premium' kategorisi için en az 25 yaşında olmalısınız."] } } } })
    renderBooking()
    await goToPayment(user)
    await user.click(screen.getByRole('radio', { name: /Şubede nakit/ }))
    await user.click(screen.getByRole('checkbox', { name: /Kiralama Koşulları/ }))
    await user.click(screen.getByRole('button', { name: /Rezervasyonu tamamla/ }))
    await waitFor(() => expect(createReservation).toHaveBeenCalled())
    expect(payReservation).not.toHaveBeenCalled()
  })
})
