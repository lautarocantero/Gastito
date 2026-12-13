import { parseISO } from 'date-fns'
import type { Account, Payment } from '@/typings/domain/types'
import { AccountType, PaymentStatus } from '@/typings/domain/enums'
import { computeNextClosingDate } from './computeNextClosingDate'
import { resolveCardDisplayDate } from './resolveCardDisplayDate'

/**
 * Fecha en la que se debe el pago. En tarjeta: el cierre del resumen donde cae si está pagado; si no, su cierre
 * (abierto), su vencimiento (cerrado sin vencer) o el próximo cierre (vencido impago).
 */
export function resolvePaymentDisplayDate(
  payment: Payment,
  account: Account | undefined,
  referenceDate: Date = new Date()
): string {
  if (account?.type === AccountType.CREDIT_CARD && account.closingDay) {
    const options = { closingDayStartsNextCycle: account.closingDayStartsNextCycle }
    if (payment.status === PaymentStatus.PAID) {
      return computeNextClosingDate(account.closingDay, parseISO(payment.dueDate), options)
    }
    // Un pago futuro cae en el resumen de su fecha; uno atrasado, como un gasto de tarjeta impago.
    return resolveCardDisplayDate(account, payment.dueDate, referenceDate).displayDate
  }
  return payment.dueDate
}
