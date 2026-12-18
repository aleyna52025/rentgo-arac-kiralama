import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { listAvailableVehicles, listVehicles } from '../../api/vehicles'
import { renderWithProviders } from '../../test/renderWithProviders'
import { BRANCHES, CATEGORIES, makeVehicle, page } from '../../test/fixtures'
import Vehicles from './Vehicles'

vi.mock('../../api/vehicles', () => ({
  listVehicles: vi.fn(),
  listAvailableVehicles: vi.fn(),
  listBranches: vi.fn(async () => BRANCHES),
  listCategories: vi.fn(async () => CATEGORIES),
}))

function LocationProbe() {
  const { search } = useLocation()
  return <output data-testid="url">{search}</output>
}

const renderPage = (route) =>
  renderWithProviders(
    <>
      <Routes><Route path="/araclar" element={<Vehicles />} /></Routes>
      <LocationProbe />
    </>,
    { route },
  )

describe('Araç listesi sayfası', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    listVehicles.mockResolvedValue(page([makeVehicle(), makeVehicle({ id: 2, model: 'Clio', brand: 'Renault', daily_price: '950.00' })], { count: 2 }))
    listAvailableVehicles.mockResolvedValue(page([makeVehicle()]))
  })

  it('URL’deki filtreleri API’ye aktarır (paylaşılabilir bağlantı)', async () => {
    renderPage('/araclar?transmission=automatic&category=2&min_price=1000&page=2&ordering=-daily_price')
    await waitFor(() => expect(listVehicles).toHaveBeenCalled())
    expect(listVehicles).toHaveBeenCalledWith(expect.objectContaining({
      transmission: 'automatic', category: '2', min_price: '1000', page: '2', ordering: '-daily_price', page_size: 12,
    }))
    expect(listAvailableVehicles).not.toHaveBeenCalled()
  })

  it('araç kartlarını ve fiyatları gösterir', async () => {
    renderPage('/araclar')
    expect(await screen.findByText('Fiat Egea')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Fiat Egea detayları/ })).toHaveAttribute('href', '/araclar/1')
    expect(screen.getByText('2', { selector: 'strong' })).toBeInTheDocument()
  })

  it('tarih seçiliyse yalnızca müsait araç ucunu kullanır ve tarihi detay bağlantısına taşır', async () => {
    renderPage('/araclar?start=2030-05-10&end=2030-05-14&pickup_branch=1&return_branch=1')
    await waitFor(() => expect(listAvailableVehicles).toHaveBeenCalled())
    expect(listAvailableVehicles).toHaveBeenCalledWith(expect.objectContaining({ start: '2030-05-10', end: '2030-05-14', pickup_branch: '1' }))
    expect(listAvailableVehicles.mock.calls[0][0]).not.toHaveProperty('return_branch')
    expect(listVehicles).not.toHaveBeenCalled()
    const link = await screen.findByRole('link', { name: /Fiat Egea detayları/ })
    expect(link.getAttribute('href')).toContain('/araclar/1?start=2030-05-10&end=2030-05-14')
  })

  it('filtre seçilince URL güncellenir ve sayfa 1’e döner', async () => {
    const user = userEvent.setup()
    renderPage('/araclar?page=3')
    await screen.findByText('Fiat Egea')
    await user.click(screen.getByLabelText('Dizel'))
    await waitFor(() => expect(screen.getByTestId('url')).toHaveTextContent('fuel=diesel'))
    expect(screen.getByTestId('url').textContent).not.toContain('page=')
    await waitFor(() => expect(listVehicles).toHaveBeenLastCalledWith(expect.objectContaining({ fuel: 'diesel' })))
  })

  it('sonuç yoksa anlaşılır mesaj verir ve filtreleri temizletir', async () => {
    const user = userEvent.setup()
    listVehicles.mockResolvedValue(page([], { count: 0 }))
    renderPage('/araclar?fuel=electric&body_type=van')
    expect(await screen.findByText('Aramanıza uygun araç bulunamadı')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Filtreleri temizle' }))
    await waitFor(() => expect(screen.getByTestId('url').textContent).toBe(''))
  })

  it('müsait araç yoksa sunucunun mesajını gösterir', async () => {
    listAvailableVehicles.mockResolvedValue(page([], { count: 0, message: 'Seçtiğiniz tarih aralığına uygun müsait araç bulunamadı.' }))
    renderPage('/araclar?start=2030-05-10&end=2030-05-14&pickup_branch=1')
    expect(await screen.findByText(/müsait araç bulunamadı/)).toBeInTheDocument()
  })

  it('hata durumunda sunucunun tarih hatasını gösterir ve tekrar dene sunar', async () => {
    const user = userEvent.setup()
    listAvailableVehicles.mockRejectedValueOnce({ isAxiosError: true, response: { status: 400, data: { detail: 'Girilen bilgilerde hata var.', code: 'validation_error', errors: { start: ['Başlangıç tarihi geçmişte olamaz.'] } } } })
    renderPage('/araclar?start=2020-01-01&end=2020-01-05')
    const alert = await screen.findByRole('alert')
    expect(within(alert).getByText('Başlangıç tarihi geçmişte olamaz.')).toBeInTheDocument()
    await user.click(within(alert).getByRole('button', { name: 'Tekrar dene' }))
    await waitFor(() => expect(listAvailableVehicles).toHaveBeenCalledTimes(2))
  })
})
