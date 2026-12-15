import { useState } from 'react'
import { Alert, Box, Button, Stack } from '@mui/material'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { addDebtFormSchema } from '@/validation/addDebtFormSchema'
import { DebtDirection, OwnerType, PaymentFrequency } from '@/typings/domain/enums'
import { DebtFormFields } from './DebtFormFields'
import type { AddDebtFormProps } from '../typings/props'
import type { AddDebtFormValues } from '../typings/types'

export function AddDebtForm({
  onSubmit,
  onCancel,
  isSubmitting,
  errorMessage
}: AddDebtFormProps): React.JSX.Element {
  const [hasInstallments, setHasInstallments] = useState(false)
  const form = useForm<AddDebtFormValues>({
    resolver: zodResolver(addDebtFormSchema),
    defaultValues: {
      direction: DebtDirection.OWED_BY_HOUSEHOLD,
      name: '',
      counterparty: '',
      principal: undefined,
      outstandingBalance: undefined,
      rateAnnual: undefined,
      installmentAmountsList: [],
      sameAmounts: false,
      installmentsTotal: undefined,
      installmentsPaid: undefined,
      frequency: PaymentFrequency.MONTHLY,
      firstInstallmentDate: '',
      startDate: '',
      ownerType: OwnerType.HOUSEHOLD,
      ownerId: '',
      reminderEnabled: true,
      notes: ''
    }
  })

  return (
    <Box
      component="form"
      onSubmit={form.handleSubmit((values) =>
        onSubmit(hasInstallments ? values : { ...values, installmentsTotal: undefined })
      )}
      noValidate
    >
      <Stack spacing={3}>
        <DebtFormFields
          form={form}
          hasInstallments={hasInstallments}
          onToggleInstallments={setHasInstallments}
        />
        {errorMessage && <Alert severity="error">{errorMessage}</Alert>}
        <Stack direction="row" spacing={2} justifyContent="flex-end">
          <Button variant="outlined" size="large" onClick={onCancel} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" size="large" disabled={isSubmitting}>
            {isSubmitting ? 'Guardando…' : 'Agregar'}
          </Button>
        </Stack>
      </Stack>
    </Box>
  )
}
