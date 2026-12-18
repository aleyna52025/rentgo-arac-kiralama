import { render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { tokenStore } from './api/tokenStore'
import { BRANCHES, CATEGORIES, makeVehicle, page } from './test/fixtures'

vi.mock('./api/vehicles', () => ({
  listVehicles: vi.fn(async () => page([makeVehicle(), makeVehicle({ id: 2, model: 'Clio', brand: 'Renault' })])),
  listAvailableVehicles: vi.fn(async () => page([makeVehicle()])),
  listBranches: vi.fn(async () => BRANCHES),
  listCategories: vi.fn(async () => CATEGORIES),
  listExtraServices: vi.fn(async () => []),
  listVehicleReviews: vi.fn(async () => page([])),
  getVehicle: vi.fn(async (id) => makeVehicle({ id: Number(id) })),
  createReview: vi.fn(),
}))

const open = (path) => {
  window.history.pushState({}, '', path)
  return render(<App />)
}

describe('App (duman testi)', () => {
  beforeEach(() => tokenStore.clear())

  it('ana sayfa: hero, rezervasyon paneli, filo vitrini, menü ve alt bilgi', async () => {
    open('/')
    expect(await screen.findByRole('heading', { level: 1, name: 'Araç Kiralama' }, { timeout: 5000 })).toBeInTheDocument()
    expect(screen.getByRole('form', { name: 'Araç arama formu' })).toBeInTheDocument()
    expect(await screen.findByRole('heading', { level: 2, name: 'Neden RentGo?' })).toBeInTheDocument()
    expect(await screen.findAllByText('Fiat Egea')).not.toHaveLength(0)
    const nav = screen.getByRole('navigation', { name: 'Ana menü' })
    expect(nav).toHaveTextContent('Filomuz')
    expect(nav).toHaveTextContent('Kampanyalar')
    expect(screen.getByRole('link', { name: 'Giriş Yap' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Üye Ol' })).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toHaveTextContent('Gizlilik Politikası')
    expect(screen.getByRole('link', { name: 'İçeriğe geç' })).toHaveAttribute('href', '#icerik')
  })

  it('araç listesi ve detay sayfası çizilir', async () => {
    const { unmount } = open('/araclar')
    expect(await screen.findByRole('heading', { level: 1, name: 'Araçlarımız' })).toBeInTheDocument()
    unmount()
    open('/araclar/1')
    expect(await screen.findByRole('heading', { level: 1, name: 'Fiat Egea' })).toBeInTheDocument()
    expect(screen.getByRole('complementary', { name: 'Rezervasyon' })).toBeInTheDocument()
    expect(screen.getByRole('table')).toHaveTextContent('Bulunduğu şube')
  })

  it.each([
    ['/giris', 'Giriş yap'],
    ['/kayit', 'Hesap oluştur'],
    ['/sss', 'Sıkça Sorulan Sorular'],
    ['/iletisim', 'İletişim'],
    ['/hakkimizda', /Kiralamayı sade/],
    ['/kiralama-kosullari', 'Kiralama Koşulları'],
    ['/kvkk', 'KVKK Aydınlatma Metni'],
    ['/gizlilik', 'Gizlilik Politikası'],
  ])('%s sayfası açılır', async (path, heading) => {
    open(path)
    expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument()
  })

  it('olmayan adres 404 sayfasını gösterir', async () => {
    open('/boyle-bir-sayfa-yok')
    expect(await screen.findByRole('heading', { name: 'Aradığınız sayfa bulunamadı' })).toBeInTheDocument()
  })

  it('misafir yönetim paneline girmeye çalışırsa giriş sayfasına yönlendirilir', async () => {
    open('/yonetim/araclar')
    expect(await screen.findByRole('heading', { level: 1, name: 'Giriş yap' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/giris')
  })

  it('bileşen vitrini (/_ui) tüm ortak bileşenlerle hatasız çizilir', async () => {
    open('/_ui')
    expect(await screen.findByRole('heading', { name: 'Tasarım sistemi' })).toBeInTheDocument()
    await waitFor(() => expect(screen.getByLabelText(/Başlangıç tarihi/)).toBeInTheDocument())
    expect(screen.getByRole('table')).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Sayfalama' })).toBeInTheDocument()
  })
})
