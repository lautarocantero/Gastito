import type { Account, Movement, Payment } from '@/typings/domain/types'

export type UpcomingPaymentView =
  | {
      kind: 'payment'
      payment: Payment
      accountName: string
      displayDate: string
    }
  | {
      kind: 'cardClosing'
      accountId: string
      accountName: string
      amount: number
      displayDate: string
      paymentCount: number
    }

export type RecentMovementView = {
  movement: Movement
  accountName: string
}

export type HomeDebtItem = {
  id: string
  name: string
  counterparty: string
  amount: number
}

/** Saldo disponible al cierre de cada día del mes en curso (real hasta hoy, proyectado después). */
export type BalancePoint = {
  day: number
  balance: number
  projected: boolean
}

export type HomeData = {
  debts: HomeDebtItem[]
  totalDebt: number
  totalAvailable: number
  usdBalance: number
  usdRate: number | null
  accounts: Account[]
  pendingTotal: number
  pendingCount: number
  remainingAfterPayments: number
  upcomingPayments: UpcomingPaymentView[]
  upcomingExtraCount: number
  upcomingExtraTotal: number
  recentMovements: RecentMovementView[]
  balanceSeries: BalancePoint[]
  todayDay: number
  daysInMonth: number
  projectedEndBalance: number
  monthIncome: number
  monthExpense: number
  totalSaved: number
}
