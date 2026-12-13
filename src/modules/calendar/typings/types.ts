import type { Currency } from '@/typings/domain/enums'
import type { CalendarBadgeKind, CalendarEventKind } from './enums'

export type CalendarEventSource = 'payment' | 'movement' | 'debt'

export type CalendarDayEvent = {
  id: string
  kind: CalendarEventKind
  amount: number
  currency: Currency
  label: string
  source: CalendarEventSource
  /** Pago fijo: un pago o servicio cargado en "Pagos" (no un gasto suelto ni una cuota de deuda). */
  isFixed: boolean
  /** Gasto con tarjeta de crédito (compra suelta o pago fijo cargado a la tarjeta). */
  isCard: boolean
  accountId?: string
  isFinalInstallment?: boolean
}

export type MonthItem = CalendarDayEvent & { isoDate: string }

export type CalendarDayBadge = {
  kind: CalendarBadgeKind
  label: string
  amount?: number
  usdAmount?: number
  accountId?: string
  accountName?: string
  dueDate?: string
}

export type CalendarDay = {
  dayOfMonth: number
  isoDate: string
  isToday: boolean
  isCurrentMonth: boolean
  isPast: boolean
  events: CalendarDayEvent[]
  badges: CalendarDayBadge[]
  isCardPaymentPeriod: boolean
}

export type MonthlyProgress = {
  totalDue: number
  paidSoFar: number
  totalDueUsd: number
  paidSoFarUsd: number
  progressPercent: number
}

export type FinalInstallmentSummary = {
  concept: string
  daysUntil: number
}

export type CalendarData = {
  weeks: CalendarDay[][]
  monthLabel: string
  progress: MonthlyProgress
  finalInstallmentPayments: FinalInstallmentSummary[]
  /** Todo lo que se paga en el mes (sin ingresos), para la calculadora. */
  monthItems: MonthItem[]
}
