import { Box, Typography } from '@mui/material'
import SouthWestIcon from '@mui/icons-material/SouthWest'
import NorthEastIcon from '@mui/icons-material/NorthEast'
import SavingsIcon from '@mui/icons-material/Savings'
import RequestQuoteIcon from '@mui/icons-material/RequestQuote'
import { Link as RouterLink } from 'react-router-dom'
import { ROUTES } from '@/router/routes'
import { organicColors } from '@/theme/tokens'
import { formatCurrency } from '@/utils/formatting/formatCurrency'
import type { HomeStatsRowProps } from '../typings/props'

type Stat = {
  label: string
  value: number
  caption: string
  to: string
  Icon: typeof SavingsIcon
  tone: 'brand' | 'ink' | 'danger'
}

const TONES = {
  brand: { bg: organicColors.brand.tint, fg: organicColors.brand.dark },
  ink: { bg: organicColors.orange.tint, fg: organicColors.ink.main },
  danger: { bg: organicColors.overdue.tint, fg: organicColors.overdue.main }
} as const

export function HomeStatsRow({
  monthIncome,
  monthExpense,
  totalSaved,
  totalDebt
}: HomeStatsRowProps): React.JSX.Element {
  const spentShare = monthIncome > 0 ? Math.round((monthExpense / monthIncome) * 100) : null
  const stats: Stat[] = [
    { label: 'Ingresos del mes', value: monthIncome, caption: 'Lo que entró este mes', to: ROUTES.REPORTS, Icon: SouthWestIcon, tone: 'brand' },
    {
      label: 'Egresos del mes',
      value: monthExpense,
      caption: spentShare != null ? `${spentShare}% de lo que entró` : 'Lo que salió este mes',
      to: ROUTES.REPORTS,
      Icon: NorthEastIcon,
      tone: 'ink'
    },
    { label: 'Ahorros', value: totalSaved, caption: 'Total ahorrado', to: ROUTES.SAVINGS, Icon: SavingsIcon, tone: 'brand' },
    { label: 'Deudas', value: totalDebt, caption: 'Lo que debés hoy', to: ROUTES.DEBTS, Icon: RequestQuoteIcon, tone: 'danger' }
  ]

  return (
    <Box
      component="section"
      aria-label="Indicadores del mes"
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' },
        backgroundColor: organicColors.surface,
        border: `2px solid ${organicColors.neutral.border}`,
        overflow: 'hidden'
      }}
    >
      {stats.map(({ label, value, caption, to, Icon, tone }) => (
        <Box
          key={label}
          component={RouterLink}
          to={to}
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: 1,
            p: { xs: 2, sm: 3 },
            mr: '-2px',
            mb: '-2px',
            borderRight: `2px solid ${organicColors.neutral.border}`,
            borderBottom: `2px solid ${organicColors.neutral.border}`,
            textDecoration: 'none',
            color: organicColors.ink.main,
            minWidth: 0,
            '&:hover': { backgroundColor: '#f7f9f7' }
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
            <Box
              aria-hidden="true"
              sx={{
                width: 32,
                height: 32,
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: TONES[tone].bg,
                color: TONES[tone].fg
              }}
            >
              <Icon sx={{ fontSize: 18 }} />
            </Box>
            <Typography sx={{ fontSize: '0.9375rem', fontWeight: 600, color: organicColors.ink.soft }}>
              {label}
            </Typography>
          </Box>
          <Typography
            sx={{
              fontSize: { xs: '1.25rem', sm: '1.625rem' },
              fontWeight: 800,
              letterSpacing: '-0.02em',
              overflowWrap: 'anywhere',
              color: tone === 'danger' && value > 0 ? organicColors.overdue.main : organicColors.ink.main
            }}
          >
            {formatCurrency(value)}
          </Typography>
          <Typography sx={{ fontSize: '0.8125rem', fontWeight: 600, color: TONES[tone].fg }}>
            {caption}
          </Typography>
        </Box>
      ))}
    </Box>
  )
}
