import { addDays } from 'date-fns'
import { beforeAll, describe, expect, it } from 'vitest'
import * as admin from './admin'
import * as authApi from './auth'
import { refreshAccessToken } from './client'
import * as reservations from './reservations'
import { tokenStore } from './tokenStore'
import * as vehicles from './vehicles'
import { parseApiError } from '../utils/errors'
import { toApiDate } from '../utils/format'

const live = Boolean(process.env.LIVE_API)
const KEYS = ['id', 'brand', 'model', 'plate', 'daily_price', 'weekly_price', 'monthly_price', 'status', 'category', 'branch', 'avg_rating', 'review_count', 'image', 'seats', 'mileage']

const sessions = {}
const asUser = async (email, password) => {
  if (!sessions[email]) {
    const data = await authApi.login(email, password)
    sessions[email] = { access: data.access, refresh: data.refresh, user: data.user }
  }
  tokenStore.clear()
  tokenStore.setTokens(sessions[email])
  return sessions[email]
}
const saveSession = (email) => {
  sessions[email] = { ...sessions[email], access: tokenStore.getAccess(), refresh: tokenStore.getRefresh() }
}

describe.skipIf(!live)('API sözleşmesi (gerçek backend)', () => {
  const start = toApiDate(addDays(new Date(), 30))
  const end = toApiDate(addDays(new Date(), 33))
  let vehicle

  beforeAll(async () => {
    vehicle = (await vehicles.listVehicles({ page_size: 1 })).results[0]
  })

  it('herkese açık okuma uçları beklenen biçimde döner', async () => {
    const list = await vehicles.listVehicles({ ordering: '-daily_price', page_size: 5 })
    expect(Object.keys(list)).toEqual(expect.arrayContaining(['count', 'next', 'previous', 'results']))
    expect(Object.keys(list.results[0])).toEqual(expect.arrayContaining(KEYS))
    expect(typeof list.results[0].daily_price).toBe('string')
    expect(Array.isArray(await vehicles.listCategories())).toBe(true)
    expect(Array.isArray(await vehicles.listBranches())).toBe(true)
    expect(Array.isArray(await vehicles.listExtraServices())).toBe(true)
    expect((await vehicles.getVehicle(vehicle.id)).id).toBe(vehicle.id)
    const reviews = await vehicles.listVehicleReviews(vehicle.id)
    expect(reviews).toHaveProperty('results')
  })

  it('tek aracın müsaitliği: plakayla arama yöntemi (araç detay sayfası bunu kullanır)', async () => {
    const hit = await vehicles.listAvailableVehicles({ start, end, pickup_branch: vehicle.branch.id, search: vehicle.plate, page_size: 5 })
    expect(hit.results.some((v) => v.id === vehicle.id)).toBe(true)
    const other = await vehicles.listAvailableVehicles({ start, end, pickup_branch: vehicle.branch.id, search: 'YOK-BOYLE-PLAKA', page_size: 5 })
    expect(other.results).toEqual([])
  })

  it('örnek yorumlar: puan ortalaması ve yazar biçimi ("Ad S.")', async () => {
    const all = await vehicles.listVehicles({ page_size: 100 })
    const reviewed = all.results.find((v) => v.review_count > 0)
    expect(reviewed).toBeTruthy()
    expect(typeof reviewed.avg_rating).toBe('number')
    const reviews = await vehicles.listVehicleReviews(reviewed.id)
    expect(reviews.results[0].author).toMatch(/^\S+ \S\.$/)
    expect(reviews.results[0]).not.toHaveProperty('email')
  })

  it('koltuk filtresi (min_seats) çalışır', async () => {
    const list = await vehicles.listVehicles({ min_seats: 5, page_size: 50 })
    expect(list.results.every((v) => v.seats >= 5)).toBe(true)
  })

  it('müsaitlik araması: sonuç + message alanı; hatalı tarih alan bazlı hata verir', async () => {
    const res = await vehicles.listAvailableVehicles({ start, end, ordering: 'daily_price' })
    expect(res.count).toBeGreaterThan(0)
    expect(res.message).toBeNull()
    const none = await vehicles.listAvailableVehicles({ start, end, min_price: 9999999 })
    expect(none.results).toEqual([])
    expect(none.message).toMatch(/müsait araç bulunamadı/)
    const err = await vehicles.listAvailableVehicles({ start: end, end: start }).catch((e) => parseApiError(e))
    expect(err.status).toBe(400)
    expect(err.fieldErrors.end?.[0]).toMatch(/Bitiş tarihi/)
  })

  it('yanlış parola: tek tip hata formatı', async () => {
    const err = await authApi.login('customer@example.com', 'yanlis').catch((e) => parseApiError(e))
    expect(err).toMatchObject({ status: 401, code: 'no_active_account', message: 'E-posta veya parola hatalı.' })
  })

  it('müşteri akışı: giriş, profil, rezervasyon listesi, fiyat önizleme', async () => {
    const login = await asUser('customer@example.com', process.env.SEED_PASSWORD)
    expect(login.user.role).toBe('customer')
    expect((await authApi.getMe()).email).toBe('customer@example.com')

    const mine = await reservations.listReservations()
    expect(mine).toHaveProperty('results')

    const q = await reservations.quote({ vehicle: vehicle.id, pickup_branch: vehicle.branch.id, start_date: start, end_date: end })
    expect(Object.keys(q)).toEqual(expect.arrayContaining(['days', 'base_price', 'pricing_breakdown', 'extras_price', 'discount_amount', 'total_price']))
    expect(q.days).toBe(3)
    expect(typeof q.total_price).toBe('string')

    const coupon = await reservations.validateCoupon('HOSGELDIN10')
    expect(coupon.code).toBe('HOSGELDIN10')
    const bad = await reservations.validateCoupon('YOKBOYLEKUPON').catch((e) => parseApiError(e))
    expect(bad.status).toBe(400)
    expect(bad.fieldErrors.code).toBeTruthy()
  })

  it('müşteri yönetim uçlarına giremez (403 / tek tip hata)', async () => {
    await asUser('customer@example.com', process.env.SEED_PASSWORD)
    const err = await admin.getDashboard().catch((e) => parseApiError(e))
    expect(err).toMatchObject({ status: 403, code: 'permission_denied' })
  })

  it('süresi dolmuş access token otomatik yenilenir ve refresh token döndürülür (rotasyon)', async () => {
    await asUser('customer@example.com', process.env.SEED_PASSWORD)
    const oldRefresh = tokenStore.getRefresh()
    tokenStore.setAccess('bozuk.token.degeri')
    const me = await authApi.getMe()
    expect(me.email).toBe('customer@example.com')
    expect(tokenStore.getRefresh()).not.toBe(oldRefresh)
    saveSession('customer@example.com')
  })

  it('çıkıştan sonra refresh token geçersizdir', async () => {
    await asUser('customer@example.com', process.env.SEED_PASSWORD)
    const refresh = tokenStore.getRefresh()
    await authApi.logout(refresh)
    tokenStore.setRefresh(refresh)
    const err = await refreshAccessToken().catch((e) => e)
    expect(err.response.status).toBe(401)
  })

  it('personel: tüm rezervasyonlar; admin: dashboard, kullanıcılar, yorumlar, mesajlar', async () => {
    await asUser('staff@example.com', process.env.SEED_PASSWORD)
    expect((await admin.listAllReservations({ status: 'pending' })).results).toBeInstanceOf(Array)

    await asUser('admin@example.com', process.env.SEED_PASSWORD)
    const dash = await admin.getDashboard()
    expect(Object.keys(dash)).toEqual(expect.arrayContaining(['total_vehicles', 'vehicles_by_status', 'active_reservations', 'monthly_revenue', 'revenue_last_6_months', 'top_rented_vehicles']))
    expect((await admin.listUsers({ role: 'staff' })).count).toBeGreaterThan(0)
    expect(await admin.listAllReviews()).toHaveProperty('results')
    expect(await admin.listContactMessages()).toHaveProperty('results')
    expect(Array.isArray((await admin.couponsApi.list()).results)).toBe(true)
  })
})
