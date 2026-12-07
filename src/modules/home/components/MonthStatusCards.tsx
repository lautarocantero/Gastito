import { Box, Stack, Typography } from '@mui/material'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import { Link as RouterLink } from 'react-router-dom'
import { ROUTES } from '@/router/routes'
import { organicColors, organicTypography } from '@/theme/tokens'
import { formatCurrency } from '@/utils/formatting/formatCurrency'
import type { MonthStatusCardsProps } from '../typings/props'

type StatusCardProps = {
  to: string
  label: string
  value: string
  caption: string
  positive?: boolean
}

function StatusCard({ to, label, value, caption, positive = false }: StatusCardProps): React.JSX.Element {
  const ink = positive ? organicColors.brand.dark : organicColors.ink.soft
  return (
    <Box
      component={RouterLink}
      to={to}
      sx={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        gap: 0.75,
        p: { xs: 2.5, sm: 3 },
        textDecoration: 'none',
        color: organicColors.ink.main,
        backgroundColor: positive ? organicColors.brand.tint : organicColors.surface,
        border: `2px solid ${positive ? organicColors.brand.light : organicColors.neutral.border}`,
        '&:hover': { borderColor: positive ? organicColors.brand.main : organicColors.ink.main }
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography sx={{ fontSize: '0.9375rem', fontWeight: 600, color: ink }}>{label}</Typography>
        <ChevronRightIcon sx={{ color: ink }} aria-hidden="true" />
      </Box>
      <Typography
        component="p"
        sx={{
          fontFamily: organicTypography.titleFontFamily,
          fontSize: { xs: '1.75rem', sm: '2.25rem' },
          letterSpacing: '-0.025em',
          lineHeight: 1.1,
          overflowWrap: 'anywhere',
          color: positive ? organicColors.brand.main : organicColors.ink.main
        }}
      >
        {value}
      </Typography>
      <Typography sx={{ fontSize: '0.875rem', color: positive ? organicColors.brand.dark : organicColors.neutral.textSecondary }}>
        {caption}
      </Typography>
    </Box>
  )
}

export function MonthStatusCards({
  pendingTotal,
  pendingCount,
  remainingAfterPayments
}: MonthStatusCardsProps): React.JSX.Element {
  const isPositive = remainingAfterPayments >= 0
  return (
    <Stack spacing={{ xs: 2, md: 3 }} sx={{ height: '100%' }}>
      <StatusCard
        to={ROUTES.PAYMENTS}
        label="Te falta pagar este mes"
        value={formatCurrency(pendingTotal)}
        caption={`${pendingCount} ${pendingCount === 1 ? 'pago pendiente' : 'pagos pendientes'}`}
      />
      <StatusCard
        to={ROUTES.PROJECTION}
        label="Si pagás todo, te queda"
        value={formatCurrency(remainingAfterPayments)}
        caption={isPositive ? 'A favor hasta fin de mes' : 'Vas a necesitar más plata'}
        positive={isPositive}
      />
    </Stack>
  )
}
