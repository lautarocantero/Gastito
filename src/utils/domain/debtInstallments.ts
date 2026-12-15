import type { Debt } from '@/typings/domain/types'
import { parseAmountInput } from '@/utils/formatting/parseAmountInput'

/** Monto de la cuota número `index + 1` (index desde 0): el de la lista si existe, si no el fijo. */
export function resolveInstallmentAmount(
  debt: Pick<Debt, 'installmentAmount' | 'installmentAmounts'>,
  index: number
): number | undefined {
  return debt.installmentAmounts?.[index] ?? debt.installmentAmount
}

/** "143.181,74" por línea (o separado por ; o espacios) → [143181.74]. Descarta lo inválido. */
export function parseInstallmentAmounts(text: string): number[] | undefined {
  const amounts = text
    .split(/[\n;\s]+/)
    .filter((chunk) => chunk.trim() !== '')
    .map((chunk) => parseAmountInput(chunk))
    .filter((value) => Number.isFinite(value) && value > 0)
  return amounts.length > 0 ? amounts : undefined
}

export function formatInstallmentAmounts(amounts: number[] | undefined): string {
  return (amounts ?? []).map((value) => String(value).replace('.', ',')).join('\n')
}
