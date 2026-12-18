export const BRANCHES = [
  { id: 1, name: 'İstanbul Havalimanı', city: 'İstanbul', address: 'x', phone: '' },
  { id: 2, name: 'Kadıköy', city: 'İstanbul', address: 'y', phone: '' },
  { id: 3, name: 'Ankara Esenboğa', city: 'Ankara', address: 'z', phone: '' },
]

export const CATEGORIES = [
  { id: 1, name: 'Ekonomi', description: 'Uygun fiyatlı', min_age: 18, min_license_years: 0 },
  { id: 2, name: 'Konfor', description: '', min_age: 21, min_license_years: 2 },
]

export const makeVehicle = (over = {}) => ({
  id: 1, brand: 'Fiat', model: 'Egea', year: 2023, plate: '34 ABC 101', transmission: 'manual', fuel: 'diesel', seats: 5,
  body_type: 'sedan', mileage: 18400, daily_price: '1100.00', weekly_price: '6600.00', monthly_price: '24200.00', image: null,
  status: 'available', category: CATEGORIES[0], branch: BRANCHES[0], avg_rating: 4.5, review_count: 2,
  created_at: '2026-10-01T10:00:00Z', ...over,
})

export const page = (results, extra = {}) => ({ count: results.length, next: null, previous: null, results, message: null, ...extra })
