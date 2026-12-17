import { useState } from 'react'
import {
  Box,
  Button,
  Card,
  Chip,
  IconButton,
  LinearProgress,
  Stack,
  Typography
} from '@mui/material'
import EditIcon from '@mui/icons-material/Edit'
import DeleteIcon from '@mui/icons-material/Delete'
import RequestQuoteIcon from '@mui/icons-material/RequestQuote'
import CallReceivedIcon from '@mui/icons-material/CallReceived'
import { organicColors, organicTypography } from '@/theme/tokens'
import { formatCurrency } from '@/utils/formatting/formatCurrency'
import { DebtDirection, DebtStatus } from '@/typings/domain/enums'
import { PayInstallmentDialog } from './PayInstallmentDialog'
import type { DebtRowProps } from '../typings/props'

export function DebtRow({ debt, onEdit, onDelete }: DebtRowProps): React.JSX.Element {
  const isPaidOff = debt.status === DebtStatus.PAID_OFF
  const isOwedByHousehold = debt.direction === DebtDirection.OWED_BY_HOUSEHOLD
  const accent = isOwedByHousehold ? organicColors.overdue : organicColors.income
  const accentIconBg = isOwedByHousehold
    ? organicColors.overdue.border
    : organicColors.income.iconBg
  const [isPayDialogOpen, setIsPayDialogOpen] = useState(false)

  return (
    <Card
      component="li"
      sx={{
        p: { xs: 1.5, sm: 2 },
        backgroundColor: organicColors.surface,
        border: `1px solid ${organicColors.neutral.border}`
      }}
      elevation={0}
    >
      <Stack spacing={1.5}>
        <Stack direction="row" alignItems="center" columnGap={2} rowGap={1} flexWrap="wrap">
          <Box
            sx={{
              display: { xs: 'none', sm: 'flex' },
              alignItems: 'center',
              justifyContent: 'center',
              width: 44,
              height: 44,
              flexShrink: 0,
              backgroundColor: accentIconBg,
              color: accent.main
            }}
          >
            {isOwedByHousehold ? (
              <RequestQuoteIcon fontSize="small" />
            ) : (
              <CallReceivedIcon fontSize="small" />
            )}
          </Box>
          <Box flex="1 1 160px" minWidth={0} sx={{ overflowWrap: 'anywhere' }}>
            <Typography
              component="p"
              sx={{
                fontFamily: organicTypography.titleFontFamily,
                fontSize: '1.0625rem',
                color: organicColors.orange.dark
              }}
            >
              {debt.name}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {debt.counterparty}
              {debt.conditionText ? ` · ${debt.conditionText}` : ''}
            </Typography>
          </Box>
          {/* Dueño, saldo y acciones van juntos; en pantallas angostas bajan a otra fila. */}
          <Stack
            direction="row"
            alignItems="center"
            spacing={1}
            flexShrink={0}
            useFlexGap
            flexWrap="wrap"
            justifyContent="flex-end"
            sx={{ ml: 'auto', maxWidth: '100%' }}
          >
            <Chip
              label={debt.ownerLabel}
              size="small"
              sx={{
                maxWidth: '100%',
                backgroundColor: organicColors.orange.tint,
                color: organicColors.orange.dark
              }}
            />
            <Typography
              component="p"
              sx={{
                fontFamily: organicTypography.titleFontFamily,
                fontSize: '1.25rem',
                color: accent.main,
                whiteSpace: 'nowrap'
              }}
            >
              {formatCurrency(debt.outstandingBalance)}
            </Typography>
            <IconButton
              aria-label={`Editar ${debt.name}`}
              onClick={() => onEdit(debt)}
              size="small"
            >
              <EditIcon fontSize="small" />
            </IconButton>
            <IconButton
              aria-label={`Eliminar ${debt.name}`}
              onClick={() => onDelete(debt)}
              size="small"
            >
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Stack>
        </Stack>
        {debt.progressPercent != null && (
          <LinearProgress
            variant="determinate"
            value={debt.progressPercent}
            sx={{
              height: 8,
              backgroundColor: organicColors.neutral.border,
              '& .MuiLinearProgress-bar': { backgroundColor: accent.main }
            }}
          />
        )}
        {!isPaidOff && debt.installmentAmount != null && (
          <Stack direction="row" justifyContent="flex-end">
            <Button size="small" variant="outlined" onClick={() => setIsPayDialogOpen(true)}>
              Registrar pago de cuota
            </Button>
          </Stack>
        )}
      </Stack>
      {isPayDialogOpen && (
        <PayInstallmentDialog debt={debt} open onClose={() => setIsPayDialogOpen(false)} />
      )}
    </Card>
  )
}
