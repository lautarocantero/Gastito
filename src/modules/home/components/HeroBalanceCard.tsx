import { useState } from 'react'
import { Box, Button, Typography } from '@mui/material'
import VisibilityIcon from '@mui/icons-material/Visibility'
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff'
import { organicColors, organicTypography } from '@/theme/tokens'
import { formatAccountAmount, formatCurrency } from '@/utils/formatting/formatCurrency'
import { describeUsdInTotal } from '@/utils/formatting/describeUsdInTotal'
import { AccountType } from '@/typings/domain/enums'
import { BalanceChart } from './BalanceChart'
import type { HeroBalanceCardProps } from '../typings/props'

const HIDDEN_STORAGE_KEY = 'home-balance-hidden'
const MASK = '$ ••••••'
const ACCOUNT_DOT: Record<AccountType, string> = {
  [AccountType.BANK]: '#f2a35f',
  [AccountType.CASH]: '#4fbf7e',
  [AccountType.CREDIT_CARD]: '#5fc2f2'
}

function readHidden(): boolean {
  try {
    return window.localStorage.getItem(HIDDEN_STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

export function HeroBalanceCard({
  totalAvailable,
  usdBalance,
  usdRate,
  accounts,
  balanceSeries,
  todayDay,
  daysInMonth,
  projectedEndBalance
}: HeroBalanceCardProps): React.JSX.Element {
  const [hidden, setHidden] = useState(readHidden)
  const money = (value: number): string => (hidden ? MASK : formatCurrency(value))
  const toggle = (): void =>
    setHidden((current) => {
      try {
        window.localStorage.setItem(HIDDEN_STORAGE_KEY, current ? '0' : '1')
      } catch {
        // preferencia de este dispositivo
      }
      return !current
    })

  const visibleAccounts = accounts.filter((account) => account.type !== AccountType.CREDIT_CARD)
  const startBalance = balanceSeries[0]?.balance ?? totalAvailable
  const deltaVsStart = totalAvailable - startBalance
  const usdNote = describeUsdInTotal(usdBalance, usdRate)

  return (
    <Box
      component="section"
      aria-label="Saldo disponible"
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: organicColors.brand.deep,
        color: '#ffffff'
      }}
    >
      <Box sx={{ px: { xs: 2.5, sm: 4 }, pt: { xs: 2.5, sm: 4 } }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5 }}>
          <Typography sx={{ fontSize: '1rem', fontWeight: 600 }}>Tenés disponible hoy</Typography>
          <Button
            onClick={toggle}
            startIcon={hidden ? <VisibilityOffIcon /> : <VisibilityIcon />}
            sx={{
              minHeight: 40,
              px: 1.5,
              fontSize: '0.8125rem',
              color: '#ffffff',
              border: '2px solid rgba(255,255,255,0.28)',
              '&:hover': { borderColor: '#ffffff', backgroundColor: 'rgba(255,255,255,0.06)' }
            }}
          >
            {hidden ? 'Mostrar' : 'Ocultar'}
          </Button>
        </Box>
        <Typography
          component="p"
          sx={{
            fontFamily: organicTypography.titleFontFamily,
            fontSize: { xs: '2.5rem', sm: '3.25rem', md: '4.25rem' },
            letterSpacing: '-0.035em',
            lineHeight: 1,
            mt: 0.75,
            overflowWrap: 'anywhere'
          }}
        >
          {money(totalAvailable)}
        </Typography>
        {usdNote && (
          <Typography sx={{ fontSize: '0.8125rem', color: '#d4e6da', mt: 0.75 }}>
            {hidden ? 'Incluye dólares (cotización dólar cripto)' : usdNote}
          </Typography>
        )}
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.25, mt: 1.5 }}>
          <Box
            component="span"
            sx={{
              px: 1.25,
              py: 0.5,
              fontSize: '0.875rem',
              fontWeight: 800,
              backgroundColor: deltaVsStart >= 0 ? organicColors.brand.bright : '#e2553a',
              color: '#ffffff'
            }}
          >
            {deltaVsStart >= 0 ? '+' : '−'} {money(Math.abs(deltaVsStart))}
          </Box>
          <Typography component="span" sx={{ fontSize: '0.875rem', color: '#d4e6da' }}>
            desde el 1 del mes · a fin de mes: <strong>{money(projectedEndBalance)}</strong>
          </Typography>
        </Box>
      </Box>

      <Box sx={{ px: { xs: 2.5, sm: 4 }, mt: 2.5 }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2.5, fontSize: '0.8125rem', color: '#d4e6da', mb: 1 }}>
          <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box component="span" sx={{ width: 18, height: 3, backgroundColor: organicColors.brand.line }} />
            Saldo real
          </Box>
          <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box
              component="span"
              sx={{ width: 18, borderTop: `3px dashed ${organicColors.brand.line}`, opacity: 0.75 }}
            />
            Proyección con tus pagos
          </Box>
        </Box>
        <BalanceChart
          series={balanceSeries}
          todayDay={todayDay}
          daysInMonth={daysInMonth}
          hidden={hidden}
        />
      </Box>

      {visibleAccounts.length > 0 && (
        <Box
          component="ul"
          sx={{
            listStyle: 'none',
            m: 0,
            p: 0,
            mt: 'auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            borderTop: '2px solid rgba(255,255,255,0.14)'
          }}
        >
          {visibleAccounts.map((account) => (
            <Box
              component="li"
              key={account.id}
              sx={{
                px: { xs: 2.5, sm: 4 },
                py: 1.75,
                borderRight: '1px solid rgba(255,255,255,0.14)',
                opacity: account.balance > 0 ? 1 : 0.55
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, fontSize: '0.8125rem', color: '#d4e6da' }}>
                <Box component="span" sx={{ width: 8, height: 8, flexShrink: 0, backgroundColor: ACCOUNT_DOT[account.type] }} />
                {account.name}
              </Box>
              <Typography sx={{ fontSize: '1.125rem', fontWeight: 800, color: '#ffffff' }}>
                {hidden ? MASK : formatAccountAmount(account.balance, account.currency)}
              </Typography>
            </Box>
          ))}
        </Box>
      )}
    </Box>
  )
}
