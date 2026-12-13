import { format, parseISO, startOfDay } from 'date-fns'
import type { Account } from '@/typings/domain/types'
import { computeNextClosingDate } from './computeNextClosingDate'
import { computeNextDueDate } from './computeNextDueDate'

export type CardDisplayDate = {
  /** Día en que se muestra y se paga: cierre, vencimiento o el próximo cierre si ya venció. */
  displayDate: string
  /** Cierre del resumen donde cayó el gasto. */
  ownClosingDate: string
  /** Impago y el vencimiento de su resumen ya pasó. */
  isOverdue: boolean
}

/**
 * Dónde cae un gasto impago de tarjeta hecho en `boughtIso`:
 * - resumen abierto: en su cierre;
 * - resumen cerrado y sin vencer: en el vencimiento (no pasa al resumen siguiente);
 * - vencido sin pagar: en el próximo cierre, como deuda del resumen anterior.
 */
export function resolveCardDisplayDate(
  account: Account,
  boughtIso: string,
  referenceDate: Date
): CardDisplayDate {
  const closingDay = account.closingDay as number
  const options = { closingDayStartsNextCycle: account.closingDayStartsNextCycle }
  const today = startOfDay(referenceDate)
  const todayIso = format(today, 'yyyy-MM-dd')
  const ownClosingDate = computeNextClosingDate(closingDay, parseISO(boughtIso), options)
  const ownDueIso = account.dueDay ? computeNextDueDate(ownClosingDate, account.dueDay) : null

  let displayDate: string
  if (ownClosingDate >= todayIso) displayDate = ownClosingDate
  else if (ownDueIso != null && ownDueIso >= todayIso) displayDate = ownDueIso
  else displayDate = computeNextClosingDate(closingDay, today, options)

  return { displayDate, ownClosingDate, isOverdue: ownDueIso != null && ownDueIso < todayIso }
}
