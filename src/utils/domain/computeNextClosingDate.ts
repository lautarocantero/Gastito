import { addMonths, format, getDaysInMonth, isBefore, startOfDay } from 'date-fns'

export type ClosingDateOptions = {
  /** Una compra hecha el mismo día de cierre entra al resumen siguiente. */
  closingDayStartsNextCycle?: boolean
}

function closingInMonth(monthDate: Date, closingDay: number): Date {
  return new Date(
    monthDate.getFullYear(),
    monthDate.getMonth(),
    Math.min(closingDay, getDaysInMonth(monthDate))
  )
}

/**
 * Próximo cierre desde `referenceDate`. El día se ajusta al largo de cada mes (31 → 28/30),
 * incluido el mes siguiente. Por defecto el día de cierre todavía pertenece al resumen actual.
 */
export function computeNextClosingDate(
  closingDay: number,
  referenceDate: Date,
  options: ClosingDateOptions = {}
): string {
  const reference = startOfDay(referenceDate)
  const candidate = closingInMonth(reference, closingDay)
  const isPassed = options.closingDayStartsNextCycle
    ? !isBefore(reference, candidate)
    : isBefore(candidate, reference)
  const next = isPassed ? closingInMonth(addMonths(reference, 1), closingDay) : candidate
  return format(next, 'yyyy-MM-dd')
}
