import { useCallback, useEffect, useState } from 'react'

const DOLLARS_URL = 'https://dolarapi.com/v1/dolares'
const OTHER_CURRENCIES_URL = 'https://dolarapi.com/v1/cotizaciones'

export type CurrencyQuote = {
  /** Identificador estable, ej. "USD:blue" o "EUR:oficial". */
  id: string
  /** Texto para mostrar, ej. "Dólar Blue" o "Euro". */
  label: string
  /** Código de la moneda, ej. "USD". */
  currency: string
  compra: number
  venta: number
  updatedAt: string
}

export type UseCurrencyQuotesResult = {
  quotes: CurrencyQuote[]
  isLoading: boolean
  hasError: boolean
  refresh: () => void
}

type RawQuote = {
  moneda?: string
  casa: string
  nombre: string
  compra: number
  venta: number
  fechaActualizacion?: string
}

function isRawQuote(value: unknown): value is RawQuote {
  const quote = value as Partial<RawQuote> | null
  return (
    typeof quote?.casa === 'string' &&
    typeof quote.nombre === 'string' &&
    typeof quote.compra === 'number' &&
    typeof quote.venta === 'number'
  )
}

async function fetchList(url: string): Promise<RawQuote[]> {
  const response = await fetch(url, { cache: 'no-store' })
  if (!response.ok) throw new Error('quotes')
  const body: unknown = await response.json()
  return Array.isArray(body) ? body.filter(isRawQuote) : []
}

/**
 * Cotizaciones del dólar (oficial, blue, MEP, cripto…) y de otras monedas (euro, real, etc.).
 * Se consultan de nuevo cada vez que se abre la pantalla.
 */
export function useCurrencyQuotes(): UseCurrencyQuotesResult {
  const [quotes, setQuotes] = useState<CurrencyQuote[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    setIsLoading(true)
    setHasError(false)
    Promise.all([fetchList(DOLLARS_URL), fetchList(OTHER_CURRENCIES_URL)])
      .then(([dollars, others]) => {
        if (!active) return
        const fromDollars: CurrencyQuote[] = dollars.map((quote) => ({
          id: `USD:${quote.casa}`,
          label: `Dólar ${quote.nombre}`,
          currency: 'USD',
          compra: quote.compra,
          venta: quote.venta,
          updatedAt: quote.fechaActualizacion ?? ''
        }))
        // El dólar oficial ya viene en la primera lista.
        const fromOthers: CurrencyQuote[] = others
          .filter((quote) => quote.moneda && quote.moneda !== 'USD')
          .map((quote) => ({
            id: `${quote.moneda}:${quote.casa}`,
            label: quote.nombre,
            currency: quote.moneda as string,
            compra: quote.compra,
            venta: quote.venta,
            updatedAt: quote.fechaActualizacion ?? ''
          }))
        setQuotes([...fromDollars, ...fromOthers])
      })
      .catch(() => {
        if (active) setHasError(true)
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return (): void => {
      active = false
    }
  }, [reloadKey])

  const refresh = useCallback((): void => setReloadKey((key) => key + 1), [])
  return { quotes, isLoading, hasError, refresh }
}
