import { addDays, addMonths, addYears, format, parseISO } from 'date-fns'
import { PaymentFrequency } from '@/typings/domain/enums'
import type { Debt } from '@/typings/domain/types'
import { parseAmountInput } from '@/utils/formatting/parseAmountInput'

export const MAX_INSTALLMENTS = 120

/** Monto de la cuota número `index + 1` (index desde 0): el de la lista si existe, si no el fijo. */
export function resolveInstallmentAmount(
  debt: Pick<Debt, 'installmentAmount' | 'installmentAmounts'>,
  index: number
): number | undefined {
  return debt.installmentAmounts?.[index] ?? debt.installmentAmount
}

/** Vencimiento (AAAA-MM-DD) de la cuota `index + 1`, contando desde el de la cuota 1. */
export function installmentDueDate(
  firstDate: string,
  frequency: PaymentFrequency | undefined,
  index: number
): string {
  if (!firstDate) return ''
  const date = parseISO(firstDate)
  if (Number.isNaN(date.getTime())) return ''
  const due =
    frequency === PaymentFrequency.DAILY
      ? addDays(date, index)
      : frequency === PaymentFrequency.YEARLY
        ? addYears(date, index)
        : addMonths(date, index)
  return format(due, 'yyyy-MM-dd')
}

/** Vencimiento de la cuota 1: el guardado, o el próximo retrocedido por las cuotas ya pagadas. */
export function resolveFirstInstallmentDate(
  debt: Pick<
    Debt,
    'firstInstallmentDate' | 'nextInstallmentDate' | 'frequency' | 'installmentsPaid'
  >
): string {
  if (debt.firstInstallmentDate) return debt.firstInstallmentDate
  if (!debt.nextInstallmentDate) return ''
  return installmentDueDate(debt.nextInstallmentDate, debt.frequency, -(debt.installmentsPaid ?? 0))
}

/** Texto de un monto para un input: "155511,75" (coma decimal, sin miles). */
export function amountToInputText(value: number | undefined): string {
  return value === undefined ? '' : String(value).replace('.', ',')
}

/** Montos por cuota de una deuda como textos de input (rellena con el fijo si no hay lista). */
export function debtInstallmentTexts(debt: Debt): string[] {
  const total = Math.min(debt.installmentsTotal ?? 0, MAX_INSTALLMENTS)
  return Array.from({ length: total }, (_, index) =>
    amountToInputText(resolveInstallmentAmount(debt, index))
  )
}

export function parseInstallmentTexts(texts: string[], count: number, same: boolean): number[] {
  return Array.from({ length: count }, (_, index) => {
    const value = parseAmountInput(same ? (texts[0] ?? '') : (texts[index] ?? ''))
    return Number.isFinite(value) ? value : 0
  })
}

type InstallmentFormValues = {
  installmentsTotal?: number
  installmentsPaid?: number
  installmentAmountsList?: string[]
  sameAmounts?: boolean
  firstInstallmentDate?: string
  frequency?: PaymentFrequency
  outstandingBalance: number
}

/** Campos de la deuda que salen del plan de cuotas del formulario. */
export function buildInstallmentFields(
  values: InstallmentFormValues
): Partial<Debt> & { outstandingBalance: number } {
  const total = Math.min(values.installmentsTotal ?? 0, MAX_INSTALLMENTS)
  if (total < 1) {
    return {
      installmentAmount: undefined,
      installmentAmounts: undefined,
      installmentsTotal: undefined,
      installmentsPaid: undefined,
      firstInstallmentDate: undefined,
      nextInstallmentDate: undefined,
      outstandingBalance: values.outstandingBalance
    }
  }
  const amounts = parseInstallmentTexts(
    values.installmentAmountsList ?? [],
    total,
    values.sameAmounts ?? false
  )
  const paid = Math.min(values.installmentsPaid ?? 0, total)
  const hasAmounts = amounts.some((amount) => amount > 0)
  const first = values.firstInstallmentDate ?? ''
  const pending = amounts.slice(paid).reduce((sum, amount) => sum + amount, 0)
  return {
    installmentAmount: amounts[Math.min(paid, total - 1)] || undefined,
    installmentAmounts: hasAmounts ? amounts : undefined,
    installmentsTotal: total,
    installmentsPaid: paid || undefined,
    firstInstallmentDate: first || undefined,
    nextInstallmentDate:
      first && paid < total ? installmentDueDate(first, values.frequency, paid) : undefined,
    outstandingBalance: hasAmounts ? Math.round(pending * 100) / 100 : values.outstandingBalance
  }
}
