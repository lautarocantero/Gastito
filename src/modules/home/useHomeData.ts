import { useMemo } from 'react'
import { useAppSelector } from '@/store/hooks'
import { selectAllAccounts } from '@/store/accounts/accountsSelectors'
import { selectPendingPayments } from '@/store/payments/paymentsSelectors'
import { selectAllMovements, selectRecentMovements } from '@/store/movements/movementsSelectors'
import { selectActiveDebts } from '@/store/debts/debtsSelectors'
import { selectTotalSaved } from '@/store/savings/savingsSelectors'
import { allocateCardPayments, computeCardDebts } from '@/utils/domain/computeCardDebts'
import { resolveCardMovementCycle } from '@/utils/domain/resolveCardMovementCycle'
import { computePendingTotal } from '@/utils/domain/computePendingTotal'
import { resolvePaymentDisplayDate } from '@/utils/domain/resolvePaymentDisplayDate'
import {
  AccountType,
  DebtDirection,
  MovementType,
  PaymentKind,
  PaymentStatus
} from '@/typings/domain/enums'
import { useTotalAvailable } from '@/hooks/shared/useTotalAvailable'
import type { Account, Movement } from '@/typings/domain/types'
import type { BalancePoint, HomeData, HomeDebtItem, UpcomingPaymentView } from './typings/types'

const UPCOMING_PAYMENTS_LIMIT = 3
const RECENT_MOVEMENTS_LIMIT = 5

const toIsoDay = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

/** Cuánto cambia el saldo disponible (cuentas que no son tarjeta) con un movimiento. */
function availableEffect(movement: Movement, accountsById: Map<string, Account>): number {
  const account = accountsById.get(movement.accountId)
  if (!account || account.type === AccountType.CREDIT_CARD) return 0
  const amount = Math.abs(movement.amount)
  if (movement.type === MovementType.INCOME) return amount
  if (movement.type === MovementType.EXPENSE) return -amount
  if (movement.type === MovementType.TRANSFER) {
    const target = movement.toAccountId ? accountsById.get(movement.toAccountId) : undefined
    // Transferir entre cuentas propias no cambia el total; pagar una tarjeta sí lo baja.
    return target && target.type !== AccountType.CREDIT_CARD ? 0 : -amount
  }
  return 0
}

export function useHomeData(): HomeData {
  const { total: totalAvailable, usdBalance, usdRate } = useTotalAvailable()
  const accounts = useAppSelector(selectAllAccounts)
  const pendingPayments = useAppSelector(selectPendingPayments)
  const allMovements = useAppSelector(selectAllMovements)
  const activeDebts = useAppSelector(selectActiveDebts)
  const totalSaved = useAppSelector(selectTotalSaved)
  const recentMovements = useAppSelector((state) =>
    selectRecentMovements(state, RECENT_MOVEMENTS_LIMIT)
  )

  return useMemo(() => {
    const pendingExpensePayments = pendingPayments.filter(
      (payment) => payment.kind !== PaymentKind.DEPOSIT
    )
    const accountsById = new Map(accounts.map((account) => [account.id, account]))
    const remainingById = allocateCardPayments(accounts, allMovements)
    const pendingCardMovements = allMovements.flatMap((movement) => {
      if (movement.paymentId != null) return []
      const account = accountsById.get(movement.accountId)
      const cycle = resolveCardMovementCycle(movement, account, remainingById)
      return cycle && cycle.status === PaymentStatus.PENDING && account ? [{ account, cycle }] : []
    })
    const pendingTotal =
      computePendingTotal(pendingExpensePayments) +
      pendingCardMovements.reduce((sum, { cycle }) => sum + cycle.remaining, 0)
    const sortedAccounts = [...accounts].sort((a, b) => b.balance - a.balance)

    const nonCardPayments: UpcomingPaymentView[] = []
    const cardGroups = new Map<
      string,
      {
        accountId: string
        accountName: string
        amount: number
        displayDate: string
        paymentCount: number
      }
    >()
    const addToCardGroup = (
      accountId: string,
      accountName: string,
      displayDate: string,
      amount: number
    ): void => {
      const key = `${accountId}|${displayDate}`
      const existing = cardGroups.get(key)
      if (existing) {
        existing.amount += amount
        existing.paymentCount += 1
      } else {
        cardGroups.set(key, { accountId, accountName, amount, displayDate, paymentCount: 1 })
      }
    }

    for (const payment of pendingPayments) {
      const account = accountsById.get(payment.accountId)
      const displayDate = resolvePaymentDisplayDate(payment, account)

      if (account?.type === AccountType.CREDIT_CARD) {
        addToCardGroup(account.id, account.name, displayDate, payment.amount)
        continue
      }

      nonCardPayments.push({
        kind: 'payment',
        payment,
        accountName: account?.name ?? 'Cuenta sin definir',
        displayDate
      })
    }

    pendingCardMovements.forEach(({ account, cycle }) =>
      addToCardGroup(account.id, account.name, cycle.displayDate, cycle.remaining)
    )

    const cardClosings: UpcomingPaymentView[] = Array.from(cardGroups.values()).map((group) => ({
      kind: 'cardClosing',
      accountId: group.accountId,
      accountName: group.accountName,
      amount: group.amount,
      displayDate: group.displayDate,
      paymentCount: group.paymentCount
    }))

    const entryAmount = (entry: UpcomingPaymentView): number =>
      entry.kind === 'payment' ? entry.payment.amount : entry.amount
    const allUpcoming = [...nonCardPayments, ...cardClosings].sort((a, b) =>
      a.displayDate.localeCompare(b.displayDate)
    )
    const upcomingPayments = allUpcoming.slice(0, UPCOMING_PAYMENTS_LIMIT)
    const extraUpcoming = allUpcoming.slice(UPCOMING_PAYMENTS_LIMIT)

    // — Serie de saldo del mes: real hasta hoy, proyectada con los pagos pendientes —
    const now = new Date()
    const todayIso = toIsoDay(now)
    const monthPrefix = todayIso.slice(0, 7)
    const todayDay = now.getDate()
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
    const dayInMonth = (iso: string): number | null =>
      iso.slice(0, 7) === monthPrefix ? Number(iso.slice(8, 10)) : null

    const realDelta = new Array<number>(daysInMonth + 2).fill(0)
    let monthIncome = 0
    let monthExpense = 0
    for (const movement of allMovements) {
      const day = dayInMonth(movement.date)
      if (day == null || day > todayDay) continue
      realDelta[day] += availableEffect(movement, accountsById)
      if (movement.type === MovementType.INCOME) monthIncome += Math.abs(movement.amount)
      if (movement.type === MovementType.EXPENSE) monthExpense += Math.abs(movement.amount)
    }

    const projectedDelta = new Array<number>(daysInMonth + 2).fill(0)
    for (const entry of allUpcoming) {
      const isDeposit = entry.kind === 'payment' && entry.payment.kind === PaymentKind.DEPOSIT
      const signed = isDeposit ? entryAmount(entry) : -entryAmount(entry)
      // Lo vencido se asume que se paga mañana; lo de meses siguientes no entra.
      const day = entry.displayDate <= todayIso ? todayDay + 1 : dayInMonth(entry.displayDate)
      if (day == null || day > daysInMonth) continue
      projectedDelta[day] += signed
    }

    const balanceSeries: BalancePoint[] = []
    let running = totalAvailable
    const realPoints: BalancePoint[] = []
    for (let day = todayDay; day >= 1; day--) {
      realPoints.unshift({ day, balance: running, projected: false })
      running -= realDelta[day]
    }
    balanceSeries.push(...realPoints)
    running = totalAvailable
    for (let day = todayDay + 1; day <= daysInMonth; day++) {
      running += projectedDelta[day]
      balanceSeries.push({ day, balance: running, projected: true })
    }
    const projectedEndBalance = balanceSeries[balanceSeries.length - 1]?.balance ?? totalAvailable

    const recentMovementsView = recentMovements.map((movement) => ({
      movement,
      accountName: accountsById.get(movement.accountId)?.name ?? 'Cuenta sin definir'
    }))

    const storedDebtItems: HomeDebtItem[] = activeDebts
      .filter(
        (debt) => debt.direction === DebtDirection.OWED_BY_HOUSEHOLD && debt.outstandingBalance > 0
      )
      .map((debt) => ({
        id: debt.id,
        name: debt.name,
        counterparty: debt.counterparty,
        amount: debt.outstandingBalance
      }))
    const cardDebtItems: HomeDebtItem[] = computeCardDebts(accounts, allMovements).map((debt) => ({
      id: `card-${debt.account.id}`,
      name: debt.account.name,
      counterparty: debt.bankName,
      amount: debt.totalRemaining
    }))
    const debts = [...cardDebtItems, ...storedDebtItems]

    return {
      debts,
      totalDebt: debts.reduce((sum, debt) => sum + debt.amount, 0),
      pendingCount: pendingExpensePayments.length + pendingCardMovements.length,
      totalAvailable,
      usdBalance,
      usdRate,
      accounts: sortedAccounts,
      pendingTotal,
      remainingAfterPayments: totalAvailable - pendingTotal,
      upcomingPayments,
      upcomingExtraCount: extraUpcoming.length,
      upcomingExtraTotal: extraUpcoming.reduce((sum, entry) => sum + entryAmount(entry), 0),
      recentMovements: recentMovementsView,
      balanceSeries,
      todayDay,
      daysInMonth,
      projectedEndBalance,
      monthIncome,
      monthExpense,
      totalSaved
    }
  }, [
    totalAvailable,
    usdBalance,
    usdRate,
    accounts,
    pendingPayments,
    allMovements,
    activeDebts,
    recentMovements,
    totalSaved
  ])
}
