import { Box, Typography } from '@mui/material'
import SouthWestIcon from '@mui/icons-material/SouthWest'
import NorthEastIcon from '@mui/icons-material/NorthEast'
import SwapHorizIcon from '@mui/icons-material/SwapHoriz'
import { MovementType } from '@/typings/domain/enums'
import { organicColors } from '@/theme/tokens'
import { formatCurrency } from '@/utils/formatting/formatCurrency'
import type { RecentMovementsListProps } from '../typings/props'

function resolveMovementLook(type: MovementType): {
  Icon: typeof SwapHorizIcon
  bg: string
  fg: string
  sign: string
} {
  if (type === MovementType.INCOME) {
    return { Icon: SouthWestIcon, bg: organicColors.brand.tint, fg: organicColors.brand.main, sign: '+ ' }
  }
  if (type === MovementType.EXPENSE) {
    return { Icon: NorthEastIcon, bg: organicColors.orange.tint, fg: organicColors.ink.main, sign: '− ' }
  }
  return { Icon: SwapHorizIcon, bg: organicColors.blue.tint, fg: organicColors.blue.dark, sign: '' }
}

export function RecentMovementsList({ movements }: RecentMovementsListProps): React.JSX.Element {
  if (movements.length === 0) {
    return (
      <Typography sx={{ px: { xs: 2, sm: 3 }, py: 3, color: organicColors.neutral.textSecondary }}>
        Todavía no anotaste ningún movimiento.
      </Typography>
    )
  }

  return (
    <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0 }}>
      {movements.map(({ movement, accountName }) => {
        const { Icon, bg, fg, sign } = resolveMovementLook(movement.type)
        return (
          <Box
            component="li"
            key={movement.id}
            sx={{
              display: 'grid',
              gridTemplateColumns: '44px minmax(0, 1fr) auto',
              alignItems: 'center',
              columnGap: 1.75,
              px: { xs: 2, sm: 3 },
              py: 1.75,
              borderBottom: `1px solid ${organicColors.neutral.border}`
            }}
          >
            <Box
              aria-hidden="true"
              sx={{
                width: 44,
                height: 44,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: bg,
                color: fg
              }}
            >
              <Icon sx={{ fontSize: 20 }} />
            </Box>
            <Box minWidth={0} sx={{ overflowWrap: 'anywhere' }}>
              <Typography sx={{ fontSize: '1rem', fontWeight: 600 }}>{movement.note ?? accountName}</Typography>
              <Typography sx={{ fontSize: '0.8125rem', color: organicColors.neutral.textSecondary }}>
                {accountName} · {movement.date}
              </Typography>
            </Box>
            <Typography sx={{ fontSize: '1.0625rem', fontWeight: 800, whiteSpace: 'nowrap', color: fg }}>
              {sign}
              {formatCurrency(Math.abs(movement.amount))}
            </Typography>
          </Box>
        )
      })}
    </Box>
  )
}
