import { useCallback } from 'react'
import { useAppDispatch } from '@/store/hooks'
import { updateDebt } from '@/store/debts/debtsSlice'
import { showToast } from '@/store/ui/uiSlice'
import { useLoader } from '@/hooks/shared/useLoader'
import { DebtStatus, OwnerType } from '@/typings/domain/enums'
import type { Debt } from '@/typings/domain/types'
import { buildInstallmentFields } from '@/utils/domain/debtInstallments'
import type { AddDebtFormValues, UseUpdateDebtResult } from './typings/types'

export function useUpdateDebt(debt: Debt, onUpdated: () => void): UseUpdateDebtResult {
  const dispatch = useAppDispatch()
  const { isLoading, error, run } = useLoader()

  const submit = useCallback(
    (values: AddDebtFormValues) => {
      run(async () => {
        const installmentFields = buildInstallmentFields(values)
        const isPaidOff =
          installmentFields.installmentsTotal !== undefined &&
          (installmentFields.installmentsPaid ?? 0) >= installmentFields.installmentsTotal
        dispatch(
          updateDebt({
            ...debt,
            direction: values.direction,
            name: values.name,
            counterparty: values.counterparty,
            principal: values.principal,
            rateAnnual: values.rateAnnual || undefined,
            ...installmentFields,
            frequency: values.frequency,
            startDate: values.startDate || undefined,
            ownerType: values.ownerType,
            ownerId: values.ownerType === OwnerType.MEMBER ? values.ownerId : undefined,
            reminderEnabled: values.reminderEnabled,
            status: isPaidOff
              ? DebtStatus.PAID_OFF
              : debt.status === DebtStatus.PAID_OFF
                ? DebtStatus.ACTIVE
                : debt.status,
            notes: values.notes || undefined
          })
        )
        dispatch(showToast('Deuda actualizada'))
        onUpdated()
      }, 'No se pudo guardar la deuda')
    },
    [dispatch, run, debt, onUpdated]
  )

  return { submit, isSubmitting: isLoading, errorMessage: error }
}
