import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  approveBranchReservation, approveVehicleApplication, deliverBranchReservation, getManagerDashboard, listManagerMessages,
  listManagerReservations, listVehicleApplications, rejectBranchReservation, rejectVehicleApplication, replyManagerMessage,
  returnBranchReservation,
} from '../../api/manager'
import { BRANCHES, page } from '../../test/fixtures'
import { guestAuth, renderWithProviders } from '../../test/renderWithProviders'
import ManagerApplications from './ManagerApplications'
import ManagerDashboard from './ManagerDashboard'
import ManagerMessages from './ManagerMessages'
import ManagerReservations from './ManagerReservations'

vi.mock('../../api/manager', () => ({
  getManagerDashboard: vi.fn(), listManagerReservations: vi.fn(), approveBranchReservation: vi.fn(),
  rejectBranchReservation: vi.fn(), deliverBranchReservation: vi.fn(), returnBranchReservation: vi.fn(),
  listManagerMessages: vi.fn(), replyManagerMessage: vi.fn(),
  listVehicleApplications: vi.fn(), approveVehicleApplication: vi.fn(), rejectVehicleApplication: vi.fn(),
}))

const photo = (name = 'arac.png') => new File(['x'], name, { type: 'image/png' })

const application = (over = {}) => ({
  id: 9, status: 'pending', status_display: 'İncelemede', branch: BRANCHES[1], category: 'Ekonomi', category_id: 1,
  brand: 'Hyundai', model: 'i20', year: 2022, plate: '34 NRS 215', transmission: 'automatic', transmission_display: 'Otomatik',
  fuel: 'petrol', fuel_display: 'Benzin', seats: 5, body_type: 'hatchback', body_type_display: 'Hatchback', mileage: 21400,
  daily_price: '1900.00', commission_rate: '20.00', commission_amount: '380.00', owner_daily_earning: '1520.00',
  photo: 'http://localhost:8000/media/applications/i20.webp', note: 'Hafta içi boşta duruyor.', review_note: '', reviewed_at: null,
  owner: { id: 40, first_name: 'Murat', last_name: 'Yılmaz', email: 'arac.sahibi@example.com', phone: '05321234567' },
  vehicle: null, created_at: '2030-05-01T09:00:00Z', ...over,
})

const managerAuth = {
  ...guestAuth, status: 'authenticated', isAuthenticated: true, role: 'manager',
  user: { id: 20, email: 'sube.kadikoy@example.com', first_name: 'Deniz', last_name: 'Kara', role: 'manager', branch: { id: 2, name: 'Kadıköy', city: 'İstanbul' } },
}

const res = (over = {}) => ({
  id: 31, user: { id: 3, email: 'cem@x.com', first_name: 'Cem', last_name: 'Müşteri' },
  vehicle: { id: 7, brand: 'Dacia', model: 'Duster', plate: '34 ABC 104', image: null, daily_price: '1700.00' },
  pickup_branch: BRANCHES[1], return_branch: BRANCHES[1], start_date: '2030-05-10', end_date: '2030-05-12', days: 2,
  status: 'pending', total_price: '3400.00', return_km: null, ...over,
})

const msg = (over = {}) => ({
  id: 5, name: 'Zeynep Arslan', email: 'zeynep@x.com', subject: 'Uzun dönem kiralama', message: 'Aylık paket için indirim var mı?',
  branch: BRANCHES[1], reservation: null, created_at: '2030-05-01T09:00:00Z', is_answered: false, reply: '', replied_at: null,
  replied_by_name: null, ...over,
})

const desktop = () => screen.getAllByRole('table')[0]

describe('Şube paneli', () => {
  beforeEach(() => vi.clearAllMocks())

  it('özet: şube adını ve dikkat gerektiren sayıları gösterir', async () => {
    getManagerDashboard.mockResolvedValue({ branch: { id: 2, name: 'Kadıköy', city: 'İstanbul' },
      reservations_by_status: { pending: 3, approved: 1, delivered: 2, completed: 5, cancelled: 0 },
      pickups_today: 1, returns_today: 0, unanswered_messages: 2, total_messages: 4 })
    listManagerReservations.mockResolvedValue(page([res()]))
    listManagerMessages.mockResolvedValue(page([msg()]))
    renderWithProviders(<ManagerDashboard />, { auth: managerAuth })
    expect(await screen.findByText(/Kadıköy, İstanbul/)).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: /Onay bekleyen\s*3/ })).toHaveAttribute('href', '/sube/rezervasyonlar?durum=pending')
    expect(screen.getByRole('link', { name: /Yanıt bekleyen mesaj\s*2/ })).toHaveAttribute('href', '/sube/mesajlar')
    expect(await screen.findByText('Uzun dönem kiralama')).toBeInTheDocument()
  })

  it('rezervasyonlar: bekleyeni onaylar, gerekçeyle reddeder', async () => {
    const user = userEvent.setup()
    listManagerReservations.mockResolvedValue(page([res()]))
    approveBranchReservation.mockResolvedValue(res({ status: 'approved' }))
    rejectBranchReservation.mockResolvedValue(res({ status: 'cancelled' }))
    renderWithProviders(<ManagerReservations />, { route: '/sube/rezervasyonlar', auth: managerAuth })
    const row = within(await screen.findByRole('table')).getByText('#31').closest('tr')
    await user.click(within(row).getByRole('button', { name: 'Onayla' }))
    await waitFor(() => expect(approveBranchReservation).toHaveBeenCalledWith(31))

    await user.click(within(desktop()).getByRole('button', { name: 'Reddet' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('Gerekçe'), 'Araç bakımda')
    await user.click(within(dialog).getByRole('button', { name: 'Reddet' }))
    await waitFor(() => expect(rejectBranchReservation).toHaveBeenCalledWith(31, 'Araç bakımda'))
  })

  it('rezervasyonlar: durum sekmesi API süzgecine geçer; kiradaki araç kilometreyle iade alınır', async () => {
    const user = userEvent.setup()
    listManagerReservations.mockResolvedValue(page([res({ status: 'delivered' })]))
    returnBranchReservation.mockResolvedValue(res({ status: 'completed' }))
    renderWithProviders(<ManagerReservations />, { route: '/sube/rezervasyonlar?durum=delivered', auth: managerAuth })
    await waitFor(() => expect(listManagerReservations).toHaveBeenCalledWith(expect.objectContaining({ status: 'delivered' })))
    await user.click(within(await screen.findByRole('table')).getByRole('button', { name: 'İade al' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText(/İade kilometresi/), '38500')
    const done = within(dialog).getByRole('button', { name: 'İadeyi tamamla' })
    expect(done).toBeDisabled()
    const file = photo('iade.png')
    await user.upload(within(dialog).getByLabelText(/İade fotoğrafları/), file)
    expect(within(dialog).getByRole('img', { name: 'Seçilen fotoğraf 1' })).toBeInTheDocument()
    await user.click(done)
    await waitFor(() => expect(returnBranchReservation).toHaveBeenCalledWith(31, { return_km: 38500, damage_note: '', photos: [file] }))
  })

  it('rezervasyonlar: teslim fotoğrafsız tamamlanamaz, fotoğraflarla gönderilir', async () => {
    const user = userEvent.setup()
    listManagerReservations.mockResolvedValue(page([res({ status: 'approved', start_date: '2020-01-01' })]))
    deliverBranchReservation.mockResolvedValue(res({ status: 'delivered' }))
    renderWithProviders(<ManagerReservations />, { route: '/sube/rezervasyonlar?durum=approved', auth: managerAuth })
    await user.click(within(await screen.findByRole('table')).getByRole('button', { name: 'Teslim et' }))
    const dialog = await screen.findByRole('dialog')
    const done = within(dialog).getByRole('button', { name: 'Teslimi tamamla' })
    expect(done).toBeDisabled()
    const files = [photo('on.png'), photo('arka.png')]
    await user.upload(within(dialog).getByLabelText(/Teslim fotoğrafları/), files)
    await user.click(within(dialog).getByRole('button', { name: '1. fotoğrafı kaldır' }))
    await user.click(done)
    await waitFor(() => expect(deliverBranchReservation).toHaveBeenCalledWith(31, [files[1]]))
  })

  it('rezervasyonlar: fotoğrafı olan kaydın fotoğrafları açılır', async () => {
    const user = userEvent.setup()
    listManagerReservations.mockResolvedValue(page([res({ status: 'completed', return_km: 39000, photos: [
      { id: 1, stage: 'delivery', stage_display: 'Teslim', image: 'http://x/media/a.png', created_at: '2030-05-10T09:00:00Z' },
      { id: 2, stage: 'return', stage_display: 'İade', image: 'http://x/media/b.png', created_at: '2030-05-12T09:00:00Z' },
    ] })]))
    renderWithProviders(<ManagerReservations />, { route: '/sube/rezervasyonlar?durum=completed', auth: managerAuth })
    await user.click(within(await screen.findByRole('table')).getByRole('button', { name: /2 fotoğraf/ }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText('Teslim anı')).toBeInTheDocument()
    expect(within(dialog).getByText('İade anı')).toBeInTheDocument()
  })

  it('araç başvuruları: bekleyenleri listeler, notla onaylar, gerekçesiz reddetmez', async () => {
    const user = userEvent.setup()
    listVehicleApplications.mockResolvedValue(page([application()]))
    approveVehicleApplication.mockResolvedValue(application({ status: 'approved' }))
    rejectVehicleApplication.mockResolvedValue(application({ status: 'rejected' }))
    renderWithProviders(<ManagerApplications />, { route: '/sube/arac-basvurulari', auth: managerAuth })
    expect(await screen.findByText(/Hyundai i20/)).toBeInTheDocument()
    expect(listVehicleApplications).toHaveBeenCalledWith(expect.objectContaining({ status: 'pending' }))
    expect(screen.getByRole('link', { name: '05321234567' })).toHaveAttribute('href', 'tel:05321234567')
    expect(screen.getByText(/1\.520,00/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Reddet' }))
    let dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByRole('button', { name: 'Reddet' })).toBeDisabled()
    await user.click(within(dialog).getByRole('button', { name: 'Vazgeç' }))

    await user.click(screen.getByRole('button', { name: 'Onayla' }))
    dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText(/Not/), 'Ekspertiz temiz')
    await user.click(within(dialog).getByRole('button', { name: 'Onayla ve filoya ekle' }))
    await waitFor(() => expect(approveVehicleApplication).toHaveBeenCalledWith(9, 'Ekspertiz temiz'))
  })

  it('mesajlar: varsayılan olarak yanıt bekleyenleri getirir ve yanıt gönderir', async () => {
    const user = userEvent.setup()
    listManagerMessages.mockResolvedValue(page([msg({ reservation: { id: 4, vehicle: 'Fiat Egea', start_date: '2030-04-01', end_date: '2030-04-05', status: 'completed', status_display: 'Tamamlandı' } })]))
    replyManagerMessage.mockResolvedValue(msg({ is_answered: true, reply: 'Evet, %5 ek indirim var.' }))
    renderWithProviders(<ManagerMessages />, { route: '/sube/mesajlar', auth: managerAuth })
    expect(await screen.findByText('Aylık paket için indirim var mı?')).toBeInTheDocument()
    expect(listManagerMessages).toHaveBeenCalledWith(expect.objectContaining({ answered: 'false' }))
    expect(screen.getByText('Rezervasyon #4')).toBeInTheDocument()
    const send = screen.getByRole('button', { name: 'Yanıtla' })
    expect(send).toBeDisabled()
    await user.type(screen.getByLabelText('Yanıtınız'), 'Evet, %5 ek indirim var.')
    await user.click(send)
    await waitFor(() => expect(replyManagerMessage).toHaveBeenCalledWith(5, 'Evet, %5 ek indirim var.'))
  })

  it('mesajlar: yanıtlanan mesajda yanıtlayanı gösterir, yanıt kutusu çıkmaz', async () => {
    listManagerMessages.mockResolvedValue(page([msg({ is_answered: true, reply: 'İlettik.', replied_by_name: 'Deniz Kara', replied_at: '2030-05-02T09:00:00Z' })]))
    renderWithProviders(<ManagerMessages />, { route: '/sube/mesajlar?durum=true', auth: managerAuth })
    expect(await screen.findByText('İlettik.')).toBeInTheDocument()
    expect(screen.getByText(/Deniz Kara/)).toBeInTheDocument()
    expect(screen.queryByLabelText('Yanıtınız')).not.toBeInTheDocument()
  })
})
