import { z } from 'zod'

export const requiredDate = (message) => z.date().nullish().refine((d) => d instanceof Date, { error: message })
