import { z } from 'zod'
import { boundedNumber } from './zodNumberField'

/** Horas trabajadas un día en un trabajo por hora (un pago de tipo ingreso con `amountMode` HOURLY). */
export const workLogSchema = z.object({
  id: z.string().min(1),
  paymentId: z.string().min(1),
  date: z.string(),
  hours: boundedNumber().positive().max(24)
})
