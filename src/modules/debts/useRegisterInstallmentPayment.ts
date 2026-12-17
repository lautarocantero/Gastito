import { useCallback } from 'react'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { recordMovementThunk } from '@/store/movements/movementThunks'
import { selectAllAccounts } from '@/store/accounts/accountsSelectors'
import { updateDebt } from '@/store/debts/debtsSlice'
import { showToast } from '@/store/ui/uiSlice'
import { useLoader } from '@/hooks/shared/useLoader'
import { installmentDueDate, resolveInstallmentAmount } from '@/utils/domain/debtInstallments'
import { computeNextInstallmentDate } from '@/utils/domain/computeNextInstallmentDate'
import { DebtDirection, DebtStatus, MovementType, PaymentFrequency } from '@/typings/domain/enums'
import type { Debt } from '@/typings/domain/types'
import type { UseRegisterInstallmentPaymentResult } from './typings/types'

export function useRegisterInstallmentPayment(debt: Debt): UseRegisterInstallmentPaymentResult {
  const dispatch = useAppDispatch()
  const { isLoading, error, run } = useLoader()
  const accounts = useAppSelector(selectAllAccounts)

  const submit = useCallback(
    (accountId: string, onDone?: () => void) => {
      run(async () => {
        const installmentsPaid = (debt.installmentsPaid ?? 0) + 1
        const periodsPerYear =
          debt.frequency === PaymentFrequency.DAILY
            ? 365
            : debt.frequency === PaymentFrequency.YEARLY
              ? 1
              : 12
        const interest = (debt.outstandingBalance * (debt.rateAnnual ?? 0)) / 100 / periodsPerYear
        const outstandingBalance = Math.max(
          debt.outstandingBalance +
            interest -
            (resolveInstallmentAmount(debt, debt.installmentsPaid ?? 0) ?? 0),
          0
        )
        const isPaidOff =
          outstandingBalance === 0 ||
          (debt.installmentsTotal != null && installmentsPaid >= debt.installmentsTotal)

        const installmentAmount = resolveInstallmentAmount(debt, debt.installmentsPaid ?? 0) ?? 0
        const account = accounts.find((item) => item.id === accountId)
        if (!account) throw new Error('Elegí la cuenta')
        if (installmentAmount > 0) {
          await dispatch(
            recordMovementThunk({
              type:
                debt.direction === DebtDirection.OWED_TO_HOUSEHOLD
                  ? MovementType.INCOME
                  : MovementType.EXPENSE,
              amount: installmentAmount,
              currency: account.currency,
              date: new Date().toISOString().slice(0, 10),
              accountId,
              ownerType: debt.ownerType,
              ownerId: debt.ownerId,
              note: `Cuota ${installmentsPaid}${debt.installmentsTotal ? `/${debt.installmentsTotal}` : ''} · ${debt.name}`
            })
          ).unwrap()
        }

        dispatch(
          updateDebt({
            ...debt,
            installmentsPaid,
            outstandingBalance,
            nextInstallmentDate: isPaidOff
              ? undefined
              : debt.firstInstallmentDate
                ? installmentDueDate(debt.firstInstallmentDate, debt.frequency, installmentsPaid)
                : debt.nextInstallmentDate
                  ? computeNextInstallmentDate(debt.nextInstallmentDate, debt.frequency)
                  : undefined,
            status: isPaidOff ? DebtStatus.PAID_OFF : DebtStatus.ACTIVE
          })
        )
        dispatch(showToast(isPaidOff ? '¡Deuda saldada!' : 'Cuota registrada'))
        onDone?.()
      }, 'No se pudo registrar el pago de la cuota')
    },
    [dispatch, run, debt, accounts]
  )

  return { submit, isSubmitting: isLoading, errorMessage: error }
}
