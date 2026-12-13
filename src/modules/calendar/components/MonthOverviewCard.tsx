import { Box, Stack, Typography } from '@mui/material'
import { useAppSelector } from '@/store/hooks'
import { selectAllAccounts } from '@/store/accounts/accountsSelectors'
import { useCryptoDollarRate } from '@/hooks/shared/useCryptoDollarRate'
import { computeAvailableBalance, computeUsdBalance } from '@/utils/domain/computeAvailableBalance'
import { formatCurrency } from '@/utils/formatting/formatCurrency'
import { organicColors, organicTypography } from '@/theme/tokens'
import { Currency } from '@/typings/domain/enums'
import { CalendarEventKind } from '../typings/enums'
import type { MonthItem, MonthlyProgress } from '../typings/types'
import { HoursGapLine } from './HoursGapLine'

type Props = {
  monthLabel: string
  progress: MonthlyProgress
  monthItems: MonthItem[]
  /** Último día del mes mostrado (ISO): las horas cargadas se cuentan hasta ahí. */
  monthEndIso: string
}

type RowProps = { label: string; ars: number; usd: number; strong?: boolean; color?: string }

function Row({ label, ars, usd, strong = false, color }: RowProps): React.JSX.Element {
  const weight = strong ? 800 : 400
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1.2fr 1fr 1fr', sm: '1.6fr 1fr 1fr' },
        gap: 1,
        alignItems: 'baseline'
      }}
    >
      <Typography sx={{ fontWeight: weight }}>{label}</Typography>
      <Typography sx={{ fontWeight: weight, textAlign: 'right', color }}>
        {formatCurrency(ars)}
      </Typography>
      <Typography sx={{ fontWeight: weight, textAlign: 'right', color }}>
        {formatCurrency(usd, 'USD')}
      </Typography>
    </Box>
  )
}

/** Cuánto hay en las cuentas, cuánto falta pagar en el mes y cuánto sobra o falta, por moneda. */
export function MonthOverviewCard({
  monthLabel,
  progress,
  monthItems,
  monthEndIso
}: Props): React.JSX.Element {
  const accounts = useAppSelector(selectAllAccounts)
  const usdRate = useCryptoDollarRate()
  const haveArs = computeAvailableBalance(accounts)
  const haveUsd = computeUsdBalance(accounts)
  const owedArs = Math.max(0, progress.totalDue - progress.paidSoFar)
  const owedUsd = Math.max(0, progress.totalDueUsd - progress.paidSoFarUsd)
  const leftArs = haveArs - owedArs
  const leftUsd = haveUsd - owedUsd
  const leftTotal = usdRate ? leftArs + leftUsd * usdRate : null
  // Lo que falta pagar, separado en tarjeta, deudas/préstamos y el resto.
  const pendingItems = monthItems.filter((item) => item.kind === CalendarEventKind.PENDING)
  const sumPending = (predicate: (item: MonthItem) => boolean, currency: Currency): number =>
    pendingItems
      .filter((item) => item.currency === currency && predicate(item))
      .reduce((total, item) => total + item.amount, 0)
  const groups = [
    { label: 'De tarjeta', test: (item: MonthItem): boolean => item.isCard },
    { label: 'Deudas y préstamos', test: (item: MonthItem): boolean => item.source === 'debt' },
    {
      label: 'Otros pagos',
      test: (item: MonthItem): boolean => !item.isCard && item.source !== 'debt'
    }
  ]
  const colorOf = (value: number): string =>
    value >= 0 ? organicColors.income.main : organicColors.overdue.main

  return (
    <Box
      component="section"
      aria-label={`Panorama de ${monthLabel}`}
      sx={{
        border: `1px solid ${organicColors.neutral.border}`,
        backgroundColor: organicColors.surface,
        p: { xs: 1.5, sm: 2.5 }
      }}
    >
      <Typography
        component="h2"
        sx={{
          textTransform: 'capitalize',
          fontFamily: organicTypography.titleFontFamily,
          fontSize: '1.375rem',
          color: organicColors.orange.dark,
          mb: 1.5
        }}
      >
        Panorama de {monthLabel}
      </Typography>
      <Stack spacing={1}>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1.2fr 1fr 1fr', sm: '1.6fr 1fr 1fr' },
            gap: 1
          }}
        >
          <span />
          <Typography variant="caption" sx={{ textAlign: 'right' }} color="text.secondary">
            Pesos
          </Typography>
          <Typography variant="caption" sx={{ textAlign: 'right' }} color="text.secondary">
            Dólares
          </Typography>
        </Box>
        <Row label="Tenés en tus cuentas" ars={haveArs} usd={haveUsd} />
        <Row label="Te falta pagar" ars={owedArs} usd={owedUsd} />
        {groups.map((group) => {
          const ars = sumPending(group.test, Currency.ARS)
          const usd = sumPending(group.test, Currency.USD)
          return ars + usd > 0 ? (
            <Box key={group.label} sx={{ pl: 2 }}>
              <Row label={group.label} ars={ars} usd={usd} />
            </Box>
          ) : null
        })}
        <Row
          label={leftArs >= 0 && leftUsd >= 0 ? 'Te sobra' : 'Te queda / te falta'}
          ars={leftArs}
          usd={leftUsd}
          strong
          color={colorOf(Math.min(leftArs, leftUsd))}
        />
      </Stack>
      <HoursGapLine owedArs={owedArs} owedUsd={owedUsd} untilIso={monthEndIso} />
      {leftTotal != null && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
          En total (dólar cripto a {formatCurrency(usdRate ?? 0)}):{' '}
          <strong style={{ color: colorOf(leftTotal) }}>
            {leftTotal >= 0 ? 'te sobran ' : 'te faltan '}
            {formatCurrency(Math.abs(leftTotal))}
          </strong>
        </Typography>
      )}
    </Box>
  )
}
