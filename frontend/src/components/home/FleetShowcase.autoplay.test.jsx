import { fireEvent, screen, waitFor } from '@testing-library/react'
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

const endAnimation = (el) => fireEvent(el, new Event('webkitAnimationEnd', { bubbles: true }))

const activeTitle = () => screen.getByRole('heading', { level: 3 })

describe('FleetShowcase otomatik oynatma (hareket açık)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    stubReducedMotion(false)
    vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver)
    listVehicles.mockResolvedValue(page(FLEET))
  })
  afterEach(() => vi.unstubAllGlobals())

  it('etkin çubuk dolunca (animationend) sıradaki araca kendiliğinden geçer', async () => {
    const { container } = renderWithProviders(<FleetShowcase />)
    await screen.findByRole('heading', { level: 3, name: 'Fiat Egea' })
    const bar = container.querySelector('.animate-fill-bar')
    expect(bar).not.toBeNull()
    expect(bar).toHaveStyle({ animationPlayState: 'running' })
    endAnimation(bar)
    await waitFor(() => expect(activeTitle()).toHaveTextContent('Skoda Octavia'), { timeout: 4000 })
  })

  it('fare üzerine gelince oynatma durur, ayrılınca devam eder', async () => {
    const user = userEvent.setup()
    const { container } = renderWithProviders(<FleetShowcase />)
    await screen.findByRole('heading', { level: 3, name: 'Fiat Egea' })
    const region = screen.getByRole('region', { name: 'Filomuz' })
    await user.hover(region)
    await waitFor(() => expect(container.querySelector('.animate-fill-bar')).toHaveStyle({ animationPlayState: 'paused' }))
    endAnimation(container.querySelector('.animate-fill-bar'))
    expect(activeTitle()).toHaveTextContent('Fiat Egea')
    await user.unhover(region)
    await waitFor(() => expect(container.querySelector('.animate-fill-bar')).toHaveStyle({ animationPlayState: 'running' }))
  })
})
