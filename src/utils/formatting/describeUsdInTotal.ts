import { formatCurrency } from './formatCurrency'

/** Aclaración bajo el total: cuántos dólares incluye y a qué cotización, o null si no hay dólares. */
export function describeUsdInTotal(usdBalance: number, usdRate: number | null): string | null {
  if (usdBalance === 0) return null
  const usd = formatCurrency(usdBalance, 'USD')
  if (!usdRate) return `Sin cotización del dólar cripto: ${usd} no están sumados al total`
  return `Incluye ${usd} a ${formatCurrency(usdRate)} (dólar cripto)`
}
