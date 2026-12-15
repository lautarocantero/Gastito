import { resolveInstallmentAmount } from '@/utils/domain/debtInstallments'
import { useMemo } from 'react'
import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  eachDayOfInterval,
  format,
  parseISO,
  startOfDay,
  startOfMonth,
  subDays,
  subMonths
} from 'date-fns'
import { es } from 'date-fns/locale'
import { useAppSelector } from '@/store/hooks'
import { selectAllPayments } from '@/store/payments/paymentsSelectors'
import { selectAllMovements } from '@/store/movements/movementsSelectors'
import { selectAllDebts } from '@/store/debts/debtsSelectors'
import { selectAllAccounts } from '@/store/accounts/accountsSelectors'
import { selectAllCategories } from '@/store/categories/categoriesSelectors'
import {
  AccountType,
  Currency,
  DebtDirection,
  DebtStatus,
  MovementType,
  PaymentFrequency,
  PaymentKind,
  PaymentStatus
} from '@/typings/domain/enums'
import { resolvePaymentDisplayDate } from '@/utils/domain/resolvePaymentDisplayDate'
import { allocateCardPayments } from '@/utils/domain/computeCardDebts'
import { resolveCardMovementCycle } from '@/utils/domain/resolveCardMovementCycle'
import { resolveMovementConcept } from '@/utils/domain/resolveMovementConcept'
import { isFinalInstallmentPayment } from '@/utils/domain/isFinalInstallmentPayment'
import { computeNextClosingDate } from '@/utils/domain/computeNextClosingDate'
import { computeNextInstallmentDate } from '@/utils/domain/computeNextInstallmentDate'
import { computeNextDueDate } from '@/utils/domain/computeNextDueDate'
import { buildCalendarWeeks } from './buildCalendarWeeks'
import { CalendarBadgeKind, CalendarEventKind } from './typings/enums'
import type { Account, Category, Debt, Movement, Payment } from '@/typings/domain/types'
import type {
  CalendarData,
  CalendarDayBadge,
  CalendarDayEvent,
  FinalInstallmentSummary,
  MonthItem
} from './typings/types'

export type CalendarSourceData = {
  payments: Payment[]
  movements: Movement[]
  accounts: Account[]
  debts: Debt[]
  categories: Category[]
}

export function useCalendarSourceData(): CalendarSourceData {
  const payments = useAppSelector(selectAllPayments)
  const movements = useAppSelector(selectAllMovements)
  const accounts = useAppSelector(selectAllAccounts)
  const debts = useAppSelector(selectAllDebts)
  const categories = useAppSelector(selectAllCategories)
  return useMemo(
    () => ({ payments, movements, accounts, debts, categories }),
    [payments, movements, accounts, debts, categories]
  )
}

export function useCalendarData(monthOffset = 0): CalendarData {
  const source = useCalendarSourceData()
  return useMemo(() => computeCalendarData(source, monthOffset), [source, monthOffset])
}

export function computeCalendarData(
  { payments, movements, accounts, debts, categories }: CalendarSourceData,
  monthOffset: number
): CalendarData {
  {
    const today = startOfDay(new Date())
    const referenceDate = addMonths(today, monthOffset)
    const currentMonth = format(referenceDate, 'yyyy-MM')
    const accountsById = new Map(accounts.map((account) => [account.id, account]))
    const remainingById = allocateCardPayments(accounts, movements)

    const paymentsWithDisplayDate = payments.map((payment) => ({
      ...payment,
      accountName: accountsById.get(payment.accountId)?.name ?? 'Cuenta sin definir',
      displayDate: resolvePaymentDisplayDate(payment, accountsById.get(payment.accountId), today)
    }))

    const paymentsThisMonth = paymentsWithDisplayDate.filter((payment) =>
      payment.displayDate.startsWith(currentMonth)
    )
    const incomesThisMonth = movements.filter(
      (movement) => movement.type === MovementType.INCOME && movement.date.startsWith(currentMonth)
    )
    const paymentsById = new Map(payments.map((payment) => [payment.id, payment]))
    // Un gasto de tarjeta que vino de un pago fijo ya pagado se muestra como compra del resumen,
    // salvo que ese mismo pago siga como pagado (ahí el pago ya lo representa).
    const looseMovements = movements
      .filter((movement) => movement.type !== MovementType.INCOME)
      .map((movement) => {
        const cycle = resolveCardMovementCycle(
          movement,
          accountsById.get(movement.accountId),
          remainingById,
          today
        )
        return {
          movement,
          cycle,
          displayDate: cycle?.displayDate ?? movement.date
        }
      })
      .filter(({ movement, cycle }) => {
        if (movement.paymentId == null) return true
        if (cycle == null) return false
        return paymentsById.get(movement.paymentId)?.status !== PaymentStatus.PAID
      })
    const looseMovementsThisMonth = looseMovements.filter((entry) =>
      entry.displayDate.startsWith(currentMonth)
    )

    // Cuotas de deudas que vencen en el mes (solo lo que se paga ese mes, no el saldo total).
    const debtInstallmentsThisMonth: {
      id: string
      isoDate: string
      amount: number
      label: string
    }[] = []
    debts
      .filter(
        (debt) =>
          debt.direction === DebtDirection.OWED_BY_HOUSEHOLD &&
          debt.status === DebtStatus.ACTIVE &&
          debt.nextInstallmentDate &&
          (debt.installmentAmount ?? 0) > 0
      )
      .forEach((debt) => {
        let isoDate = debt.nextInstallmentDate as string
        let remaining = debt.installmentsTotal
          ? debt.installmentsTotal - (debt.installmentsPaid ?? 0)
          : Infinity
        let guard = 0
        let installmentIndex = debt.installmentsPaid ?? 0
        while (remaining > 0 && isoDate.slice(0, 7) <= currentMonth && guard < 400) {
          if (isoDate.startsWith(currentMonth)) {
            debtInstallmentsThisMonth.push({
              id: `debt-${debt.id}-${isoDate}`,
              isoDate,
              amount: resolveInstallmentAmount(debt, installmentIndex) as number,
              label: debt.name
            })
          }
          if (debt.frequency === PaymentFrequency.ONCE) break
          isoDate = computeNextInstallmentDate(isoDate, debt.frequency)
          remaining -= 1
          installmentIndex += 1
          guard += 1
        }
      })

    const eventsByIsoDate = new Map<string, CalendarDayEvent[]>()
    const pushEvent = (isoDate: string, event: CalendarDayEvent): void => {
      const existing = eventsByIsoDate.get(isoDate)
      if (existing) {
        existing.push(event)
      } else {
        eventsByIsoDate.set(isoDate, [event])
      }
    }

    const isCardAccount = (accountId: string): boolean =>
      accountsById.get(accountId)?.type === AccountType.CREDIT_CARD
    const movementCurrency = (movement: { currency?: Currency; accountId: string }): Currency =>
      movement.currency ?? accountsById.get(movement.accountId)?.currency ?? Currency.ARS

    paymentsThisMonth.forEach((payment) => {
      pushEvent(payment.displayDate, {
        id: payment.id,
        kind:
          payment.kind === PaymentKind.DEPOSIT
            ? CalendarEventKind.INCOME
            : payment.status === PaymentStatus.PAID
              ? CalendarEventKind.PAID
              : CalendarEventKind.PENDING,
        amount: payment.amount,
        currency: Currency.ARS,
        label: payment.concept,
        source: 'payment',
        isFixed: true,
        isCard: isCardAccount(payment.accountId),
        accountId: payment.accountId,
        isFinalInstallment: isFinalInstallmentPayment(payment)
      })
    })
    incomesThisMonth.forEach((movement) => {
      pushEvent(movement.date, {
        id: movement.id,
        kind: CalendarEventKind.INCOME,
        amount: movement.amount,
        currency: movementCurrency(movement),
        label: resolveMovementConcept(movement, payments, categories),
        source: 'movement',
        isFixed: false,
        isCard: false,
        accountId: movement.accountId
      })
    })
    looseMovementsThisMonth.forEach(({ movement, cycle, displayDate }) => {
      const isPending = cycle?.status === PaymentStatus.PENDING
      pushEvent(displayDate, {
        id: movement.id,
        kind: isPending ? CalendarEventKind.PENDING : CalendarEventKind.PAID,
        // Si se pagó una parte, en el día de vencimiento queda solo lo que falta.
        amount: isPending ? (cycle?.remaining ?? movement.amount) : movement.amount,
        currency: movementCurrency(movement),
        label: resolveMovementConcept(movement, payments, categories),
        source: 'movement',
        isFixed: movement.paymentId != null,
        isCard: cycle != null,
        accountId: movement.accountId
      })
    })

    debtInstallmentsThisMonth.forEach((installment) => {
      pushEvent(installment.isoDate, {
        id: installment.id,
        kind: CalendarEventKind.PENDING,
        amount: installment.amount,
        currency: Currency.ARS,
        label: `Cuota · ${installment.label}`,
        source: 'debt',
        isFixed: false,
        isCard: false
      })
    })

    const badgesByIsoDate = new Map<string, CalendarDayBadge[]>()
    const pushBadge = (isoDate: string, badge: CalendarDayBadge): void => {
      const existing = badgesByIsoDate.get(isoDate)
      if (existing) {
        existing.push(badge)
      } else {
        badgesByIsoDate.set(isoDate, [badge])
      }
    }

    const cardPaymentPeriodIsoDates = new Set<string>()
    const sumEvents = (isoDate: string, accountId: string, currency: Currency): number =>
      (eventsByIsoDate.get(isoDate) ?? [])
        .filter(
          (event) =>
            event.accountId === accountId &&
            event.currency === currency &&
            event.kind !== CalendarEventKind.INCOME &&
            event.isCard
        )
        .reduce((sum, event) => sum + event.amount, 0)

    accounts
      .filter(
        (account) =>
          account.type === AccountType.CREDIT_CARD && account.closingDay && account.dueDay
      )
      .forEach((account) => {
        // Cierre del mes anterior (su vencimiento puede caer en este mes) y del mes en curso.
        const monthStarts = [subMonths(startOfMonth(referenceDate), 1), startOfMonth(referenceDate)]
        monthStarts.forEach((monthStart) => {
          const closingIso = computeNextClosingDate(account.closingDay as number, monthStart)
          const dueIso = computeNextDueDate(closingIso, account.dueDay as number)

          if (closingIso.startsWith(currentMonth)) {
            pushBadge(closingIso, {
              kind: CalendarBadgeKind.CARD_CLOSING,
              label: `Cierre de tarjeta · ${account.name}`,
              amount: sumEvents(closingIso, account.id, Currency.ARS),
              usdAmount: sumEvents(closingIso, account.id, Currency.USD),
              accountId: account.id,
              accountName: account.name,
              dueDate: dueIso
            })
          }

          if (dueIso.startsWith(currentMonth)) {
            pushBadge(dueIso, {
              kind: CalendarBadgeKind.CARD_DUE,
              label: `Vencimiento de tarjeta · ${account.name}`,
              amount: sumEvents(dueIso, account.id, Currency.ARS),
              usdAmount: sumEvents(dueIso, account.id, Currency.USD),
              accountId: account.id,
              accountName: account.name,
              dueDate: dueIso
            })
          }

          eachDayOfInterval({
            start: addDays(parseISO(closingIso), 1),
            end: subDays(parseISO(dueIso), 1)
          })
            .map((date) => format(date, 'yyyy-MM-dd'))
            .filter((isoDate) => isoDate.startsWith(currentMonth))
            .forEach((isoDate) => cardPaymentPeriodIsoDates.add(isoDate))
        })
      })

    eventsByIsoDate.forEach((events, isoDate) => {
      if (events.some((event) => event.kind === CalendarEventKind.INCOME)) {
        pushBadge(isoDate, { kind: CalendarBadgeKind.INCOME, label: 'Ingreso' })
      }
    })

    const weeks = buildCalendarWeeks(
      referenceDate,
      today,
      eventsByIsoDate,
      badgesByIsoDate,
      cardPaymentPeriodIsoDates
    )

    const monthItems: MonthItem[] = []
    eventsByIsoDate.forEach((events, isoDate) => {
      events
        // Solo lo que hay que pagar: sin ingresos ni gastos sueltos que ya salieron de una cuenta.
        .filter(
          (event) =>
            event.kind !== CalendarEventKind.INCOME &&
            !(event.source === 'movement' && !event.isCard)
        )
        .forEach((event) => monthItems.push({ ...event, isoDate }))
    })
    monthItems.sort((a, b) => a.isoDate.localeCompare(b.isoDate))

    const sumItems = (predicate: (item: MonthItem) => boolean, currency: Currency): number =>
      monthItems
        .filter((item) => item.currency === currency && predicate(item))
        .reduce((total, item) => total + item.amount, 0)
    const isPaidItem = (item: MonthItem): boolean => item.kind === CalendarEventKind.PAID
    const always = (): boolean => true
    const totalDue = sumItems(always, Currency.ARS)
    const paidSoFar = sumItems(isPaidItem, Currency.ARS)

    const finalInstallmentPayments: FinalInstallmentSummary[] = paymentsThisMonth
      .filter((payment) => isFinalInstallmentPayment(payment))
      .map((payment) => ({
        concept: payment.concept,
        daysUntil: differenceInCalendarDays(parseISO(payment.displayDate), today)
      }))
      .filter((entry) => entry.daysUntil >= 0)
      .sort((a, b) => a.daysUntil - b.daysUntil)

    return {
      weeks,
      monthLabel: format(referenceDate, "MMMM 'de' yyyy", { locale: es }),
      progress: {
        totalDue,
        paidSoFar,
        totalDueUsd: sumItems(always, Currency.USD),
        paidSoFarUsd: sumItems(isPaidItem, Currency.USD),
        progressPercent: totalDue > 0 ? Math.min(100, Math.round((paidSoFar / totalDue) * 100)) : 0
      },
      finalInstallmentPayments,
      monthItems
    }
  }
}
