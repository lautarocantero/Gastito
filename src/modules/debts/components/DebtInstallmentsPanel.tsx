import {
  Box,
  Checkbox,
  InputAdornment,
  LinearProgress,
  Stack,
  TextField,
  Typography
} from '@mui/material'
import { format, parseISO } from 'date-fns'
import { NumberField } from '@/components/shared/NumberField'
import { parseAmountInput } from '@/utils/formatting/parseAmountInput'
import { formatCurrency } from '@/utils/formatting/formatCurrency'
import {
  MAX_INSTALLMENTS,
  installmentDueDate,
  parseInstallmentTexts
} from '@/utils/domain/debtInstallments'
import type { UseFormReturn } from 'react-hook-form'
import type { AddDebtFormValues } from '../typings/types'

const GREEN = '#1f7a3d'
const SOFT_WHITE = '#d9ecdf'

function formatDay(iso: string): string {
  return iso ? format(parseISO(iso), 'dd/MM/yyyy') : '—'
}

type Props = { form: UseFormReturn<AddDebtFormValues>; enabled: boolean }

/** Panel verde: un input de monto y un check de "pagada" por cada cuota. */
export function DebtInstallmentsPanel({ form, enabled }: Props): React.JSX.Element {
  const { register, watch, setValue } = form
  const total = Math.min(Math.max(Number(watch('installmentsTotal')) || 0, 0), MAX_INSTALLMENTS)
  const paid = Math.min(Number(watch('installmentsPaid')) || 0, total)
  const same = watch('sameAmounts') ?? false
  const texts = watch('installmentAmountsList') ?? []
  const first = watch('firstInstallmentDate') ?? ''
  const frequency = watch('frequency')

  const amounts = parseInstallmentTexts(texts, total, same)
  const pending = amounts.slice(paid).reduce((sum, amount) => sum + amount, 0)
  const next = paid < total ? formatDay(installmentDueDate(first, frequency, paid)) : '—'

  const setAmount = (index: number, value: string): void => {
    const list = [...texts]
    while (list.length <= index) list.push('')
    list[index] = value.replace(/[^0-9,]/g, '')
    setValue('installmentAmountsList', list, { shouldDirty: true })
  }

  if (!enabled) {
    return (
      <Box
        sx={{
          p: 3,
          alignSelf: 'start',
          border: '1px dashed',
          borderColor: 'divider',
          borderRadius: 1.5,
          color: 'text.secondary'
        }}
      >
        Este préstamo se paga en un solo pago. Activá <b>¿Se paga en cuotas?</b> para cargar cada
        cuota.
      </Box>
    )
  }

  return (
    <Stack
      spacing={2}
      sx={{ bgcolor: GREEN, color: '#fff', p: { xs: 2, md: 3 }, borderRadius: 1.5, minWidth: 0 }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2}>
        <Box>
          <Typography component="h2" sx={{ fontSize: 22, fontWeight: 800, lineHeight: 1.2 }}>
            Cuotas
          </Typography>
          <Typography sx={{ fontSize: 13, color: SOFT_WHITE }}>
            Lo que cambia mes a mes: montos y pagos.
          </Typography>
        </Box>
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <Typography sx={{ fontSize: 14, fontWeight: 600 }}>Cantidad de cuotas</Typography>
          <NumberField
            aria-label="Cantidad de cuotas"
            placeholder="24"
            sx={{ width: 88, bgcolor: '#fff', borderRadius: 1 }}
            slotProps={{ htmlInput: { style: { textAlign: 'right' } } }}
            {...register('installmentsTotal', { setValueAs: parseAmountInput })}
          />
        </Stack>
      </Stack>

      <Box
        sx={{
          p: 2,
          borderRadius: 1.5,
          border: '1px solid rgba(255,255,255,0.28)',
          bgcolor: 'rgba(8,40,20,0.28)'
        }}
      >
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 1.5 }}>
          <Summary label="Pagadas" value={`${paid} de ${total}`} />
          <Summary label="Saldo pendiente" value={formatCurrency(pending)} color="#ffd9d4" />
          <Summary label="Próximo vencimiento" value={next} />
        </Box>
        <LinearProgress
          variant="determinate"
          value={total ? (paid / total) * 100 : 0}
          sx={{
            mt: 1.5,
            height: 6,
            borderRadius: 3,
            bgcolor: 'rgba(255,255,255,0.25)',
            '& .MuiLinearProgress-bar': { bgcolor: '#fff' }
          }}
        />
      </Box>

      <Box
        component="label"
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          p: 1,
          pr: 2,
          bgcolor: '#fff',
          color: 'text.primary',
          borderRadius: 1,
          cursor: 'pointer'
        }}
      >
        <Checkbox
          checked={same}
          onChange={(event) => setValue('sameAmounts', event.target.checked)}
          sx={{ color: GREEN, '&.Mui-checked': { color: GREEN } }}
        />
        <Box>
          <Typography sx={{ fontWeight: 600 }}>¿Todas las cuotas son iguales?</Typography>
          <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
            Todas toman el monto de la cuota 1.
          </Typography>
        </Box>
      </Box>

      <Box
        sx={{
          bgcolor: '#fff',
          color: 'text.primary',
          borderRadius: 1.5,
          maxHeight: { md: 420 },
          overflowY: 'auto'
        }}
      >
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr) minmax(120px, 200px) 64px',
            gap: 2,
            px: 2,
            py: 1,
            position: 'sticky',
            top: 0,
            bgcolor: '#fff',
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            color: 'text.secondary',
            borderBottom: '1px solid #e6e9e7',
            zIndex: 1
          }}
        >
          <span>Cuota</span>
          <span style={{ textAlign: 'right' }}>Monto</span>
          <span style={{ textAlign: 'center' }}>Pagada</span>
        </Box>
        {total === 0 && (
          <Typography sx={{ p: 2, fontSize: 14, color: 'text.secondary' }}>
            Indicá la cantidad de cuotas para cargar sus montos.
          </Typography>
        )}
        {Array.from({ length: total }, (_, index) => (
          <Box
            key={index}
            sx={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1fr) minmax(120px, 200px) 64px',
              gap: 2,
              alignItems: 'center',
              px: 2,
              py: 1,
              borderBottom: '1px solid #e6e9e7',
              bgcolor: index < paid ? '#f0f6f1' : '#fff'
            }}
          >
            <Box component="label" htmlFor={`cuota-${index + 1}`}>
              <Typography sx={{ fontWeight: 600 }}>Cuota {index + 1}</Typography>
              <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
                Vence {formatDay(installmentDueDate(first, frequency, index))}
              </Typography>
            </Box>
            <TextField
              id={`cuota-${index + 1}`}
              size="small"
              placeholder="0"
              disabled={same && index > 0}
              value={same && index > 0 ? (texts[0] ?? '') : (texts[index] ?? '')}
              onChange={(event) => setAmount(index, event.target.value)}
              slotProps={{
                htmlInput: { inputMode: 'decimal', style: { textAlign: 'right' } },
                input: { startAdornment: <InputAdornment position="start">$</InputAdornment> }
              }}
            />
            <Box sx={{ textAlign: 'center' }}>
              <Checkbox
                checked={index < paid}
                inputProps={{ 'aria-label': `Cuota ${index + 1} pagada` }}
                onChange={(event) =>
                  setValue('installmentsPaid', event.target.checked ? index + 1 : index, {
                    shouldDirty: true
                  })
                }
                sx={{ color: GREEN, '&.Mui-checked': { color: GREEN } }}
              />
            </Box>
          </Box>
        ))}
      </Box>
      <Typography sx={{ fontSize: 13, color: SOFT_WHITE }}>
        El saldo pendiente se calcula con las cuotas sin marcar como pagadas.
      </Typography>
    </Stack>
  )
}

function Summary({
  label,
  value,
  color = '#fff'
}: {
  label: string
  value: string
  color?: string
}): React.JSX.Element {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography sx={{ fontSize: 12, color: SOFT_WHITE }}>{label}</Typography>
      <Typography noWrap sx={{ fontSize: 18, fontWeight: 700, color }}>
        {value}
      </Typography>
    </Box>
  )
}
