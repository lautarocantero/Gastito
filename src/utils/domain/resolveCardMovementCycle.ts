import { format, parseISO, startOfDay } from 'date-fns'
import { AccountType, Currency, MovementType, PaymentStatus } from '@/typings/domain/enums'
import type { Account, Movement } from '@/typings/domain/types'
import { computeNextClosingDate } from './computeNextClosingDate'
import { computeNextDueDate } from './computeNextDueDate'

export interface CardMovementCycle {
  displayDate: string
  /** Cierre del resumen donde cayó la compra (distinto de displayDate si quedó impaga y se corrió). */
  ownClosingDate: string
  status: PaymentStatus
  remaining: number
  /** Impago y el vencimiento de su resumen original ya pasó. */
  isOverdue: boolean
}

/**
 * Card purchases are owed on the closing date of their cycle. Unpaid purchases whose closing
 * already passed roll over to the next closing; they stay pending until card payments cover them.
 */
export function resolveCardMovementCycle(
  movement: Movement,
  account: Account | undefined,
  remainingById: Map<string, number>,
  referenceDate: Date = new Date()
): CardMovementCycle | null {
  if (account?.type !== AccountType.CREDIT_CARD || !account.closingDay) return null
  if (movement.type !== MovementType.EXPENSE) return null
  if ((movement.currency ?? Currency.ARS) !== Currency.ARS) return null

  const remaining = remainingById.get(movement.id) ?? movement.amount
  const ownClosingIso = computeNextClosingDate(account.closingDay, parseISO(movement.date), {
    closingDayStartsNextCycle: account.closingDayStartsNextCycle
  })

  if (remaining <= 0) {
    return {
      displayDate: ownClosingIso,
      ownClosingDate: ownClosingIso,
      status: PaymentStatus.PAID,
      remaining: 0,
      isOverdue: false
    }
  }

  const today = startOfDay(referenceDate)
  const todayIso = format(today, 'yyyy-MM-dd')
  const displayDate =
    ownClosingIso >= todayIso
      ? ownClosingIso
      : computeNextClosingDate(account.closingDay, today, {
          closingDayStartsNextCycle: account.closingDayStartsNextCycle
        })
  const ownDueIso = account.dueDay ? computeNextDueDate(ownClosingIso, account.dueDay) : null
  return {
    displayDate,
    ownClosingDate: ownClosingIso,
    status: PaymentStatus.PENDING,
    remaining,
    isOverdue: ownDueIso != null && ownDueIso < todayIso
  }
}
