import type { CardDebt } from '@/utils/domain/computeCardDebts'
import type { UseFormReturn } from 'react-hook-form'
import type { Debt } from '@/typings/domain/types'
import type { AddDebtFormValues, DebtsSummary, DebtView } from './types'

export type DebtsSummaryCardsProps = {
  summary: DebtsSummary
  activeCount: number
}

export type DebtRowProps = {
  debt: DebtView
  onEdit: (debt: DebtView) => void
  onDelete: (debt: DebtView) => void
}

export type DebtFormFieldsProps = {
  form: UseFormReturn<AddDebtFormValues>
  hasInstallments: boolean
  onToggleInstallments: (value: boolean) => void
}

export type AddDebtFormProps = {
  onSubmit: (values: AddDebtFormValues) => void
  onCancel: () => void
  isSubmitting: boolean
  errorMessage: string | null
}

export type AddDebtDialogProps = {
  open: boolean
  onClose: () => void
}

export type EditDebtFormProps = AddDebtFormProps & {
  debt: Debt
}

export type EditDebtDialogProps = {
  debt: Debt
  open: boolean
  onClose: () => void
}

export type PayInstallmentDialogProps = {
  debt: Debt
  open: boolean
  onClose: () => void
}

export type DeleteDebtDialogProps = {
  debt: Debt
  open: boolean
  onClose: () => void
  onDeleted: () => void
}

export type CardDebtRowProps = {
  debt: CardDebt
}
