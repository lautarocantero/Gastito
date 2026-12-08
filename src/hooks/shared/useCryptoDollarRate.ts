import { useEffect, useState } from 'react'

const RATE_URL = 'https://dolarapi.com/v1/dolares/cripto'
const STORAGE_KEY = 'gastito-crypto-dollar-rate'
const MAX_AGE_MS = 10 * 60 * 1000

type StoredRate = { rate: number; at: number }

function readStored(): StoredRate | null {
  try {
    const parsed = JSON.parse(
      window.localStorage.getItem(STORAGE_KEY) ?? 'null'
    ) as StoredRate | null
    return parsed && Number.isFinite(parsed.rate) && parsed.rate > 0 ? parsed : null
  } catch {
    return null
  }
}

let pending: Promise<number | null> | null = null

/** Pide la cotización del dólar cripto (promedio compra/venta). No manda ningún dato tuyo. */
function fetchRate(): Promise<number | null> {
  pending ??= fetch(RATE_URL)
    .then((response) => (response.ok ? response.json() : Promise.reject(new Error('rate'))))
    .then((body: { compra?: number; venta?: number }) => {
      if (typeof body.compra !== 'number' || typeof body.venta !== 'number') return null
      const rate = (body.compra + body.venta) / 2
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ rate, at: Date.now() }))
      } catch {
        // cache opcional
      }
      return rate
    })
    .catch(() => null)
    .finally(() => {
      pending = null
    })
  return pending
}

/** Pesos por dólar cripto, o null si todavía no hay cotización (sin internet y sin caché). */
export function useCryptoDollarRate(): number | null {
  const [rate, setRate] = useState<number | null>(() => readStored()?.rate ?? null)

  useEffect((): (() => void) | undefined => {
    const stored = readStored()
    if (stored && Date.now() - stored.at < MAX_AGE_MS) return undefined
    let active = true
    void fetchRate().then((fresh) => {
      if (active && fresh != null) setRate(fresh)
    })
    return () => {
      active = false
    }
  }, [])

  return rate
}
