import { Box, Checkbox, FormControlLabel, Stack, Typography } from '@mui/material'
import { organicColors, organicTypography } from '@/theme/tokens'
import { Currency } from '@/typings/domain/enums'
import { formatCurrency } from '@/utils/formatting/formatCurrency'
import { formatMoneyPair } from '@/utils/formatting/formatMoneyPair'
import type { CalendarDayEvent } from '../typings/types'

type Props = {
  title: string
  events: CalendarDayEvent[]
  onlyFixed: boolean
  onToggleOnlyFixed: (next: boolean) => void
  footer?: React.ReactNode
}

type Group = { key: string; label: string; events: CalendarDayEvent[] }

export function sumByCurrency(events: CalendarDayEvent[]): { ars: number; usd: number } {
  return events.reduce(
    (total, event) =>
      event.currency === Currency.USD
        ? { ...total, usd: total.usd + event.amount }
        : { ...total, ars: total.ars + event.amount },
    { ars: 0, usd: 0 }
  )
}

function buildGroups(events: CalendarDayEvent[]): Group[] {
  const groups: Group[] = [
    { key: 'card', label: 'Tarjeta', events: events.filter((event) => event.isCard) },
    {
      key: 'loans',
      label: 'Préstamos y deudas',
      events: events.filter((event) => event.source === 'debt')
    },
    {
      key: 'fixed',
      label: 'Pagos fijos (sin tarjeta)',
      events: events.filter((event) => event.isFixed && !event.isCard && event.source !== 'debt')
    },
    {
      key: 'other',
      label: 'Otros',
      events: events.filter((event) => !event.isCard && !event.isFixed && event.source !== 'debt')
    }
  ]
  return groups.filter((group) => group.events.length > 0)
}

/** Detalle de lo que se paga el día elegido, con pesos y dólares por separado. */
export function SelectedDayBreakdown({
  title,
  events,
  onlyFixed,
  onToggleOnlyFixed,
  footer
}: Props): React.JSX.Element {
  const total = sumByCurrency(events)
  const groups = buildGroups(events)
  return (
    <Box
      sx={{
        border: `1px solid ${organicColors.neutral.border}`,
        backgroundColor: organicColors.surface,
        p: { xs: 1.5, sm: 2.5 }
      }}
    >
      <FormControlLabel
        control={
          <Checkbox
            size="small"
            checked={onlyFixed}
            onChange={(event) => onToggleOnlyFixed(event.target.checked)}
          />
        }
        label="Mostrar pagos fijos"
        sx={{ mb: 1 }}
      />
      <Typography variant="body2" color="text.secondary">
        {title}
        {onlyFixed ? ' · solo pagos fijos' : ''}
      </Typography>
      <Typography
        sx={{
          fontFamily: organicTypography.titleFontFamily,
          fontSize: { xs: '1.5rem', sm: '1.875rem' },
          color: organicColors.orange.dark,
          overflowWrap: 'anywhere'
        }}
      >
        {events.length === 0 ? 'Nada para pagar' : formatMoneyPair(total.ars, total.usd)}
      </Typography>
      {events.length > 0 && (
        <Stack direction="row" spacing={3} sx={{ mt: 0.5 }}>
          <Typography variant="body2">
            <strong>Pesos:</strong> {formatCurrency(total.ars)}
          </Typography>
          <Typography variant="body2">
            <strong>Dólares:</strong> {formatCurrency(total.usd, 'USD')}
          </Typography>
        </Stack>
      )}
      <Stack spacing={1.5} sx={{ mt: groups.length > 0 ? 2 : 0 }}>
        {groups.map((group) => {
          const subtotal = sumByCurrency(group.events)
          return (
            <Box key={group.key}>
              <Stack direction="row" justifyContent="space-between" spacing={2}>
                <Typography sx={{ fontWeight: 700 }}>{group.label}</Typography>
                <Typography sx={{ fontWeight: 700 }}>
                  {formatMoneyPair(subtotal.ars, subtotal.usd)}
                </Typography>
              </Stack>
              {group.events.length <= 12 &&
                group.events.map((event) => (
                  <Stack
                    key={`${event.id}-${event.currency}`}
                    direction="row"
                    justifyContent="space-between"
                    spacing={2}
                    sx={{ pl: 1.5 }}
                  >
                    <Typography variant="body2" color="text.secondary" noWrap>
                      {event.label}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ flexShrink: 0 }}>
                      {formatCurrency(event.amount, event.currency)}
                    </Typography>
                  </Stack>
                ))}
              {group.events.length > 12 && (
                <Typography variant="body2" color="text.secondary" sx={{ pl: 1.5 }}>
                  {group.events.length} movimientos
                </Typography>
              )}
            </Box>
          )
        })}
      </Stack>
      {footer}
    </Box>
  )
}
