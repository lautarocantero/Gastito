import { useMemo } from 'react'
import { useAppSelector } from '@/store/hooks'
import { selectAllPayments } from '@/store/payments/paymentsSelectors'
import { selectAllWorkLogs } from '@/store/workLogs/workLogsSelectors'
import { useCryptoDollarRate } from '@/hooks/shared/useCryptoDollarRate'
import { AmountMode, PaymentKind } from '@/typings/domain/enums'
import type { Payment, WorkLog } from '@/typings/domain/types'

export type HourlyWork = {
  /** Trabajos que se cobran por hora. Vacío = no se muestra nada de horas. */
  jobs: Payment[]
  logs: WorkLog[]
  usdRate: number | null
  /** Dólares por hora del trabajo principal (el primero). */
  hourlyUsd: number
  /** Horas cargadas hasta `isoDate` (inclusive) y lo que valen en dólares. */
  workedUntil: (isoDate: string) => { hours: number; usd: number }
}

export function useHourlyWork(): HourlyWork {
  const payments = useAppSelector(selectAllPayments)
  const logs = useAppSelector(selectAllWorkLogs)
  const usdRate = useCryptoDollarRate()

  return useMemo(() => {
    const jobs = payments.filter(
      (payment) =>
        payment.kind === PaymentKind.DEPOSIT &&
        payment.amountMode === AmountMode.HOURLY &&
        (payment.hourlyRate ?? 0) > 0
    )
    const rateByJob = new Map(jobs.map((job) => [job.id, job.hourlyRate ?? 0]))
    const jobLogs = logs.filter((log) => rateByJob.has(log.paymentId))
    return {
      jobs,
      logs: jobLogs,
      usdRate,
      hourlyUsd: jobs[0]?.hourlyRate ?? 0,
      workedUntil: (isoDate: string) =>
        jobLogs
          .filter((log) => log.date <= isoDate)
          .reduce(
            (total, log) => ({
              hours: total.hours + log.hours,
              usd: total.usd + log.hours * (rateByJob.get(log.paymentId) ?? 0)
            }),
            { hours: 0, usd: 0 }
          )
    }
  }, [payments, logs, usdRate])
}
