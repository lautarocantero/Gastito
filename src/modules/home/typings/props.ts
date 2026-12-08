import type { Account } from '@/typings/domain/types'
import type { BalancePoint, HomeDebtItem, RecentMovementView, UpcomingPaymentView } from './types'

export type HeroBalanceCardProps = {
  totalAvailable: number
  usdBalance: number
  usdRate: number | null
  accounts: Account[]
  balanceSeries: BalancePoint[]
  todayDay: number
  daysInMonth: number
  projectedEndBalance: number
}

export type MonthStatusCardsProps = {
  pendingTotal: number
  pendingCount: number
  remainingAfterPayments: number
}

export type BalanceChartProps = {
  series: BalancePoint[]
  todayDay: number
  daysInMonth: number
  hidden: boolean
}

export type HomeStatsRowProps = {
  monthIncome: number
  monthExpense: number
  totalSaved: number
  totalDebt: number
}

export type UpcomingPaymentsListProps = {
  payments: UpcomingPaymentView[]
  extraCount: number
  extraTotal: number
}

export type RecentMovementsListProps = {
  movements: RecentMovementView[]
}

export type HomeDebtsCardProps = {
  debts: HomeDebtItem[]
  totalDebt: number
}
