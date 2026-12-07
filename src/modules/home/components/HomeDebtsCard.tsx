import { useState } from 'react'
import { Box, IconButton, Typography } from '@mui/material'
import VisibilityIcon from '@mui/icons-material/Visibility'
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff'
import { ROUTES } from '@/router/routes'
import { organicColors } from '@/theme/tokens'
import { formatCurrency } from '@/utils/formatting/formatCurrency'
import { HomeSection } from './HomeSection'
import type { HomeDebtsCardProps } from '../typings/props'

const HIDDEN_STORAGE_KEY = 'home-debts-hidden'

function readHidden(): boolean {
  try {
    return window.localStorage.getItem(HIDDEN_STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

function writeHidden(hidden: boolean): void {
  try {
    window.localStorage.setItem(HIDDEN_STORAGE_KEY, hidden ? '1' : '0')
  } catch {
    // per-viewer convenience only
  }
}

export function HomeDebtsCard({ debts, totalDebt }: HomeDebtsCardProps): React.JSX.Element | null {
  const [hidden, setHidden] = useState(readHidden)

  if (debts.length === 0) return null

  const toggle = (): void => {
    setHidden((current) => {
      writeHidden(!current)
      return !current
    })
  }
  const largest = Math.max(...debts.map((debt) => debt.amount), 1)

  return (
    <HomeSection
      id="home-debts-title"
      title="Deudas"
      linkTo={ROUTES.DEBTS}
      linkLabel="Ver deudas"
      aside={
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, ml: 'auto' }}>
          <Typography sx={{ fontSize: '1.25rem', fontWeight: 800, color: organicColors.overdue.main, whiteSpace: 'nowrap' }}>
            {hidden ? '$ ••••••' : formatCurrency(totalDebt)}
          </Typography>
          <IconButton size="small" onClick={toggle} aria-label={hidden ? 'Mostrar deudas' : 'Ocultar deudas'}>
            {hidden ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
          </IconButton>
        </Box>
      }
    >
      {!hidden && (
        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {debts.map((debt) => (
            <Box
              component="li"
              key={debt.id}
              sx={{
                display: 'flex',
                flexDirection: 'column',
                gap: 1.25,
                px: { xs: 2, sm: 3 },
                py: 2,
                borderBottom: `1px solid ${organicColors.neutral.border}`
              }}
            >
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 1.5 }}>
                <Box minWidth={0}>
                  <Typography sx={{ fontSize: '1rem', fontWeight: 600 }}>{debt.name}</Typography>
                  <Typography sx={{ fontSize: '0.8125rem', color: organicColors.neutral.textSecondary }}>
                    {debt.counterparty}
                  </Typography>
                </Box>
                <Typography sx={{ fontSize: '1.0625rem', fontWeight: 800, whiteSpace: 'nowrap' }}>
                  {formatCurrency(debt.amount)}
                </Typography>
              </Box>
              {/* Peso relativo de cada deuda sobre la más grande */}
              <Box sx={{ height: 8, backgroundColor: '#e9ece9' }}>
                <Box
                  sx={{
                    height: '100%',
                    width: `${Math.max(4, (debt.amount / largest) * 100)}%`,
                    backgroundColor: organicColors.overdue.main
                  }}
                />
              </Box>
            </Box>
          ))}
        </Box>
      )}
    </HomeSection>
  )
}
