import { z } from 'zod'

export const createHouseholdKeyFormSchema = z
  .object({
    householdKey: z.string().min(4, 'validation.keyTooShort').max(10, 'validation.keyTooLong'),
    confirmHouseholdKey: z.string()
  })
  .refine((data) => data.householdKey === data.confirmHouseholdKey, {
    message: 'validation.keysDontMatch',
    path: ['confirmHouseholdKey']
  })
