import { useState } from 'react'
import { Box, Button, IconButton, MenuItem, Stack, TextField, Typography } from '@mui/material'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline'
import { addMonths, endOfMonth, format, getDaysInMonth, parseISO, startOfDay } from 'date-fns'
import { v4 as uuidv4 } from 'uuid'
import { useAppDispatch } from '@/store/hooks'
import { addWorkLog, removeWorkLog } from '@/store/workLogs/workLogsSlice'
import { organicColors, organicTypography } from '@/theme/tokens'
import { compareHoursToDebt, formatHours, parseHoursInput } from '@/utils/domain/computeWorkHours'
import { formatCurrency } from '@/utils/formatting/formatCurrency'
import { useHourlyWork } from '../useHourlyWork'

type Props = {
  monthOffset: number
  selectedDate: string | null
  /** Lo que falta pagar en el mes mostrado. */
  owedArs: number
  owedUsd: number
}

/** Horas trabajadas: se carga cada día y se compara con lo que hay que pagar en el mes. */
export function WorkHoursCard({
  monthOffset,
  selectedDate,
  owedArs,
  owedUsd
}: Props): React.JSX.Element | null {
  const dispatch = useAppDispatch()
  const { jobs, logs, usdRate, hourlyUsd, workedUntil } = useHourlyWork()
  const [jobId, setJobId] = useState('')
  const [hoursText, setHoursText] = useState('')
  const [dateOverride, setDateOverride] = useState('')

  if (jobs.length === 0) return null

  const today = startOfDay(new Date())
  const todayIso = format(today, 'yyyy-MM-dd')
  const monthDate = addMonths(today, monthOffset)
  const monthEndIso = format(endOfMonth(monthDate), 'yyyy-MM-dd')
  const logDate = dateOverride || selectedDate || todayIso
  const activeJob = jobs.find((job) => job.id === jobId) ?? jobs[0]
  const hours = parseHoursInput(hoursText)
  const worked = workedUntil(monthEndIso)

  const monthKey = format(monthDate, 'yyyy-MM')
  const monthWorked = logs
    .filter((log) => log.date.startsWith(monthKey))
    .reduce((sum, log) => sum + log.hours, 0)

  const daysLeft =
    monthOffset < 0
      ? 0
      : monthOffset === 0
        ? getDaysInMonth(today) - today.getDate() + 1
        : getDaysInMonth(monthDate)
  const comparison = usdRate
    ? compareHoursToDebt(owedArs, owedUsd, hourlyUsd, usdRate, worked.usd / hourlyUsd)
    : null
  const missing = comparison?.missingHours ?? 0
  const recentLogs = [...logs].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8)

  const save = (): void => {
    if (hours <= 0 || hours > 24) return
    dispatch(addWorkLog({ id: uuidv4(), paymentId: activeJob.id, date: logDate, hours }))
    setHoursText('')
  }

  return (
    <Box
      component="section"
      aria-label="Horas trabajadas"
      sx={{
        border: `1px solid ${organicColors.neutral.border}`,
        backgroundColor: organicColors.surface,
        p: { xs: 1.5, sm: 2.5 }
      }}
    >
      <Typography
        component="h2"
        sx={{
          fontFamily: organicTypography.titleFontFamily,
          fontSize: '1.375rem',
          color: organicColors.orange.dark,
          mb: 1.5
        }}
      >
        Horas trabajadas
      </Typography>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems="stretch">
        {jobs.length > 1 && (
          <TextField
            select
            label="Trabajo"
            size="small"
            value={activeJob.id}
            onChange={(event) => setJobId(event.target.value)}
            sx={{ minWidth: 160 }}
          >
            {jobs.map((job) => (
              <MenuItem key={job.id} value={job.id}>
                {job.concept}
              </MenuItem>
            ))}
          </TextField>
        )}
        <TextField
          label="Día"
          type="date"
          size="small"
          value={logDate}
          onChange={(event) => setDateOverride(event.target.value)}
          slotProps={{ inputLabel: { shrink: true } }}
        />
        <TextField
          label="Horas (ej. 7,5 o 7:30)"
          size="small"
          value={hoursText}
          onChange={(event) => setHoursText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') save()
          }}
          error={hoursText !== '' && (hours <= 0 || hours > 24)}
        />
        <Button variant="contained" onClick={save} disabled={hours <= 0 || hours > 24}>
          Agregar
        </Button>
      </Stack>

      <Stack spacing={0.5} sx={{ mt: 2 }}>
        <Typography variant="body2">
          Este mes: <strong>{formatHours(monthWorked)}</strong>. Acumulado cargado:{' '}
          <strong>{formatHours(worked.hours)}</strong>
          {usdRate
            ? ` = ${formatCurrency(worked.usd, 'USD')} ≈ ${formatCurrency(worked.usd * usdRate)}`
            : ` = ${formatCurrency(worked.usd, 'USD')}`}
          .
        </Typography>
        {comparison && owedArs + owedUsd > 0 && (
          <>
            <Typography variant="body2">
              Lo que falta pagar este mes equivale a{' '}
              <strong>{formatHours(comparison.neededHours)}</strong> de trabajo (
              {formatCurrency(hourlyUsd, 'USD')} por hora, dólar cripto a{' '}
              {formatCurrency(usdRate ?? 0)}).
            </Typography>
            <Typography
              variant="body2"
              sx={{
                fontWeight: 800,
                color: missing > 0.0001 ? organicColors.overdue.main : organicColors.income.main
              }}
            >
              {missing > 0.0001
                ? `Te faltan ${formatHours(missing)}.`
                : `Lo superaste por ${formatHours(-missing)}.`}
            </Typography>
            {missing > 0.0001 && daysLeft > 0 && (
              <Typography variant="body2" color="text.secondary">
                Quedan {daysLeft} {daysLeft === 1 ? 'día' : 'días'} del mes: ≈{' '}
                {formatHours(missing / daysLeft)} por día.
              </Typography>
            )}
          </>
        )}
      </Stack>

      {recentLogs.length > 0 && (
        <Stack sx={{ mt: 1.5 }}>
          {recentLogs.map((log) => (
            <Stack key={log.id} direction="row" alignItems="center" justifyContent="space-between">
              <Typography variant="body2" color="text.secondary">
                {format(parseISO(log.date), 'dd/MM/yyyy')} · {formatHours(log.hours)}
              </Typography>
              <IconButton
                size="small"
                aria-label={`Quitar horas del ${log.date}`}
                onClick={() => dispatch(removeWorkLog(log.id))}
              >
                <DeleteOutlineIcon fontSize="small" />
              </IconButton>
            </Stack>
          ))}
        </Stack>
      )}
    </Box>
  )
}
