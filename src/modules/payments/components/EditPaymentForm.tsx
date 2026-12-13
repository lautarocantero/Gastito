import { useState } from 'react'
import { Alert, Box, Button, Stack } from '@mui/material'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { addPaymentFormSchema } from '@/validation/addPaymentFormSchema'
import { AmountMode, PaymentFrequency, PaymentKind } from '@/typings/domain/enums'
import { PaymentFormFields } from './PaymentFormFields'
import type { EditPaymentFormProps } from '../typings/props'
import type { AddPaymentFormValues } from '../typings/types'
import { useT } from '@/i18n'

export function EditPaymentForm({
  payment,
  onSubmit,
  onCancel,
  isSubmitting,
  errorMessage
}: EditPaymentFormProps): React.JSX.Element {
  const t = useT()
  const {
    register,
    handleSubmit,
    watch,
    control,
    setValue,
    formState: { errors }
  } = useForm<AddPaymentFormValues>({
    resolver: zodResolver(addPaymentFormSchema),
    defaultValues: {
      concept: payment.concept,
      entity: payment.entity,
      accountId: payment.accountId,
      categoryId: payment.categoryId,
      ownerType: payment.ownerType,
      ownerId: payment.ownerId ?? '',
      recurring: payment.recurring,
      frequency: payment.frequency ?? PaymentFrequency.MONTHLY,
      dueDate: payment.dueDate,
      amount: payment.amount,
      installmentsTotal: payment.installmentsTotal,
      installmentsPaid: payment.installmentsPaid,
      kind: payment.kind ?? PaymentKind.EXPENSE,
      amountMode: payment.amountMode ?? AmountMode.FIXED,
      hourlyRate: payment.hourlyRate
    }
  })

  const selectedOwnerType = watch('ownerType')
  const isRecurring = watch('recurring')
  const selectedAmountMode = watch('amountMode')
  const [hasInstallments, setHasInstallments] = useState(
    typeof payment.installmentsTotal === 'number'
  )

  const toggleInstallments = (checked: boolean): void => {
    setHasInstallments(checked)
    if (!checked) {
      setValue('installmentsTotal', undefined)
      setValue('installmentsPaid', undefined)
    }
  }

  return (
    <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
      <Stack spacing={3}>
        <PaymentFormFields
          register={register}
          control={control}
          setValue={setValue}
          errors={errors}
          selectedOwnerType={selectedOwnerType}
          isRecurring={isRecurring}
          kind={payment.kind ?? PaymentKind.EXPENSE}
          selectedAmountMode={selectedAmountMode}
          hasInstallments={hasInstallments}
          onToggleInstallments={toggleInstallments}
        />
        {errorMessage && <Alert severity="error">{errorMessage}</Alert>}
        <Stack direction="row" spacing={2} justifyContent="flex-end">
          <Button variant="outlined" size="large" onClick={onCancel} disabled={isSubmitting}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" variant="contained" size="large" disabled={isSubmitting}>
            {isSubmitting ? t('common.saving') : t('common.saveChanges')}
          </Button>
        </Stack>
      </Stack>
    </Box>
  )
}
