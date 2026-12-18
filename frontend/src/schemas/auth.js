import { differenceInYears, startOfDay } from 'date-fns'
import { z } from 'zod'
import { requiredDate } from './helpers'

const MIN_AGE = 18

export const loginSchema = z.object({
  email: z.string().min(1, 'E-posta adresini girin').email('Geçerli bir e-posta adresi girin'),
  password: z.string().min(1, 'Parolanızı girin'),
})

export function passwordChecks(password = '') {
  return [
    { id: 'length', label: 'En az 8 karakter', ok: password.length >= 8 },
    { id: 'lower', label: 'Küçük harf', ok: /[a-zçğıöşü]/.test(password) },
    { id: 'upper', label: 'Büyük harf', ok: /[A-ZÇĞİÖŞÜ]/.test(password) },
    { id: 'digit', label: 'Rakam', ok: /\d/.test(password) },
    { id: 'symbol', label: 'Özel karakter', ok: /[^A-Za-z0-9çğıöşüÇĞİÖŞÜ]/.test(password) },
  ]
}

export function passwordScore(password = '') {
  if (!password) return 0
  const passed = passwordChecks(password).filter((c) => c.ok).length
  if (password.length < 8) return Math.min(passed, 1)
  return Math.min(4, Math.max(1, passed - 1))
}

const TODAY = () => startOfDay(new Date())

export const registerSchema = z
  .object({
    first_name: z.string().trim().min(2, 'Adınızı girin'),
    last_name: z.string().trim().min(2, 'Soyadınızı girin'),
    email: z.string().min(1, 'E-posta adresini girin').email('Geçerli bir e-posta adresi girin'),
    phone: z.string().trim().refine((v) => !v || /^[0-9+()\s-]{10,20}$/.test(v), 'Geçerli bir telefon numarası girin'),
    birth_date: requiredDate('Doğum tarihinizi seçin').refine((d) => !d || differenceInYears(TODAY(), d) >= MIN_AGE, {
      error: `Kayıt için en az ${MIN_AGE} yaşında olmalısınız`,
    }),
    license_date: requiredDate('Ehliyet alım tarihinizi seçin').refine((d) => !d || d <= TODAY(), {
      error: 'Ehliyet tarihi gelecekte olamaz',
    }),
    password: z.string().min(8, 'Parola en az 8 karakter olmalı'),
    password2: z.string().min(1, 'Parolayı tekrar girin'),
    kvkk: z.boolean().refine((v) => v === true, { error: 'Devam etmek için aydınlatma metnini onaylamalısınız' }),
  })
  .superRefine((v, ctx) => {
    if (v.birth_date && v.license_date && differenceInYears(v.license_date, v.birth_date) < MIN_AGE) {
      ctx.addIssue({ code: 'custom', path: ['license_date'], message: 'Ehliyet tarihi 18. yaş gününüzden önce olamaz' })
    }
    if (v.password && v.password2 && v.password !== v.password2) {
      ctx.addIssue({ code: 'custom', path: ['password2'], message: 'Parolalar eşleşmiyor' })
    }
  })

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Adınızı girin'),
  email: z.string().min(1, 'E-posta adresini girin').email('Geçerli bir e-posta adresi girin'),
  subject: z.string().trim().min(3, 'Konuyu girin'),
  message: z.string().trim().min(10, 'Mesaj en az 10 karakter olmalı').max(3000, 'Mesaj en fazla 3000 karakter olabilir'),
})

export const ownerRegisterSchema = z
  .object({
    first_name: z.string().trim().min(2, 'Adınızı girin'),
    last_name: z.string().trim().min(2, 'Soyadınızı girin'),
    email: z.string().min(1, 'E-posta adresini girin').email('Geçerli bir e-posta adresi girin'),
    phone: z.string().trim().regex(/^0?5\d{2}\s?\d{3}\s?\d{2}\s?\d{2}$/, 'Geçerli bir cep telefonu girin (örn. 0532 123 45 67)'),
    password: z.string().min(8, 'Parola en az 8 karakter olmalı'),
    password2: z.string().min(1, 'Parolayı tekrar girin'),
    kvkk: z.boolean().refine((v) => v === true, { error: 'Devam etmek için aydınlatma metnini onaylamalısınız' }),
  })
  .superRefine((v, ctx) => {
    if (v.password && v.password2 && v.password !== v.password2) {
      ctx.addIssue({ code: 'custom', path: ['password2'], message: 'Parolalar eşleşmiyor' })
    }
  })
