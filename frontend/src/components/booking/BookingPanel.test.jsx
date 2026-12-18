import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { addDays, format, subDays } from 'date-fns'
import { describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../../test/renderWithProviders'
import { BRANCHES } from '../../test/fixtures'
import BookingPanel from './BookingPanel'

vi.mock('../../api/vehicles', () => ({ listBranches: vi.fn(async () => BRANCHES) }))

const fmt = (d) => format(d, 'dd.MM.yyyy')
const setup = (props = {}) => {
  const onSubmit = vi.fn()
  const user = userEvent.setup()
  renderWithProviders(<BookingPanel onSubmit={onSubmit} {...props} />)
  return { onSubmit, user }
}

async function pickBranch(user, label = 'Teslim Alma Yeri', name = /Kadıköy/) {
  await user.click(await screen.findByRole('combobox', { name: label }))
  await user.click(await screen.findByRole('option', { name }))
}

describe('BookingPanel (rezervasyon paneli)', () => {
  it('boş gönderimde şube ve tarih hatalarını gösterir, göndermez', async () => {
    const { onSubmit, user } = setup()
    await user.click(await screen.findByRole('button', { name: /Araçları Göster/ }))
    expect(await screen.findByText('Teslim alma şubesini seçin')).toBeInTheDocument()
    expect(screen.getByText('Başlangıç tarihini seçin')).toBeInTheDocument()
    expect(screen.getByText('Bitiş tarihini seçin')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('takvim geçmiş tarihi hiç kabul etmez (yazılsa bile boş kalır)', async () => {
    const { user } = setup()
    const input = screen.getByLabelText('Başlangıç')
    await user.type(input, fmt(subDays(new Date(), 5)))
    await user.tab()
    expect(input).toHaveValue('')
  })

  it('paylaşılan bağlantıdan gelen geçmiş tarih gönderimde reddedilir', async () => {
    const { onSubmit, user } = setup({ initial: { start: '2020-01-01', end: '2020-01-05', pickup_branch: '2' } })
    await user.click(await screen.findByRole('button', { name: /Araçları Göster/ }))
    expect(await screen.findByText('Başlangıç tarihi geçmişte olamaz')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('başlangıç seçilince bitişi 3 gün sonrasına önerir', async () => {
    const { user } = setup()
    const start = addDays(new Date(), 10)
    await user.type(screen.getByLabelText('Başlangıç'), fmt(start))
    await waitFor(() => expect(screen.getByLabelText('Bitiş')).toHaveValue(fmt(addDays(start, 3))))
  })

  it('geçerli aramada API biçiminde (YYYY-AA-GG) gönderir; aynı yere iade ve sürücü yaşı varsayılır', async () => {
    const { onSubmit, user } = setup()
    await pickBranch(user)
    const start = addDays(new Date(), 10)
    await user.type(screen.getByLabelText('Başlangıç'), fmt(start))
    await user.click(screen.getByRole('button', { name: /Araçları Göster/ }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    expect(onSubmit).toHaveBeenCalledWith({
      start: format(start, 'yyyy-MM-dd'),
      end: format(addDays(start, 3), 'yyyy-MM-dd'),
      pickup_branch: '2',
      return_branch: '2',
      age: '25',
    })
  })

  it('"aynı yere iade" kapatılınca iade yeri zorunlu olur', async () => {
    const { onSubmit, user } = setup()
    await pickBranch(user)
    await user.type(screen.getByLabelText('Başlangıç'), fmt(addDays(new Date(), 10)))
    await user.click(screen.getByLabelText('Aynı yere iade edeceğim'))
    expect(await screen.findByRole('combobox', { name: 'İade Yeri' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Araçları Göster/ }))
    expect(await screen.findByText('İade şubesini seçin')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('URL’den gelen başlangıç değerleriyle dolu açılır', async () => {
    setup({ initial: { start: '2030-05-10', end: '2030-05-14', pickup_branch: '3', return_branch: '3' } })
    expect(screen.getByLabelText('Başlangıç')).toHaveValue('10.05.2030')
    expect(screen.getByLabelText('Bitiş')).toHaveValue('14.05.2030')
  })
})
