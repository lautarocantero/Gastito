import { Box, ButtonBase, Stack, Typography } from '@mui/material'
import PaymentsIcon from '@mui/icons-material/Payments'
import SavingsIcon from '@mui/icons-material/Savings'
import SwapHorizIcon from '@mui/icons-material/SwapHoriz'
import CalculateIcon from '@mui/icons-material/Calculate'
import CreditCardIcon from '@mui/icons-material/CreditCard'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import { MovementType } from '@/typings/domain/enums'
import { organicColors, organicTypography } from '@/theme/tokens'
import type { StepChooseTypeProps } from '../typings/props'

const OPTIONS: ReadonlyArray<{
  type: MovementType | 'CALCULATE'
  icon: typeof PaymentsIcon
  title: string
  subtitle: string
  accent: { main: string; dark: string; tint: string }
}> = [
  {
    type: MovementType.EXPENSE,
    icon: PaymentsIcon,
    title: 'Pagué algo',
    subtitle: 'Un gasto, factura o compra',
    accent: organicColors.orange
  },
  {
    type: MovementType.INCOME,
    icon: SavingsIcon,
    title: 'Recibí dinero',
    subtitle: 'Un ingreso, sueldo o cobro',
    accent: organicColors.sage
  },
  {
    type: MovementType.TRANSFER,
    icon: SwapHorizIcon,
    title: 'Pasé plata de una cuenta a otra',
    subtitle: 'Una transferencia entre tus cuentas',
    accent: organicColors.brown
  },
  {
    type: MovementType.CARD_PAYMENT,
    icon: CreditCardIcon,
    title: 'Pagué la tarjeta',
    subtitle: 'Pago total o parcial de un resumen',
    accent: organicColors.blue
  },
  {
    type: 'CALCULATE',
    icon: CalculateIcon,
    title: 'Calcular',
    subtitle: 'Armá una cuenta rápida con los pagos de un mes (no se guarda)',
    accent: organicColors.violet
  }
]

export function StepChooseType({
  onChoose,
  onChooseCalculate
}: StepChooseTypeProps): React.JSX.Element {
  return (
    <Stack spacing={0}>
      <Typography
        component="h2"
        sx={{
          fontFamily: organicTypography.titleFontFamily,
          fontSize: '1.25rem',
          color: organicColors.ink.main
        }}
      >
        Paso 1 — ¿Qué querés anotar?
      </Typography>
      <Box sx={{ height: 16 }} />
      {OPTIONS.map(({ type, icon: Icon, title, subtitle, accent }) => (
        <ButtonBase
          key={type}
          onClick={() => (type === 'CALCULATE' ? onChooseCalculate() : onChoose(type))}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 2,
            p: 2.5,
            mt: '-2px',
            border: `2px solid ${organicColors.neutral.border}`,
            textAlign: 'left',
            '&:hover': {
              backgroundColor: '#f7f9f7',
              borderColor: organicColors.ink.main,
              zIndex: 1
            }
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 44,
              height: 44,
              flexShrink: 0,
              backgroundColor: accent.tint,
              color: accent.dark
            }}
          >
            <Icon />
          </Box>
          <Box flexGrow={1} minWidth={0}>
            <Typography sx={{ fontWeight: 800 }}>{title}</Typography>
            <Typography variant="body2" color="text.secondary">
              {subtitle}
            </Typography>
          </Box>
          <ChevronRightIcon sx={{ color: organicColors.neutral.textSecondary }} />
        </ButtonBase>
      ))}
    </Stack>
  )
}
