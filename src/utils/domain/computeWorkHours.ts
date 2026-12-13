/** Acepta "13:26", "13,5" o "13.5" y devuelve horas decimales (0 si no se entiende). */
export function parseHoursInput(raw: string): number {
  const text = raw.trim()
  if (!text) return 0
  const clock = text.match(/^(\d{1,2}):(\d{1,2})$/)
  if (clock) {
    const minutes = Number(clock[2])
    return minutes < 60 ? Number(clock[1]) + minutes / 60 : 0
  }
  const value = Number(text.replace(',', '.'))
  return Number.isFinite(value) && value > 0 ? value : 0
}

/** 13.4333 → "13 h 26 min". */
export function formatHours(hours: number): string {
  const totalMinutes = Math.round(Math.abs(hours) * 60)
  const h = Math.floor(totalMinutes / 60)
  const m = totalMinutes % 60
  if (h === 0) return `${m} min`
  return m === 0 ? `${h} h` : `${h} h ${m} min`
}

export type HoursComparison = {
  /** Horas de trabajo que equivale lo que hay que pagar. */
  neededHours: number
  /** Horas cargadas. */
  workedHours: number
  /** Positivo: faltan horas. Negativo: se superó. */
  missingHours: number
}

/**
 * Pasa lo que hay que pagar (pesos + dólares) a horas de trabajo y lo compara con las horas
 * cargadas. `hourlyUsd` son dólares por hora y `usdRate` los pesos por dólar.
 */
export function compareHoursToDebt(
  owedArs: number,
  owedUsd: number,
  hourlyUsd: number,
  usdRate: number,
  workedHours: number
): HoursComparison {
  const totalUsd = owedUsd + owedArs / usdRate
  const neededHours = hourlyUsd > 0 ? totalUsd / hourlyUsd : 0
  return { neededHours, workedHours, missingHours: neededHours - workedHours }
}
