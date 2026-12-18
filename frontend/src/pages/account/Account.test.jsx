import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createReview, listMyMessages, sendMessage } from '../../api/account'
import { cancelReservation, getReservation, listReservations } from '../../api/reservations'
import { BRANCHES, page } from '../../test/fixtures'
import { customerAuth, renderWithProviders } from '../../test/renderWithProviders'
import MyReservationDetail from './MyReservationDetail'
import MyReservations from './MyReservations'

vi.mock('../../api/reservations', () => ({ listReservations: vi.fn(), getReservation: vi.fn(), cancelReservation: vi.fn() }))
vi.mock('../../api/account', () => ({ listMyMessages: vi.fn(), sendMessage: vi.fn(), createReview: vi.fn() }))

const makeReservation = (over = {}) => ({
  id: 26, user: { id: 3, email: 'cem@x.com', first_name: 'Cem', last_name: 'Müşteri' },
  vehicle: { id: 7, brand: 'Dacia', model: 'Duster', plate: '34 ABC 104', image: null, daily_price: '1700.00' },
  pickup_branch: BRANCHES[1], return_branch: BRANCHES[1], start_date: '2030-05-10', end_date: '2030-05-12', days: 2,
  status: 'pending', status_display: 'Beklemede', extras: [], coupon_code: null, base_price: '3400.00', extras_price: '0.00',
  discount_amount: '0.00', total_price: '3400.00', is_paid: false, has_review: false, return_km: null, damage_note: '',
  reject_reason: '', created_at: '2030-05-01T10:00:00Z', updated_at: '2030-05-01T10:00:00Z', ...over,
})

const renderDetail = () =>
  renderWithProviders(
    <Routes><Route path="/hesabim/rezervasyonlar/:id" element={<MyReservationDetail />} /></Routes>,
    { route: '/hesabim/rezervasyonlar/26', auth: customerAuth },
  )

describe('Rezervasyonlarım', () => {
  beforeEach(() => vi.clearAllMocks())

  it('aktif rezervasyonları listeler; sekme değişince durum süzgeci değişir', async () => {
    const user = userEvent.setup()
    listReservations.mockResolvedValue(page([makeReservation()]))
    renderWithProviders(<MyReservations />, { route: '/hesabim/rezervasyonlarim', auth: customerAuth })
    expect(await screen.findByRole('link', { name: 'Dacia Duster' })).toHaveAttribute('href', '/hesabim/rezervasyonlar/26')
    expect(screen.getByText('Beklemede')).toBeInTheDocument()
    expect(listReservations).toHaveBeenCalledWith(expect.objectContaining({ statuses: 'pending,approved,delivered', page: 1 }))
    await user.click(screen.getByRole('tab', { name: 'Geçmiş' }))
    await waitFor(() => expect(listReservations).toHaveBeenLastCalledWith(expect.objectContaining({ statuses: 'completed,cancelled' })))
  })

  it('rezervasyon yoksa araçlara yönlendirir', async () => {
    listReservations.mockResolvedValue(page([]))
    renderWithProviders(<MyReservations />, { route: '/hesabim/rezervasyonlarim', auth: customerAuth })
    expect(await screen.findByText('Henüz rezervasyonunuz yok')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Araçlara göz at' })).toHaveAttribute('href', '/araclar')
  })
})

describe('Rezervasyon detayı', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    listMyMessages.mockResolvedValue(page([]))
  })

  it('şube yanıtını gösterir ve yeni mesajı rezervasyona bağlı gönderir', async () => {
    const user = userEvent.setup()
    getReservation.mockResolvedValue(makeReservation())
    listMyMessages.mockResolvedValue(page([{ id: 1, subject: 'Teslim saati', message: 'Sabah alabilir miyim?', is_answered: true,
      reply: 'Evet, 08.00 uygun.', replied_at: '2030-05-02T09:00:00Z', created_at: '2030-05-01T09:00:00Z', reservation: 26, branch: BRANCHES[1] }]))
    sendMessage.mockResolvedValue({ id: 2 })
    renderDetail()
    expect(await screen.findByText('Evet, 08.00 uygun.')).toBeInTheDocument()
    expect(listMyMessages).toHaveBeenCalledWith(expect.objectContaining({ reservation: 26 }))
    await user.type(screen.getByLabelText(/Mesajınız/), 'İade saatini 18.00 yapabilir miyiz?')
    await user.click(screen.getByRole('button', { name: /Şubeye gönder/ }))
    await waitFor(() => expect(sendMessage).toHaveBeenCalledWith({ subject: 'Rezervasyon #26 hakkında', message: 'İade saatini 18.00 yapabilir miyiz?', reservation: 26 }))
  })

  it('kısa mesajı göndermez', async () => {
    const user = userEvent.setup()
    getReservation.mockResolvedValue(makeReservation())
    renderDetail()
    await user.type(await screen.findByLabelText(/Mesajınız/), 'kısa')
    await user.click(screen.getByRole('button', { name: /Şubeye gönder/ }))
    expect(await screen.findByText('Mesaj en az 10 karakter olmalı')).toBeInTheDocument()
    expect(sendMessage).not.toHaveBeenCalled()
  })

  it('tamamlanan kiralama için yorum gönderir', async () => {
    const user = userEvent.setup()
    getReservation.mockResolvedValue(makeReservation({ status: 'completed', status_display: 'Tamamlandı' }))
    createReview.mockResolvedValue({ id: 9 })
    renderDetail()
    await user.click(await screen.findByRole('button', { name: /Değerlendirmeyi gönder/ }))
    expect(await screen.findByText('Puan seçin')).toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: '4 yıldız' }))
    await user.type(screen.getByLabelText(/Yorumunuz/), 'Temiz ve sorunsuzdu.')
    await user.click(screen.getByRole('button', { name: /Değerlendirmeyi gönder/ }))
    await waitFor(() => expect(createReview).toHaveBeenCalledWith(7, { rating: 4, comment: 'Temiz ve sorunsuzdu.' }))
  })

  it('yorum yapılmışsa formu göstermez; iptal edilmiş rezervasyonda gerekçeyi gösterir', async () => {
    getReservation.mockResolvedValue(makeReservation({ status: 'cancelled', reject_reason: 'Araç bakımda' }))
    renderDetail()
    expect(await screen.findByText(/Araç bakımda/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Rezervasyonu iptal et/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Değerlendirmeyi gönder/ })).not.toBeInTheDocument()
  })

  it('beklemedeki rezervasyonu onayla iptal eder', async () => {
    const user = userEvent.setup()
    getReservation.mockResolvedValue(makeReservation())
    cancelReservation.mockResolvedValue(makeReservation({ status: 'cancelled' }))
    renderDetail()
    await user.click(await screen.findByRole('button', { name: /Rezervasyonu iptal et/ }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Evet, iptal et' }))
    await waitFor(() => expect(cancelReservation).toHaveBeenCalledWith('26'))
  })

  it('başkasının rezervasyonu (404) için anlaşılır mesaj verir', async () => {
    getReservation.mockRejectedValue({ isAxiosError: true, response: { status: 404, data: { detail: 'Bulunamadı.' } } })
    renderDetail()
    expect(await screen.findByText('Rezervasyon bulunamadı')).toBeInTheDocument()
  })
})
