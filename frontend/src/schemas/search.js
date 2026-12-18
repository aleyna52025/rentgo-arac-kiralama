import { differenceInCalendarDays, startOfDay } from 'date-fns'
import { z } from 'zod'
import { requiredDate } from './helpers'
import { tx } from '../i18n'

const MAX_RENTAL_DAYS = 365

export const searchSchema = z
  .object({
    pickup_branch: z.string().min(1, tx('Teslim alma şubesini seçin')),
    same_return: z.boolean(),
    return_branch: z.string().optional(),
    start: requiredDate(tx('Başlangıç tarihini seçin')).refine((d) => !d || startOfDay(d) >= startOfDay(new Date()), {
      error: tx('Başlangıç tarihi geçmişte olamaz'),
    }),
    end: requiredDate(tx('Bitiş tarihini seçin')),
    age: z.string().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.start && v.end) {
      const days = differenceInCalendarDays(v.end, v.start)
      if (days <= 0) ctx.addIssue({ code: 'custom', path: ['end'], message: tx('Bitiş tarihi başlangıçtan sonra olmalı') })
      else if (days > MAX_RENTAL_DAYS) ctx.addIssue({ code: 'custom', path: ['end'], message: tx('Kiralama süresi en fazla {MAX_RENTAL_DAYS} gün olabilir', { MAX_RENTAL_DAYS }) })
    }
    if (!v.same_return && !v.return_branch) {
      ctx.addIssue({ code: 'custom', path: ['return_branch'], message: tx('İade şubesini seçin') })
    }
  })
