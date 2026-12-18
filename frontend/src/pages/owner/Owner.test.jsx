import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createApplication, getCommission, getOwnerSummary, listMyApplications, listOwnerRentals, registerOwner, withdrawApplication,
} from '../../api/owner'
import { BRANCHES, CATEGORIES, page } from '../../test/fixtures'
import { guestAuth, renderWithProviders } from '../../test/renderWithProviders'
import OwnerProgram from '../public/OwnerProgram'
import { Applications, Dashboard, NewApplication, Rentals } from './OwnerPages'

vi.mock('../../api/owner', () => ({
  registerOwner: vi.fn(), getCommission: vi.fn(), getOwnerSummary: vi.fn(), listMyApplications: vi.fn(),
  withdrawApplication: vi.fn(), listOwnerRentals: vi.fn(), createApplication: vi.fn(),
}))
vi.mock('../../api/vehicles', () => ({
  listBranches: vi.fn(async () => BRANCHES), listCategories: vi.fn(async () => CATEGORIES),
}))

const navigate = vi.fn()
vi.mock('react-router-dom', async (orig) => ({ ...(await orig()), useNavigate: () => navigate }))

const ownerAuth = {
  ...guestAuth, status: 'authenticated', isAuthenticated: true, role: 'owner',
  user: { id: 40, email: 'arac.sahibi@example.com', first_name: 'Murat', last_name: 'Yılmaz', role: 'owner', branch: null },
}

const app = (over = {}) => ({
  id: 9, status: 'pending', branch: BRANCHES[1], category: 'Ekonomi', brand: 'Hyundai', model: 'i20', year: 2022,
  plate: '34 NRS 215', transmission_display: 'Otomatik', fuel_display: 'Benzin', seats: 5, body_type_display: 'Hatchback',
  mileage: 21400, daily_price: '1900.00', commission_rate: '20.00', commission_amount: '380.00', owner_daily_earning: '1520.00',
  photo: 'http://x/media/i20.webp', note: '', review_note: '', reviewed_at: null, owner: null, vehicle: null,
  created_at: '2030-05-01T09:00:00Z', ...over,
})

const SUMMARY = {
  applications_by_status: { pending: 1, approved: 1, rejected: 0, withdrawn: 0 }, vehicles_in_fleet: 1, vehicles_rented_now: 0,
  completed_rentals: 1, active_rentals: 0, upcoming_rentals: 1, gross_revenue: '4950.00', commission_total: '990.00',
  net_earnings: '3960.00', expected_earnings: '5280.00', commission_rate: '20.00',
}

describe('Araç sahibi', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getCommission.mockResolvedValue({ commission_rate: '20.00' })
  })

  it('tanıtım sayfası: kazanç hesabı komisyonu düşer, kayıt sonrası yeni başvuruya gider', async () => {
    const user = userEvent.setup()
    const login = vi.fn()
    registerOwner.mockResolvedValue({ id: 50, role: 'owner', email: 'deniz@x.com', email_sent: true })
    renderWithProviders(<OwnerProgram />, { auth: { ...guestAuth, login } })
    expect(await screen.findByText(/17\.280,00/)).toBeInTheDocument()

    await user.type(screen.getByLabelText(/^Ad/), 'Deniz')
    await user.type(screen.getByLabelText(/^Soyad/), 'Aksoy')
    await user.type(screen.getByLabelText(/^E-posta/), 'deniz@x.com')
    await user.type(screen.getByLabelText(/^Cep telefonu/), '0532 123 45 67')
    await user.type(screen.getByLabelText(/^Parola\s*\*?$/), 'Guclu.Parola1')
    await user.type(screen.getByLabelText(/^Parola \(tekrar\)/), 'Guclu.Parola1')
    await user.click(screen.getByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: 'Araç sahibi hesabı oluştur' }))
    await waitFor(() => expect(registerOwner).toHaveBeenCalledWith(expect.objectContaining({ email: 'deniz@x.com', phone: '0532 123 45 67' })))
    expect(login).not.toHaveBeenCalled()
    expect(navigate).toHaveBeenCalledWith('/eposta-dogrula?email=deniz%40x.com', {
      state: { emailSent: true, from: { pathname: '/arac-sahibi/basvurular/yeni' } },
    })
  })

  it('özet: net ve beklenen kazancı gösterir', async () => {
    getOwnerSummary.mockResolvedValue(SUMMARY)
    listMyApplications.mockResolvedValue(page([]))
    listOwnerRentals.mockResolvedValue(page([]))
    renderWithProviders(<Dashboard />, { auth: ownerAuth })
    expect(await screen.findByRole('link', { name: /Net kazancınız\s*₺3\.960,00/ })).toHaveAttribute('href', '/arac-sahibi/kiralamalar?durum=completed')
    expect(screen.getByRole('link', { name: /Beklenen kazanç\s*₺5\.280,00/ })).toBeInTheDocument()
    expect(screen.getByText(/−₺990,00/)).toBeInTheDocument()
  })

  it('başvurular: ret gerekçesini gösterir, incelemedekini geri çeker', async () => {
    const user = userEvent.setup()
    listMyApplications.mockResolvedValue(page([app(), app({ id: 8, status: 'rejected', plate: '34 AA 1', review_note: 'Araç çok eski' })]))
    withdrawApplication.mockResolvedValue(app({ status: 'withdrawn' }))
    renderWithProviders(<Applications />, { route: '/arac-sahibi/basvurular', auth: ownerAuth })
    expect(await screen.findByText('Araç çok eski')).toBeInTheDocument()
    const buttons = screen.getAllByRole('button', { name: 'Başvuruyu geri çek' })
    expect(buttons).toHaveLength(1)
    await user.click(buttons[0])
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Evet, geri çek' }))
    await waitFor(() => expect(withdrawApplication).toHaveBeenCalledWith(9))
  })

  it('yeni başvuru: zorunlu alanları denetler, fotoğrafla gönderir', async () => {
    const user = userEvent.setup()
    createApplication.mockResolvedValue(app())
    renderWithProviders(<NewApplication />, { route: '/arac-sahibi/basvurular/yeni', auth: ownerAuth })
    await screen.findByRole('option', { name: 'Kadıköy · İstanbul' })
    await user.click(screen.getByRole('button', { name: 'Başvuruyu gönder' }))
    expect(await screen.findByText('Aracınızın bir fotoğrafını ekleyin')).toBeInTheDocument()
    expect(createApplication).not.toHaveBeenCalled()

    await user.selectOptions(screen.getByLabelText(/Aracı teslim edeceğiniz şube/), '2')
    await user.type(screen.getByLabelText(/^Marka/), 'Hyundai')
    await user.type(screen.getByLabelText(/^Model\s*\*?$/), 'i20')
    await user.type(screen.getByLabelText(/Model yılı/), '2022')
    await user.type(screen.getByLabelText(/^Plaka/), '34 nrs 215')
    await user.selectOptions(screen.getByLabelText(/Araç sınıfı/), '1')
    await user.selectOptions(screen.getByLabelText(/Kasa tipi/), 'hatchback')
    await user.selectOptions(screen.getByLabelText(/^Vites/), 'automatic')
    await user.selectOptions(screen.getByLabelText(/^Yakıt/), 'petrol')
    await user.type(screen.getByLabelText(/Güncel kilometre/), '21400')
    await user.type(screen.getByLabelText(/Günlük kiralama bedeli/), '1900')
    expect(screen.getByText(/1\.520,00/)).toBeInTheDocument()
    const file = new File(['x'], 'i20.png', { type: 'image/png' })
    await user.upload(screen.getByLabelText(/Aracın fotoğrafı/), file)
    await user.click(screen.getByRole('button', { name: 'Başvuruyu gönder' }))
    await waitFor(() => expect(createApplication).toHaveBeenCalledWith(expect.objectContaining({
      branch: '2', category: '1', brand: 'Hyundai', plate: '34 NRS 215', daily_price: '1900', photo: file,
    })))
    expect(navigate).toHaveBeenCalledWith('/arac-sahibi/basvurular')
  })

  it('kiralamalar: komisyon ve kazancı gösterir, müşteri bilgisi yoktur', async () => {
    listOwnerRentals.mockResolvedValue(page([{
      id: 70, vehicle: { id: 13, brand: 'Renault', model: 'Clio', plate: '34 KLM 482' }, pickup_branch: 'Kadıköy', return_branch: 'Kadıköy',
      start_date: '2030-04-01', end_date: '2030-04-04', days: 3, status: 'completed', status_display: 'Tamamlandı',
      rental_fee: '4950.00', commission_rate: '20.00', commission: '990.00', owner_earning: '3960.00', return_km: 39120,
      damage_note: 'Hasar yok.', photos: [],
    }]))
    renderWithProviders(<Rentals />, { route: '/arac-sahibi/kiralamalar', auth: ownerAuth })
    const table = (await screen.findAllByRole('table'))[0]
    expect(within(table).getByText(/3\.960,00/)).toBeInTheDocument()
    expect(within(table).getByText(/990,00/)).toBeInTheDocument()
    expect(screen.queryByText(/Müşteri/)).not.toBeInTheDocument()
  })
})
