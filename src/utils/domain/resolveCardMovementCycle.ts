import { parseISO } from 'date-fns'
import { AccountType, MovementType, PaymentStatus } from '@/typings/domain/enums'
import type { Account, Movement } from '@/typings/domain/types'
import { computeNextClosingDate } from './computeNextClosingDate'
import { resolveCardDisplayDate } from './resolveCardDisplayDate'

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
 * Card purchases belong to the statement of their cycle. Once it closes they are paid on its due
 * date; only if the due date passes unpaid do they roll over to the next closing.
 */
export function resolveCardMovementCycle(
  movement: Movement,
  account: Account | undefined,
  remainingById: Map<string, number>,
  referenceDate: Date = new Date()
): CardMovementCycle | null {
  if (account?.type !== AccountType.CREDIT_CARD || !account.closingDay) return null
  if (movement.type !== MovementType.EXPENSE) return null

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

  const { displayDate, isOverdue } = resolveCardDisplayDate(account, movement.date, referenceDate)
  return {
    displayDate,
    ownClosingDate: ownClosingIso,
    status: PaymentStatus.PENDING,
    remaining,
    isOverdue
  }
}
