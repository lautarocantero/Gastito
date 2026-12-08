import type { Account } from '@/typings/domain/types'
import { AccountType, Currency } from '@/typings/domain/enums'

export function computeAvailableBalance(accounts: Account[]): number {
  return accounts
    .filter((account) => account.type !== AccountType.CREDIT_CARD && account.currency !== Currency.USD)
    .reduce((total, account) => total + account.balance, 0)
}
