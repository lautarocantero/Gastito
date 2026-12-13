import { formatCurrency } from './formatCurrency'

/** "$ 575.577" o "$ 575.577 + USD 39,65"; solo dólares si no hay pesos. */
export function formatMoneyPair(ars: number, usd: number): string {
  if (usd <= 0) return formatCurrency(ars)
  if (ars <= 0) return formatCurrency(usd, 'USD')
  return `${formatCurrency(ars)} + ${formatCurrency(usd, 'USD')}`
}
