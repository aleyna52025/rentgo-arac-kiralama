import { describe, expect, it } from 'vitest'
import { distanceKm, nearestBranch } from './nearestBranch'

const BRANCHES = [
  { id: 1, name: 'İstanbul Havalimanı' },
  { id: 2, name: 'Kadıköy' },
  { id: 3, name: 'Ankara Esenboğa' },
  { id: 4, name: 'İzmir Adnan Menderes' },
  { id: 5, name: 'Koordinatsız Şube' },
]

describe('nearestBranch', () => {
  it('Ankara Kızılay için Esenboğa şubesini önerir', () => {
    expect(nearestBranch(BRANCHES, [39.9208, 32.8541]).branch.id).toBe(3)
  })
  it('Üsküdar için Kadıköy şubesini önerir', () => {
    const best = nearestBranch(BRANCHES, [41.0255, 29.0153])
    expect(best.branch.id).toBe(2)
    expect(best.km).toBeLessThan(10)
  })
  it('koordinatı olmayan şubelerle sonuç döndürmez', () => {
    expect(nearestBranch([{ id: 5, name: 'Koordinatsız Şube' }], [41, 29])).toBeNull()
  })
  it('mesafe hesabı makul (İstanbul–Ankara ≈ 350 km)', () => {
    expect(distanceKm([41.0082, 28.9784], [39.9334, 32.8597])).toBeGreaterThan(340)
    expect(distanceKm([41.0082, 28.9784], [39.9334, 32.8597])).toBeLessThan(360)
  })
})
