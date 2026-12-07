import type { Account } from '@/typings/domain/types'
import { AccountType } from '@/typings/domain/enums'
import { computeNextDueDate } from './computeNextDueDate'

/** Fechas de un consumo con tarjeta: cuándo cierra el resumen, cuándo vence y cuándo se compró. */
export type CardDates = {
  closingDate: string
  cardDueDate: string
  boughtDate: string
}

export function resolveCardDates(
  account: Account | undefined,
  closingDate: string,
  boughtDate: string
): CardDates | undefined {
  if (account?.type !== AccountType.CREDIT_CARD || !account.closingDay || !account.dueDay) {
    return undefined
  }
  return { closingDate, cardDueDate: computeNextDueDate(closingDate, account.dueDay), boughtDate }
}
