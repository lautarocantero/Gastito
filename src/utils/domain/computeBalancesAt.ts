import { AccountType, Currency, MovementType } from '@/typings/domain/enums'
import type { Account, Movement } from '@/typings/domain/types'

export type BalancesByCurrency = { ars: number; usd: number }

const accountCurrency = (account: Account): Currency => account.currency ?? Currency.ARS

/**
 * Plata disponible (cuentas que no son tarjeta) al final de `isoDate`, según los registros:
 * parte del saldo actual y deshace los movimientos posteriores a esa fecha. Un movimiento cuya
 * moneda no coincide con la de la cuenta (y sin `toAmount`) no se puede convertir, así que se omite.
 */
export function computeBalancesAt(
  accounts: Account[],
  movements: Movement[],
  isoDate: string,
  todayIso: string
): BalancesByCurrency {
  const balanceById = new Map<string, number>()
  const accountsById = new Map(accounts.map((account) => [account.id, account]))
  accounts
    .filter((account) => account.type !== AccountType.CREDIT_CARD)
    .forEach((account) => balanceById.set(account.id, account.balance))

  // Suma `delta` a la cuenta si es una cuenta de plata y la moneda del monto coincide.
  const apply = (accountId: string | undefined, delta: number, currency: Currency): void => {
    if (!accountId || !balanceById.has(accountId)) return
    const account = accountsById.get(accountId)
    if (!account || accountCurrency(account) !== currency) return
    balanceById.set(accountId, (balanceById.get(accountId) ?? 0) + delta)
  }

  movements
    .filter((movement) => movement.date > isoDate && movement.date <= todayIso)
    .forEach((movement) => {
      const from = accountsById.get(movement.accountId)
      const currency = movement.currency ?? (from ? accountCurrency(from) : Currency.ARS)
      const destinationAmount = movement.toAmount
      switch (movement.type) {
        case MovementType.INCOME:
          apply(movement.accountId, -movement.amount, currency)
          break
        case MovementType.EXPENSE:
          apply(movement.accountId, movement.amount, currency)
          break
        case MovementType.TRANSFER: {
          apply(movement.accountId, movement.amount, currency)
          const to = movement.toAccountId ? accountsById.get(movement.toAccountId) : undefined
          if (to) {
            apply(
              movement.toAccountId,
              -(destinationAmount ?? movement.amount),
              destinationAmount != null ? accountCurrency(to) : currency
            )
          }
          break
        }
        case MovementType.CARD_PAYMENT: {
          const source = movement.toAccountId ? accountsById.get(movement.toAccountId) : undefined
          if (source) {
            apply(
              movement.toAccountId,
              destinationAmount ?? movement.amount,
              destinationAmount != null ? accountCurrency(source) : currency
            )
          }
          break
        }
        default:
          break
      }
    })

  let ars = 0
  let usd = 0
  balanceById.forEach((balance, accountId) => {
    const account = accountsById.get(accountId)
    if (!account) return
    if (accountCurrency(account) === Currency.USD) usd += balance
    else ars += balance
  })
  return { ars, usd }
}
