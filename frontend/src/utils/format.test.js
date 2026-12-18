import { describe, expect, it } from 'vitest'
import { pageCountOf, pageWindow } from './pagination'
import { cleanParams, formatDate, formatPrice, fromApiDate, toApiDate } from './format'

describe('tarih yardımcıları', () => {
  it('toApiDate yerel günü korur (UTC kayması yok)', () => {
    expect(toApiDate(new Date(2026, 10, 10, 0, 30))).toBe('2026-11-10')
    expect(toApiDate(new Date(2026, 10, 10, 23, 59))).toBe('2026-11-10')
  })

  it('fromApiDate / toApiDate gidiş-dönüş tutarlıdır', () => {
    expect(toApiDate(fromApiDate('2026-02-28'))).toBe('2026-02-28')
    expect(fromApiDate('')).toBeNull()
    expect(fromApiDate('geçersiz')).toBeNull()
  })

  it('formatDate Türkçe ay adı üretir', () => {
    expect(formatDate('2026-11-10')).toBe('10 Kas 2026')
  })
})

describe('formatPrice', () => {
  it('backend string tutarını TL olarak gösterir', () => {
    expect(formatPrice('1500.00').replace(/\s/g, '')).toBe('₺1.500,00')
    expect(formatPrice('1500.00', { round: true }).replace(/\s/g, '')).toBe('₺1.500')
  })
  it('boş değerde tire döner', () => {
    expect(formatPrice(null)).toBe('-')
    expect(formatPrice('')).toBe('-')
  })
})

describe('cleanParams', () => {
  it('boş değerleri ayıklar, 0 ve false korunur', () => {
    expect(cleanParams({ a: '', b: null, c: undefined, d: 0, e: false, f: 'x' })).toEqual({ d: 0, e: false, f: 'x' })
  })
})

describe('sayfalama', () => {
  it('pageCountOf DRF count değerinden sayfa sayısı üretir', () => {
    expect(pageCountOf(0, 12)).toBe(1)
    expect(pageCountOf(12, 12)).toBe(1)
    expect(pageCountOf(13, 12)).toBe(2)
    expect(pageCountOf(undefined, 12)).toBe(1)
  })
  it('pageWindow ilk/son sayfayı ve boşlukları gösterir', () => {
    expect(pageWindow(1, 3)).toEqual([1, 2, 3])
    expect(pageWindow(6, 12)).toEqual([1, 'gap', 5, 6, 7, 'gap', 12])
    expect(pageWindow(2, 12)).toEqual([1, 2, 3, 'gap', 12])
  })
})
