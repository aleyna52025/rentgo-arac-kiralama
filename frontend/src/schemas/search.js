import { differenceInCalendarDays, startOfDay } from 'date-fns'
import { z } from 'zod'
import { requiredDate } from './helpers'

const MAX_RENTAL_DAYS = 365

export const searchSchema = z
  .object({
    pickup_branch: z.string().min(1, 'Teslim alma şubesini seçin'),
    same_return: z.boolean(),
    return_branch: z.string().optional(),
    start: requiredDate('Başlangıç tarihini seçin').refine((d) => !d || startOfDay(d) >= startOfDay(new Date()), {
      error: 'Başlangıç tarihi geçmişte olamaz',
    }),
    end: requiredDate('Bitiş tarihini seçin'),
    age: z.string().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.start && v.end) {
      const days = differenceInCalendarDays(v.end, v.start)
      if (days <= 0) ctx.addIssue({ code: 'custom', path: ['end'], message: 'Bitiş tarihi başlangıçtan sonra olmalı' })
      else if (days > MAX_RENTAL_DAYS) ctx.addIssue({ code: 'custom', path: ['end'], message: `Kiralama süresi en fazla ${MAX_RENTAL_DAYS} gün olabilir` })
    }
    if (!v.same_return && !v.return_branch) {
      ctx.addIssue({ code: 'custom', path: ['return_branch'], message: 'İade şubesini seçin' })
    }
  })
