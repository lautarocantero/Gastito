import { Typography } from '@mui/material'
import { organicColors } from '@/theme/tokens'
import { formatHours } from '@/utils/domain/computeWorkHours'
import { formatCurrency } from '@/utils/formatting/formatCurrency'
import { useHourlyWork } from '../useHourlyWork'

type Props = {
  /** Lo que hay que pagar. */
  owedArs: number
  owedUsd: number
  /** Cuenta las horas cargadas hasta esta fecha (inclusive). */
  untilIso: string
}

/** "Esto equivale a X h de trabajo: te faltan Y h / lo superaste por Z h." */
export function HoursGapLine({ owedArs, owedUsd, untilIso }: Props): React.JSX.Element | null {
  const { jobs, hourlyUsd, usdRate, workedUntil } = useHourlyWork()
  if (jobs.length === 0 || !usdRate || hourlyUsd <= 0 || owedArs + owedUsd <= 0) return null

  const neededUsd = owedUsd + owedArs / usdRate
  const worked = workedUntil(untilIso)
  const missingUsd = neededUsd - worked.usd
  const missingHours = missingUsd / hourlyUsd
  const isMissing = missingHours > 0.0001

  return (
    <Typography variant="body2" sx={{ mt: 1.5 }}>
      Equivale a <strong>{formatHours(neededUsd / hourlyUsd)}</strong> de trabajo (
      {formatCurrency(hourlyUsd, 'USD')}/h a ${Math.round(usdRate).toLocaleString('es-AR')}).
      Cargaste <strong>{formatHours(worked.hours)}</strong>:{' '}
      <strong style={{ color: isMissing ? organicColors.overdue.main : organicColors.income.main }}>
        {isMissing
          ? `te faltan ${formatHours(missingHours)}`
          : `lo superaste por ${formatHours(-missingHours)}`}
      </strong>
      .
    </Typography>
  )
}
