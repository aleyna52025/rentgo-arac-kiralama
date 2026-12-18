import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import en from './en.json'

async function load(code) {
  vi.resetModules()
  if (code) localStorage.setItem('rentgo.lang', code)
  return import('./index')
}

function sources(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name)
    if (e.isDirectory()) return ['dev', 'test', 'i18n'].includes(e.name) ? [] : sources(path)
    return /\.jsx?$/.test(e.name) && !e.name.includes('.test.') ? [path] : []
  })
}

describe('dil desteği', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => {
    cleanup()
    localStorage.clear()
    vi.resetModules()
  })

  it('varsayılan dil Türkçedir', async () => {
    const { lang, tx } = await load()
    expect(lang).toBe('tr')
    expect(tx('Giriş Yap')).toBe('Giriş Yap')
    expect(document.documentElement.lang).toBe('tr')
  })

  it('İngilizce seçilince metinleri çevirir, karşılığı yoksa Türkçesini gösterir', async () => {
    const { lang, tx } = await load('en')
    expect(lang).toBe('en')
    expect(tx('Giriş Yap')).toBe('Log In')
    expect(tx('{i} yıldız', { i: 4 })).not.toMatch(/yıldız|\{i\}/)
    expect(tx('Sözlükte olmayan metin')).toBe('Sözlükte olmayan metin')
    expect(document.documentElement.lang).toBe('en')
  })

  it('İngilizcede 1 için tekil biçim kullanır', async () => {
    const { tx, txCount } = await load('en')
    expect(`1 ${txCount(1, 'gün')}`).toBe('1 day')
    expect(`4 ${txCount(4, 'gün')}`).toBe('4 days')
    expect(tx('Kira bedeli ({days} gün)', { days: 1 })).toBe('Rental price (1 day)')
    expect(tx('Kira bedeli ({days} gün)', { days: 21 })).toBe('Rental price (21 days)')
  })

  it('bilinmeyen dil kaydında Türkçeye döner', async () => {
    expect((await load('xx')).lang).toBe('tr')
  })

  it('arayüzdeki her metnin İngilizce karşılığı vardır', () => {
    const missing = []
    for (const path of sources(join(process.cwd(), 'src'))) {
      for (const [, raw] of readFileSync(path, 'utf8').matchAll(/\b(?:tx|txCount)\((?:[\w.]+, )?'((?:[^'\\]|\\.)*)'/g)) {
        const key = raw.replace(/\\n/g, '\n').replace(/\\(.)/g, '$1')
        if (!Object.hasOwn(en, key)) missing.push(`${path}: ${key}`)
      }
    }
    expect(missing).toEqual([])
  })

  it('tarih, fiyat ve API isteği seçilen dili kullanır', { timeout: 30000 }, async () => {
    await load('en')
    const { formatDate, formatPrice } = await import('../utils/format')
    const { api } = await import('../api/client')
    expect(formatDate('2026-11-10')).toBe('10 Nov 2026')
    expect(formatPrice('1500.00')).toBe('₺1,500.00')
    expect(api.defaults.headers['Accept-Language']).toBe('en')
  })

  it('dil düğmesi etkin dili belirtir', async () => {
    await load('en')
    const { default: LanguageSwitch } = await import('../components/layout/LanguageSwitch')
    render(<LanguageSwitch />)
    expect(screen.getByRole('button', { name: 'English' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Türkçe' })).toHaveAttribute('aria-pressed', 'false')
  })
})
