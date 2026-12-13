import { Box, Stack, Typography } from '@mui/material'
import { organicColors } from '@/theme/tokens'
import { formatCurrency } from '@/utils/formatting/formatCurrency'
import { useCryptoDollarRate } from '@/hooks/shared/useCryptoDollarRate'

type Money = { ars: number; usd: number }

type Props = {
  /** Etiqueta del día elegido, ej. "11 de diciembre". */
  dayLabel: string
  mode: 'past' | 'today' | 'future'
  /** Plata según los registros: la de ese día si ya pasó, o la de hoy si es hoy/futuro. */
  cash: Money
  /** Lo que hay que pagar desde hoy hasta ese día (solo en días futuros). */
  owed: Money
}

function Row({
  label,
  value,
  strong = false,
  color
}: {
  label: string
  value: Money
  strong?: boolean
  color?: string
}): React.JSX.Element {
  const weight = strong ? 800 : 400
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1.2fr 1fr 1fr', sm: '1.6fr 1fr 1fr' },
        gap: 1
      }}
    >
      <Typography sx={{ fontWeight: weight }}>{label}</Typography>
      <Typography sx={{ fontWeight: weight, textAlign: 'right', color }}>
        {formatCurrency(value.ars)}
      </Typography>
      <Typography sx={{ fontWeight: weight, textAlign: 'right', color }}>
        {formatCurrency(value.usd, 'USD')}
      </Typography>
    </Box>
  )
}

/** Cuánta plata hay (o había) ese día y, hacia adelante, cuánto queda después de pagar todo. */
export function DayCashCard({ dayLabel, mode, cash, owed }: Props): React.JSX.Element {
  const usdRate = useCryptoDollarRate()
  const left: Money = { ars: cash.ars - owed.ars, usd: cash.usd - owed.usd }
  const color = (value: number): string =>
    value >= 0 ? organicColors.income.main : organicColors.overdue.main
  const leftTotal = usdRate ? left.ars + left.usd * usdRate : null
  const cashTitle =
    mode === 'past' ? `Tenías el ${dayLabel} (según tus registros)` : 'Tenés hoy en tus cuentas'

  return (
    <Box
      sx={{
        border: `1px solid ${organicColors.neutral.border}`,
        backgroundColor: organicColors.surface,
        p: { xs: 1.5, sm: 2.5 }
      }}
    >
      <Stack spacing={1}>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1.2fr 1fr 1fr', sm: '1.6fr 1fr 1fr' },
            gap: 1
          }}
        >
          <span />
          <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'right' }}>
            Pesos
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'right' }}>
            Dólares
          </Typography>
        </Box>
        <Row label={cashTitle} value={cash} strong={mode !== 'future'} />
        {mode !== 'past' && (
          <>
            <Row label={`Debés hasta el ${dayLabel}`} value={owed} />
            <Row
              label={left.ars >= 0 && left.usd >= 0 ? 'Te sobra' : 'Te queda / te falta'}
              value={left}
              strong
              color={color(Math.min(left.ars, left.usd))}
            />
          </>
        )}
      </Stack>
      {mode !== 'past' && leftTotal != null && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
          En total (dólar cripto a {formatCurrency(usdRate ?? 0)}):{' '}
          <strong style={{ color: color(leftTotal) }}>
            {leftTotal >= 0 ? 'te sobran ' : 'te faltan '}
            {formatCurrency(Math.abs(leftTotal))}
          </strong>
        </Typography>
      )}
      {mode !== 'past' && (
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
          Sin contar ingresos que todavía no cargaste.
        </Typography>
      )}
    </Box>
  )
}
