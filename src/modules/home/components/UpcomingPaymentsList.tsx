import { Box, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'
import { organicColors } from '@/theme/tokens'
import { formatCurrency } from '@/utils/formatting/formatCurrency'
import { formatDayMonth, formatDaysRemainingLabel } from '@/utils/formatting/formatDate'
import { buildPaymentDetailPath, ROUTES } from '@/router/routes'
import type { UpcomingPaymentsListProps } from '../typings/props'

export function UpcomingPaymentsList({
  payments,
  extraCount,
  extraTotal
}: UpcomingPaymentsListProps): React.JSX.Element {
  if (payments.length === 0) {
    return (
      <Typography sx={{ px: { xs: 2, sm: 3 }, py: 3, color: organicColors.neutral.textSecondary }}>
        No tenés pagos pendientes por ahora.
      </Typography>
    )
  }

  return (
    <>
      <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0 }}>
        {payments.map((entry, index) => {
          const { day, month } = formatDayMonth(entry.displayDate)
          const isMostUrgent = index === 0
          const key = entry.kind === 'payment' ? entry.payment.id : `card-${entry.accountId}`
          const title =
            entry.kind === 'payment' ? entry.payment.concept : `Cierre tarjeta ${entry.accountName}`
          const subtitle =
            entry.kind === 'payment'
              ? `${formatDaysRemainingLabel(entry.displayDate)} · ${entry.accountName}`
              : `${formatDaysRemainingLabel(entry.displayDate)} · ${entry.paymentCount} ${entry.paymentCount === 1 ? 'movimiento' : 'movimientos'}`
          const amount = entry.kind === 'payment' ? entry.payment.amount : entry.amount
          const detailPath =
            entry.kind === 'payment' ? buildPaymentDetailPath(entry.payment.id) : ROUTES.ACCOUNTS

          return (
            <Box component="li" key={key} sx={{ borderBottom: `1px solid ${organicColors.neutral.border}` }}>
              <Box
                component={RouterLink}
                to={detailPath}
                sx={{
                  display: 'grid',
                  gridTemplateColumns: '56px minmax(0, 1fr) auto',
                  alignItems: 'center',
                  columnGap: 1.75,
                  px: { xs: 2, sm: 3 },
                  py: 2,
                  textDecoration: 'none',
                  color: organicColors.ink.main,
                  '&:hover': { backgroundColor: '#f7f9f7' }
                }}
              >
                <Box
                  sx={{
                    width: 56,
                    height: 56,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: isMostUrgent ? organicColors.ink.main : organicColors.orange.tint,
                    color: isMostUrgent ? '#ffffff' : organicColors.ink.main
                  }}
                >
                  <Typography sx={{ fontSize: '1.25rem', fontWeight: 800, lineHeight: 1 }}>{day}</Typography>
                  <Typography sx={{ fontSize: '0.6875rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    {month}
                  </Typography>
                </Box>
                <Box minWidth={0}>
                  <Typography sx={{ fontSize: '1rem', fontWeight: 600, overflowWrap: 'anywhere' }}>{title}</Typography>
                  <Typography
                    sx={{
                      fontSize: '0.8125rem',
                      fontWeight: isMostUrgent ? 700 : 400,
                      color: isMostUrgent ? organicColors.overdue.main : organicColors.neutral.textSecondary
                    }}
                  >
                    {subtitle}
                  </Typography>
                </Box>
                <Typography sx={{ fontSize: '1.0625rem', fontWeight: 800, whiteSpace: 'nowrap' }}>
                  {formatCurrency(amount)}
                </Typography>
              </Box>
            </Box>
          )
        })}
      </Box>
      {extraCount > 0 && (
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: 1.5,
            px: { xs: 2, sm: 3 },
            py: 2,
            backgroundColor: '#f7f9f7',
            fontSize: '0.875rem'
          }}
        >
          <Typography sx={{ fontSize: 'inherit', color: organicColors.ink.soft }}>
            Y {extraCount} {extraCount === 1 ? 'pago más' : 'pagos más'}
          </Typography>
          <Typography sx={{ fontSize: 'inherit', fontWeight: 800 }}>{formatCurrency(extraTotal)}</Typography>
        </Box>
      )}
    </>
  )
}
