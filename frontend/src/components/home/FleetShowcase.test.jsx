import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { listVehicles } from '../../api/vehicles'
import { makeVehicle, page } from '../../test/fixtures'
import { renderWithProviders } from '../../test/renderWithProviders'
import FleetShowcase from './FleetShowcase'

vi.mock('../../api/vehicles', () => ({ listVehicles: vi.fn() }))

const FLEET = [
  makeVehicle({ id: 1, brand: 'Fiat', model: 'Egea', mileage: 18400 }),
  makeVehicle({ id: 2, brand: 'Skoda', model: 'Octavia', mileage: 27600, category: { id: 2, name: 'Konfor', min_age: 21, min_license_years: 2 } }),
  makeVehicle({ id: 3, brand: 'Dacia', model: 'Duster', mileage: 38150, category: { id: 3, name: 'SUV', min_age: 23, min_license_years: 3 } }),
  makeVehicle({ id: 4, brand: 'Mercedes', model: 'C200', mileage: 11200, category: { id: 4, name: 'Premium', min_age: 25, min_license_years: 5 } }),
  makeVehicle({ id: 9, brand: 'Bilinmeyen', model: 'Araba' }),
]

function stubReducedMotion(reduce) {
  window.matchMedia = vi.fn().mockImplementation((query) => ({
    matches: reduce && query.includes('prefers-reduced-motion'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
  }))
}

class FakeIntersectionObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

const activeTitle = () => screen.getByRole('heading', { level: 3 })

describe('FleetShowcase (filo vitrini)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver)
    listVehicles.mockResolvedValue(page(FLEET))
  })
  afterEach(() => vi.unstubAllGlobals())

  describe('hareket azaltma açıkken (anlık geçiş)', () => {
    beforeEach(() => stubReducedMotion(true))

    it('yalnızca görseli olan araçları gösterir; ilkinin bilgilerini ve km değerini yazar', async () => {
      renderWithProviders(<FleetShowcase />)
      expect(await screen.findByRole('heading', { level: 3, name: 'Fiat Egea' })).toBeInTheDocument()
      expect(screen.getByText(/18\.400 km/)).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Ekonomi Araçlarını Gör' })).toHaveAttribute('href', '/araclar?category=1')
      expect(screen.getAllByRole('tab')).toHaveLength(4)
      expect(screen.queryByText('Bilinmeyen Araba')).not.toBeInTheDocument()
    })

    it('sonraki / önceki okları araçları döngüsel değiştirir', async () => {
      const user = userEvent.setup()
      renderWithProviders(<FleetShowcase />)
      await screen.findByRole('heading', { level: 3, name: 'Fiat Egea' })
      await user.click(screen.getByRole('button', { name: 'Sonraki araç' }))
      await waitFor(() => expect(activeTitle()).toHaveTextContent('Skoda Octavia'))
      expect(screen.getByText(/27\.600 km/)).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: 'Önceki araç' }))
      await waitFor(() => expect(activeTitle()).toHaveTextContent('Fiat Egea'))
      await user.click(screen.getByRole('button', { name: 'Önceki araç' }))
      await waitFor(() => expect(activeTitle()).toHaveTextContent('Mercedes C200'))
    })

    it('klavye ok tuşları ve çubuk (sekme) tıklaması çalışır', async () => {
      const user = userEvent.setup()
      renderWithProviders(<FleetShowcase />)
      await screen.findByRole('heading', { level: 3, name: 'Fiat Egea' })
      const region = screen.getByRole('region', { name: 'Filomuz' })
      fireEvent.keyDown(region, { key: 'ArrowRight' })
      await waitFor(() => expect(activeTitle()).toHaveTextContent('Skoda Octavia'))
      await user.click(screen.getByRole('tab', { name: 'Mercedes C200' }))
      await waitFor(() => expect(activeTitle()).toHaveTextContent('Mercedes C200'))
      expect(screen.getByRole('tab', { name: 'Mercedes C200' })).toHaveAttribute('aria-selected', 'true')
    })

    it('yalnızca etkin slayt ekran okuyucuya açıktır ve görsel alt metni taşır', async () => {
      renderWithProviders(<FleetShowcase />)
      await screen.findByRole('heading', { level: 3, name: 'Fiat Egea' })
      const slides = screen.getAllByRole('group', { hidden: true })
      expect(slides).toHaveLength(4)
      expect(slides.filter((s) => s.getAttribute('aria-hidden') === 'false')).toHaveLength(1)
      expect(screen.getByRole('img', { name: 'Fiat Egea' })).toBeInTheDocument()
    })

    it('hareket azaltma tercihinde otomatik oynatma yoktur (çubuk animasyonsuz)', async () => {
      const { container } = renderWithProviders(<FleetShowcase />)
      await screen.findByRole('heading', { level: 3, name: 'Fiat Egea' })
      expect(container.querySelector('.animate-fill-bar')).toBeNull()
    })
  })

  it('görseli olan araç yoksa bölüm hiç çizilmez', async () => {
    stubReducedMotion(true)
    listVehicles.mockResolvedValue(page([makeVehicle({ id: 9, brand: 'Bilinmeyen', model: 'Araba' })]))
    const { container } = renderWithProviders(<FleetShowcase />)
    await waitFor(() => expect(listVehicles).toHaveBeenCalled())
    expect(within(container).queryByRole('region')).not.toBeInTheDocument()
  })
})
