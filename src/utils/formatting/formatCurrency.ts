export function formatCurrency(amount: number, currency: 'ARS' | 'USD' = 'ARS'): string {
  // Los dólares llevan el código ("USD 376,00") para que no se confundan con los pesos ("$").
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency,
    currencyDisplay: currency === 'USD' ? 'code' : 'symbol',
    maximumFractionDigits: currency === 'USD' ? 2 : 0
  }).format(amount)
}

/** Monto de una cuenta con su moneda a la vista: "$ 25 ARS" o "USD 376,00". */
export function formatAccountAmount(amount: number, currency: 'ARS' | 'USD' = 'ARS'): string {
  return currency === 'USD' ? formatCurrency(amount, 'USD') : `${formatCurrency(amount)} ARS`
}
