import type { Account } from '@/typings/domain/types'
import { AccountType, Currency } from '@/typings/domain/enums'

const isUsd = (account: Account): boolean => account.currency === Currency.USD

/** Saldo en pesos de las cuentas que no son tarjeta ni están en dólares. */
export function computeAvailableBalance(accounts: Account[]): number {
  return accounts
    .filter((account) => account.type !== AccountType.CREDIT_CARD && !isUsd(account))
    .reduce((total, account) => total + account.balance, 0)
}

/** Dólares disponibles (cuentas que no son tarjeta y están en USD). */
export function computeUsdBalance(accounts: Account[]): number {
  return accounts
    .filter((account) => account.type !== AccountType.CREDIT_CARD && isUsd(account))
    .reduce((total, account) => total + account.balance, 0)
}
