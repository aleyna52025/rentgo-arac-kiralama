import { differenceInYears, startOfDay } from 'date-fns'
import { z } from 'zod'
import { requiredDate } from './helpers'
import { tx } from '../i18n'

const MIN_AGE = 18

export const loginSchema = z.object({
  email: z.string().min(1, tx('E-posta adresini girin')).email(tx('Geçerli bir e-posta adresi girin')),
  password: z.string().min(1, tx('Parolanızı girin')),
})

export function passwordChecks(password = '') {
  return [
    { id: 'length', label: tx('En az 8 karakter'), ok: password.length >= 8 },
    { id: 'lower', label: tx('Küçük harf'), ok: /[a-zçğıöşü]/.test(password) },
    { id: 'upper', label: tx('Büyük harf'), ok: /[A-ZÇĞİÖŞÜ]/.test(password) },
    { id: 'digit', label: tx('Rakam'), ok: /\d/.test(password) },
    { id: 'symbol', label: tx('Özel karakter'), ok: /[^A-Za-z0-9çğıöşüÇĞİÖŞÜ]/.test(password) },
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
    first_name: z.string().trim().min(2, tx('Adınızı girin')),
    last_name: z.string().trim().min(2, tx('Soyadınızı girin')),
    email: z.string().min(1, tx('E-posta adresini girin')).email(tx('Geçerli bir e-posta adresi girin')),
    phone: z.string().trim().refine((v) => !v || /^[0-9+()\s-]{10,20}$/.test(v), tx('Geçerli bir telefon numarası girin')),
    birth_date: requiredDate(tx('Doğum tarihinizi seçin')).refine((d) => !d || differenceInYears(TODAY(), d) >= MIN_AGE, {
      error: tx('Kayıt için en az {MIN_AGE} yaşında olmalısınız', { MIN_AGE }),
    }),
    license_date: requiredDate(tx('Ehliyet alım tarihinizi seçin')).refine((d) => !d || d <= TODAY(), {
      error: tx('Ehliyet tarihi gelecekte olamaz'),
    }),
    password: z.string().min(8, tx('Parola en az 8 karakter olmalı')),
    password2: z.string().min(1, tx('Parolayı tekrar girin')),
    kvkk: z.boolean().refine((v) => v === true, { error: tx('Devam etmek için aydınlatma metnini onaylamalısınız') }),
  })
  .superRefine((v, ctx) => {
    if (v.birth_date && v.license_date && differenceInYears(v.license_date, v.birth_date) < MIN_AGE) {
      ctx.addIssue({ code: 'custom', path: ['license_date'], message: tx('Ehliyet tarihi 18. yaş gününüzden önce olamaz') })
    }
    if (v.password && v.password2 && v.password !== v.password2) {
      ctx.addIssue({ code: 'custom', path: ['password2'], message: tx('Parolalar eşleşmiyor') })
    }
  })

export const contactSchema = z.object({
  name: z.string().trim().min(2, tx('Adınızı girin')),
  email: z.string().min(1, tx('E-posta adresini girin')).email(tx('Geçerli bir e-posta adresi girin')),
  subject: z.string().trim().min(3, tx('Konuyu girin')),
  message: z.string().trim().min(10, tx('Mesaj en az 10 karakter olmalı')).max(3000, tx('Mesaj en fazla 3000 karakter olabilir')),
})

export const ownerRegisterSchema = z
  .object({
    first_name: z.string().trim().min(2, tx('Adınızı girin')),
    last_name: z.string().trim().min(2, tx('Soyadınızı girin')),
    email: z.string().min(1, tx('E-posta adresini girin')).email(tx('Geçerli bir e-posta adresi girin')),
    phone: z.string().trim().regex(/^0?5\d{2}\s?\d{3}\s?\d{2}\s?\d{2}$/, tx('Geçerli bir cep telefonu girin (örn. 0532 123 45 67)')),
    password: z.string().min(8, tx('Parola en az 8 karakter olmalı')),
    password2: z.string().min(1, tx('Parolayı tekrar girin')),
    kvkk: z.boolean().refine((v) => v === true, { error: tx('Devam etmek için aydınlatma metnini onaylamalısınız') }),
  })
  .superRefine((v, ctx) => {
    if (v.password && v.password2 && v.password !== v.password2) {
      ctx.addIssue({ code: 'custom', path: ['password2'], message: tx('Parolalar eşleşmiyor') })
    }
  })
