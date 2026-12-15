import { Controller } from 'react-hook-form'
import {
  Box,
  FormControlLabel,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Typography
} from '@mui/material'
import { DebtDirection, OwnerType, PaymentFrequency } from '@/typings/domain/enums'
import { resolveFrequencyLabel } from '@/utils/domain/resolveFrequencyLabel'
import { MemberOwnerField } from '@/components/shared/MemberOwnerField'
import { NumberField } from '@/components/shared/NumberField'
import { parseAmountInput } from '@/utils/formatting/parseAmountInput'
import { DebtInstallmentsPanel } from './DebtInstallmentsPanel'
import type { DebtFormFieldsProps } from '../typings/props'

const SECTION_TITLE_SX = {
  fontSize: 12,
  fontWeight: 700,
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
  color: 'text.secondary'
} as const

/** Formulario de deuda: datos fijos a la izquierda, cuotas (una por una) a la derecha. */
export function DebtFormFields({
  form,
  hasInstallments,
  onToggleInstallments
}: DebtFormFieldsProps): React.JSX.Element {
  const {
    register,
    control,
    watch,
    formState: { errors }
  } = form
  const selectedOwnerType = watch('ownerType')

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 5fr) minmax(0, 7fr)' },
        gap: { xs: 3, md: 0 }
      }}
    >
      <Stack spacing={4} sx={{ pr: { md: 4 }, pb: { md: 2 } }}>
        <Stack spacing={2.5}>
          <Typography component="h2" sx={SECTION_TITLE_SX}>
            Datos del préstamo
          </Typography>
          <Controller
            name="direction"
            control={control}
            render={({ field }) => (
              <TextField
                fullWidth
                label="Tipo"
                select
                value={field.value}
                onChange={field.onChange}
              >
                <MenuItem value={DebtDirection.OWED_BY_HOUSEHOLD}>La debemos nosotros</MenuItem>
                <MenuItem value={DebtDirection.OWED_TO_HOUSEHOLD}>Nos la deben a nosotros</MenuItem>
              </TextField>
            )}
          />
          <TextField
            fullWidth
            label="Nombre"
            placeholder="Ej: Préstamo personal"
            {...register('name')}
            error={Boolean(errors.name)}
            helperText={errors.name?.message}
          />
          <TextField
            fullWidth
            label="¿Con quién es?"
            placeholder="Ej: Banco Nación, Juan Pérez"
            {...register('counterparty')}
            error={Boolean(errors.counterparty)}
            helperText={errors.counterparty?.message}
          />
          <Controller
            name="ownerType"
            control={control}
            render={({ field }) => (
              <TextField
                fullWidth
                label="¿De quién es?"
                select
                value={field.value}
                onChange={field.onChange}
              >
                <MenuItem value={OwnerType.HOUSEHOLD}>Del hogar</MenuItem>
                <MenuItem value={OwnerType.MEMBER}>De un integrante</MenuItem>
              </TextField>
            )}
          />
          {selectedOwnerType === OwnerType.MEMBER && (
            <Controller
              name="ownerId"
              control={control}
              render={({ field }) => (
                <MemberOwnerField
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  error={Boolean(errors.ownerId)}
                  helperText={errors.ownerId?.message}
                />
              )}
            />
          )}
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
            <NumberField
              fullWidth
              label="Monto original"
              {...register('principal', { setValueAs: parseAmountInput })}
              error={Boolean(errors.principal)}
              helperText={errors.principal?.message}
            />
            <NumberField
              fullWidth
              label="Tasa anual % (opcional)"
              placeholder="Ej. 89,5"
              {...register('rateAnnual', { setValueAs: parseAmountInput })}
            />
          </Box>
          {!hasInstallments && (
            <NumberField
              fullWidth
              label="Saldo pendiente"
              {...register('outstandingBalance', { setValueAs: parseAmountInput })}
              error={Boolean(errors.outstandingBalance)}
              helperText={errors.outstandingBalance?.message}
            />
          )}
        </Stack>

        <Stack spacing={2.5}>
          <Typography component="h2" sx={SECTION_TITLE_SX}>
            Plan de pago
          </Typography>
          <FormControlLabel
            control={
              <Switch
                checked={hasInstallments}
                onChange={(event) => onToggleInstallments(event.target.checked)}
              />
            }
            label="¿Se paga en cuotas?"
          />
          {hasInstallments && (
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
              <Controller
                name="frequency"
                control={control}
                render={({ field }) => (
                  <TextField
                    fullWidth
                    label="Frecuencia"
                    select
                    value={field.value ?? PaymentFrequency.MONTHLY}
                    onChange={field.onChange}
                  >
                    {Object.values(PaymentFrequency).map((frequency) => (
                      <MenuItem key={frequency} value={frequency}>
                        {resolveFrequencyLabel(frequency)}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
              <TextField
                fullWidth
                label="Primer vencimiento"
                type="date"
                slotProps={{ inputLabel: { shrink: true } }}
                {...register('firstInstallmentDate')}
              />
            </Box>
          )}
          <FormControlLabel
            control={<Switch defaultChecked {...register('reminderEnabled')} />}
            label="Avisarme cuando se acerque el vencimiento"
          />
          <TextField
            fullWidth
            label="Notas (opcional)"
            multiline
            minRows={2}
            {...register('notes')}
          />
        </Stack>
      </Stack>

      <DebtInstallmentsPanel form={form} enabled={hasInstallments} />
    </Box>
  )
}
