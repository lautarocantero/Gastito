import type { UnifiedEntry } from '@/modules/payments/typings/types'
import { Currency, MovementType, PaymentKind } from '@/typings/domain/enums'

export type MoneyByCurrency = { ars: number; usd: number }

export type EntriesFlowSummary = {
  totalIn: MoneyByCurrency
  totalOut: MoneyByCurrency
  difference: MoneyByCurrency
}

const emptyMoney = (): MoneyByCurrency => ({ ars: 0, usd: 0 })

function addMoney(total: MoneyByCurrency, amount: number, currency: Currency): void {
  if (currency === Currency.USD) total.usd += amount
  else total.ars += amount
}

/** Entró / salió por moneda: los dólares nunca se mezclan con los pesos. */
export function computeEntriesFlowSummary(entries: UnifiedEntry[]): EntriesFlowSummary {
  const totalIn = emptyMoney()
  const totalOut = emptyMoney()

  entries.forEach((entry) => {
    const isIncome =
      entry.origin === 'payment'
        ? entry.kind === PaymentKind.DEPOSIT
        : entry.movement.type === MovementType.INCOME
    const isExpense =
      entry.origin === 'payment'
        ? entry.kind !== PaymentKind.DEPOSIT
        : entry.movement.type === MovementType.EXPENSE
    const currency = entry.origin === 'payment' ? Currency.ARS : entry.currency

    if (isIncome) addMoney(totalIn, entry.amount, currency)
    else if (isExpense) addMoney(totalOut, entry.amount, currency)
  })

  return {
    totalIn,
    totalOut,
    difference: { ars: totalIn.ars - totalOut.ars, usd: totalIn.usd - totalOut.usd }
  }
}
