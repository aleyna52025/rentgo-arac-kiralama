import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { categoriesApi, listAllReservations, listUsers, updateUser } from '../../api/admin'
import { changePassword, updateMe } from '../../api/auth'
import { tokenStore } from '../../api/tokenStore'
import { approveReservation } from '../../api/reservations'
import { BRANCHES, CATEGORIES, page } from '../../test/fixtures'
import { customerAuth, guestAuth, renderWithProviders } from '../../test/renderWithProviders'
import Profile from '../account/Profile'
import { Pending } from '../staff/StaffPages'
import { Categories } from './AdminCatalog'
import { Users } from './AdminPages'

vi.mock('../../api/admin', () => ({
  listAllReservations: vi.fn(), listUsers: vi.fn(), updateUser: vi.fn(),
  categoriesApi: { list: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn() },
}))
vi.mock('../../api/reservations', () => ({ approveReservation: vi.fn(), rejectReservation: vi.fn(), deliverReservation: vi.fn(), returnReservation: vi.fn() }))
vi.mock('../../api/vehicles', () => ({ listBranches: vi.fn(async () => BRANCHES), listCategories: vi.fn(async () => CATEGORIES) }))
vi.mock('../../api/auth', () => ({ updateMe: vi.fn(), changePassword: vi.fn() }))

const adminAuth = { ...guestAuth, status: 'authenticated', isAuthenticated: true, role: 'admin', user: { id: 1, email: 'admin@x.com', first_name: 'Ada', last_name: 'Yönetici', role: 'admin' } }
const staffAuth = { ...adminAuth, role: 'staff', user: { ...adminAuth.user, role: 'staff' } }

describe('Yönetim ve personel ekranları', () => {
  beforeEach(() => vi.clearAllMocks())

  it('kategori ekler; sunucunun alan hatasını ilgili alanın altında gösterir', async () => {
    const user = userEvent.setup()
    categoriesApi.list.mockResolvedValue(CATEGORIES)
    categoriesApi.create
      .mockRejectedValueOnce({ isAxiosError: true, response: { status: 400, data: { detail: 'Hata', errors: { name: ['Bu ad zaten var.'] } } } })
      .mockResolvedValueOnce({ id: 9, name: 'Lüks' })
    renderWithProviders(<Categories />, { auth: adminAuth })
    expect(await within((await screen.findAllByRole('table'))[0]).findByText('Ekonomi')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Kategori ekle' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText(/^Ad/), 'Ekonomi')
    await user.click(within(dialog).getByRole('button', { name: 'Kaydet' }))
    expect(await within(dialog).findByText('Bu ad zaten var.')).toBeInTheDocument()
    await user.clear(within(dialog).getByLabelText(/^Ad/))
    await user.type(within(dialog).getByLabelText(/^Ad/), 'Lüks')
    await user.click(within(dialog).getByRole('button', { name: 'Kaydet' }))
    await waitFor(() => expect(categoriesApi.create).toHaveBeenLastCalledWith({ name: 'Lüks', description: '', min_age: 18, min_license_years: 0 }))
  })

  it('kullanıcıyı şube yöneticisi yapar (şube seçimiyle)', async () => {
    const user = userEvent.setup()
    listUsers.mockResolvedValue(page([{ id: 5, email: 'ali@x.com', first_name: 'Ali', last_name: 'Kaya', role: 'customer', branch: null, is_active: true, date_joined: '2026-10-01T10:00:00Z' }]))
    updateUser.mockResolvedValue({})
    renderWithProviders(<Users />, { auth: adminAuth })
    await user.click(within(await screen.findByRole('table')).getByRole('button', { name: 'Düzenle' }))
    const dialog = await screen.findByRole('dialog')
    await user.selectOptions(within(dialog).getByLabelText('Rol'), 'manager')
    await waitFor(() => expect(within(dialog).getAllByRole('option', { name: 'Kadıköy' }).length).toBeGreaterThan(0))
    await user.selectOptions(within(dialog).getByLabelText(/Yönettiği şube/), '2')
    await user.click(within(dialog).getByRole('button', { name: 'Kaydet' }))
    await waitFor(() => expect(updateUser).toHaveBeenCalledWith(5, { role: 'manager', is_active: true, branch: 2 }))
  })

  it('personel bekleyen talebi onaylar', async () => {
    const user = userEvent.setup()
    listAllReservations.mockResolvedValue(page([{
      id: 31, user: { id: 3, email: 'cem@x.com', first_name: 'Cem', last_name: 'Müşteri' }, vehicle: { id: 7, brand: 'Dacia', model: 'Duster', plate: '34 ABC 104' },
      pickup_branch: BRANCHES[1], return_branch: BRANCHES[1], start_date: '2030-05-10', end_date: '2030-05-12', days: 2, status: 'pending', total_price: '3400.00', is_paid: true,
    }]))
    approveReservation.mockResolvedValue({ id: 31, status: 'approved' })
    renderWithProviders(<Pending />, { route: '/personel/bekleyenler', auth: staffAuth })
    await waitFor(() => expect(listAllReservations).toHaveBeenCalledWith(expect.objectContaining({ status: 'pending', ordering: 'start_date' })))
    await user.click(within(await screen.findByRole('table')).getByRole('button', { name: 'Onayla' }))
    await waitFor(() => expect(approveReservation).toHaveBeenCalledWith(31))
  })
})

describe('Profilim', () => {
  const login = vi.fn()
  const auth = { ...customerAuth, login, setUser: vi.fn(), user: { ...customerAuth.user, phone: '', birth_date: '1995-08-20', license_date: '2016-09-01', date_joined: '2026-10-01T10:00:00Z' } }
  beforeEach(() => vi.clearAllMocks())

  it('bilgileri API biçiminde kaydeder', async () => {
    const user = userEvent.setup()
    updateMe.mockResolvedValue({ ...auth.user, phone: '05551112233' })
    renderWithProviders(<Profile />, { auth })
    await user.type(screen.getByLabelText('Telefon'), '05551112233')
    await user.click(screen.getByRole('button', { name: 'Değişiklikleri kaydet' }))
    await waitFor(() => expect(updateMe).toHaveBeenCalledWith(expect.objectContaining({ phone: '05551112233', birth_date: '1995-08-20', license_date: '2016-09-01' })))
    expect(auth.setUser).toHaveBeenCalled()
  })

  it('parolayı değiştirir ve bu cihaz için yeni token\'ı saklar', async () => {
    const user = userEvent.setup()
    changePassword.mockResolvedValue({ access: 'yeni-a', refresh: 'yeni-r' })
    renderWithProviders(<Profile />, { auth })
    await user.type(screen.getByLabelText(/Mevcut parola/), 'Eski.Parola1')
    await user.type(screen.getByLabelText(/^Yeni parola\*?$/), 'Yeni.Parola42')
    await user.type(screen.getByLabelText(/Yeni parola \(tekrar\)/), 'Yeni.Parola4')
    await user.click(screen.getByRole('button', { name: 'Parolayı değiştir' }))
    expect(await screen.findByText('Parolalar eşleşmiyor')).toBeInTheDocument()
    await user.type(screen.getByLabelText(/Yeni parola \(tekrar\)/), '2')
    await user.click(screen.getByRole('button', { name: 'Parolayı değiştir' }))
    await waitFor(() => expect(changePassword).toHaveBeenCalledWith({ old_password: 'Eski.Parola1', new_password: 'Yeni.Parola42' }))
    await waitFor(() => expect(tokenStore.getRefresh()).toBe('yeni-r'))
  })
})
