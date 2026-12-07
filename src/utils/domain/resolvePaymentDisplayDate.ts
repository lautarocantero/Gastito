import { max, parseISO, startOfDay } from 'date-fns'
import type { Account, Payment } from '@/typings/domain/types'
import { AccountType, PaymentStatus } from '@/typings/domain/enums'
import { computeNextClosingDate } from './computeNextClosingDate'

/**
 * Fecha en la que se debe el pago. En tarjeta es el cierre del resumen donde cae: el del día
 * del gasto si ya está pagado, o el primero desde hoy (o desde su fecha, si es futura) si no.
 */
export function resolvePaymentDisplayDate(
  payment: Payment,
  account: Account | undefined,
  referenceDate: Date = new Date()
): string {
  if (account?.type === AccountType.CREDIT_CARD && account.closingDay) {
    const dueDate = parseISO(payment.dueDate)
    const reference =
      payment.status === PaymentStatus.PAID
        ? dueDate
        : max([dueDate, startOfDay(referenceDate)])
    return computeNextClosingDate(account.closingDay, reference, {
      closingDayStartsNextCycle: account.closingDayStartsNextCycle
    })
  }
  return payment.dueDate
}
