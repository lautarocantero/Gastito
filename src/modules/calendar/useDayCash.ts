import { useMemo } from 'react'
import { format, startOfDay } from 'date-fns'
import { computeBalancesAt } from '@/utils/domain/computeBalancesAt'
import { Currency } from '@/typings/domain/enums'
import { CalendarEventKind } from './typings/enums'
import { computeCalendarData, useCalendarSourceData } from './useCalendarData'

export type DayCash = {
  mode: 'past' | 'today' | 'future'
  cash: { ars: number; usd: number }
  /** Pendiente de pago desde hoy hasta el día elegido (inclusive). */
  owed: { ars: number; usd: number }
}

/** Plata que había el día elegido (si ya pasó) o que va a quedar después de pagar todo hasta él. */
export function useDayCash(selectedDate: string | null, monthOffset: number): DayCash | null {
  const source = useCalendarSourceData()
  return useMemo(() => {
    if (!selectedDate) return null
    const today = startOfDay(new Date())
    const todayIso = format(today, 'yyyy-MM-dd')
    if (selectedDate < todayIso) {
      return {
        mode: 'past',
        cash: computeBalancesAt(source.accounts, source.movements, selectedDate, todayIso),
        owed: { ars: 0, usd: 0 }
      }
    }
    const cash = computeBalancesAt(source.accounts, source.movements, todayIso, todayIso)
    const owed = { ars: 0, usd: 0 }
    const lastOffset = Math.max(monthOffset, 0)
    for (let offset = 0; offset <= lastOffset; offset += 1) {
      computeCalendarData(source, offset).monthItems.forEach((item) => {
        if (item.kind !== CalendarEventKind.PENDING || item.isoDate > selectedDate) return
        if (item.currency === Currency.USD) owed.usd += item.amount
        else owed.ars += item.amount
      })
    }
    return { mode: selectedDate === todayIso ? 'today' : 'future', cash, owed }
  }, [selectedDate, monthOffset, source])
}
