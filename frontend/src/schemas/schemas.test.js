import { addYears, subYears } from 'date-fns'
import { describe, expect, it } from 'vitest'
import { contactSchema, registerSchema } from './auth'
import { searchSchema } from './search'

const issues = (result) => Object.fromEntries(result.error.issues.map((i) => [i.path.join('.'), i.message]))
const adult = subYears(new Date(), 30)
const VALID = {
  first_name: 'Ayşe', last_name: 'Yılmaz', email: 'ayse@x.com', phone: '', birth_date: adult, license_date: subYears(new Date(), 10),
  password: 'Gizli-Parola-9!', password2: 'Gizli-Parola-9!', kvkk: true,
}

describe('registerSchema', () => {
  it('geçerli kayıt kabul edilir', () => {
    expect(registerSchema.safeParse(VALID).success).toBe(true)
  })

  it('18 yaşından küçük reddedilir', () => {
    const r = registerSchema.safeParse({ ...VALID, birth_date: subYears(new Date(), 16), license_date: subYears(new Date(), 1) })
    expect(issues(r).birth_date).toBe('Kayıt için en az 18 yaşında olmalısınız')
  })

  it('gelecekteki ehliyet tarihi reddedilir', () => {
    expect(issues(registerSchema.safeParse({ ...VALID, license_date: addYears(new Date(), 1) })).license_date).toBe('Ehliyet tarihi gelecekte olamaz')
  })

  it('ehliyet, 18. yaş gününden önce olamaz', () => {
    const r = registerSchema.safeParse({ ...VALID, birth_date: subYears(new Date(), 30), license_date: subYears(new Date(), 20) })
    expect(issues(r).license_date).toMatch(/18\. yaş/)
  })

  it('tüm hatalar AYNI ANDA döner: boş tarih alanı diğer kontrolleri engellemez', () => {
    const r = registerSchema.safeParse({
      ...VALID, birth_date: undefined, license_date: null, password: 'Gizli-Parola-9!', password2: 'baska', kvkk: false,
    })
    const i = issues(r)
    expect(i.birth_date).toBe('Doğum tarihinizi seçin')
    expect(i.license_date).toBe('Ehliyet alım tarihinizi seçin')
    expect(i.password2).toBe('Parolalar eşleşmiyor')
    expect(i.kvkk).toMatch(/onaylamalısınız/)
  })

  it('telefon isteğe bağlı ama girilirse biçimi denetlenir', () => {
    expect(registerSchema.safeParse({ ...VALID, phone: '05551112233' }).success).toBe(true)
    expect(issues(registerSchema.safeParse({ ...VALID, phone: 'abc' })).phone).toMatch(/telefon/)
  })
})

describe('searchSchema', () => {
  const base = { pickup_branch: '1', same_return: true, start: new Date(Date.now() + 5 * 864e5), end: new Date(Date.now() + 8 * 864e5) }

  it('geçerli arama kabul edilir', () => {
    expect(searchSchema.safeParse(base).success).toBe(true)
  })
  it('bitiş başlangıçtan sonra olmalı', () => {
    expect(issues(searchSchema.safeParse({ ...base, end: base.start })).end).toMatch(/başlangıçtan sonra/)
  })
  it('geçmiş başlangıç, bitiş boşken de bildirilir', () => {
    expect(issues(searchSchema.safeParse({ ...base, start: new Date(2020, 0, 1), end: undefined })).start).toBe('Başlangıç tarihi geçmişte olamaz')
  })
  it('365 günden uzun kiralama reddedilir', () => {
    expect(issues(searchSchema.safeParse({ ...base, end: new Date(Date.now() + 400 * 864e5) })).end).toMatch(/365/)
  })
  it('farklı iade şubesi seçilmişse zorunludur', () => {
    expect(issues(searchSchema.safeParse({ ...base, same_return: false })).return_branch).toBe('İade şubesini seçin')
  })
})

describe('contactSchema', () => {
  it('kısa mesaj reddedilir', () => {
    const r = contactSchema.safeParse({ name: 'Ali', email: 'a@x.com', subject: 'Soru', message: 'kısa' })
    expect(issues(r).message).toMatch(/en az 10/)
  })
})
