import { useMemo, useState } from 'react'
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  MenuItem,
  Stack,
  TextField,
  Typography
} from '@mui/material'
import { DialogHeader } from '@/components/shared/DialogHeader'
import { useAppSelector } from '@/store/hooks'
import { selectAllAccounts } from '@/store/accounts/accountsSelectors'
import { AccountType, Currency, DebtDirection } from '@/typings/domain/enums'
import { formatCurrency } from '@/utils/formatting/formatCurrency'
import { resolveInstallmentAmount } from '@/utils/domain/debtInstallments'
import { useRegisterInstallmentPayment } from '../useRegisterInstallmentPayment'
import type { PayInstallmentDialogProps } from '../typings/props'

/** Pregunta de qué cuenta sale (o a cuál entra) la cuota y la descuenta del saldo. */
export function PayInstallmentDialog({
  debt,
  open,
  onClose
}: PayInstallmentDialogProps): React.JSX.Element {
  const accounts = useAppSelector(selectAllAccounts)
  const candidates = useMemo(
    () =>
      accounts
        .filter(
          (account) =>
            account.type !== AccountType.CREDIT_CARD &&
            (account.currency ?? Currency.ARS) === Currency.ARS
        )
        .sort((a, b) => b.balance - a.balance),
    [accounts]
  )
  const [accountId, setAccountId] = useState(candidates[0]?.id ?? '')
  const { submit, isSubmitting, errorMessage } = useRegisterInstallmentPayment(debt)
  const amount = resolveInstallmentAmount(debt, debt.installmentsPaid ?? 0) ?? 0
  const isReceiving = debt.direction === DebtDirection.OWED_TO_HOUSEHOLD

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs" aria-labelledby="pay-installment">
      <DialogHeader id="pay-installment" onClose={onClose}>
        Registrar pago de cuota
      </DialogHeader>
      <DialogContent>
        <Stack spacing={2.5} sx={{ pt: 1 }}>
          <Typography>
            {debt.name}: cuota {(debt.installmentsPaid ?? 0) + 1}
            {debt.installmentsTotal ? ` de ${debt.installmentsTotal}` : ''} por{' '}
            <b>{formatCurrency(amount)}</b>
          </Typography>
          <TextField
            select
            fullWidth
            label={isReceiving ? '¿A qué cuenta entra?' : '¿De qué cuenta sale?'}
            value={accountId}
            onChange={(event) => setAccountId(event.target.value)}
          >
            {candidates.map((account) => (
              <MenuItem key={account.id} value={account.id}>
                {account.name} · {formatCurrency(account.balance)}
              </MenuItem>
            ))}
          </TextField>
          {errorMessage && <Alert severity="error">{errorMessage}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button variant="outlined" onClick={onClose} disabled={isSubmitting}>
          Cancelar
        </Button>
        <Button
          variant="contained"
          disabled={isSubmitting || !accountId}
          onClick={() => submit(accountId, onClose)}
        >
          {isSubmitting ? 'Guardando…' : 'Registrar pago'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
