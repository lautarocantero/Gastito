import { useMemo, useState } from 'react'
import {
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Typography
} from '@mui/material'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline'
import { addMonths, format, startOfDay } from 'date-fns'
import { es } from 'date-fns/locale'
import { NumberField } from '@/components/shared/NumberField'
import { useCalendarData } from '@/modules/calendar/useCalendarData'
import { Currency } from '@/typings/domain/enums'
import { formatCurrency } from '@/utils/formatting/formatCurrency'
import { organicColors, organicTypography } from '@/theme/tokens'

type Props = { onBack: () => void }

type PickedItem = { label: string; amount: number; currency: Currency }

const MONTH_OFFSETS = Array.from({ length: 13 }, (_, index) => index - 1)

/** Acepta "600000", "600000,50" o "600.000,50". */
function parseAmount(raw: string): number {
  const value = Number(raw.replace(/\./g, '').replace(',', '.'))
  return Number.isFinite(value) && value > 0 ? value : 0
}

function sumBy(items: PickedItem[], currency: Currency): number {
  return items
    .filter((item) => item.currency === currency)
    .reduce((total, item) => total + item.amount, 0)
}

/** Calculadora de cuentas rápidas: no guarda nada, solo suma lo que vas marcando o agregando. */
export function StepCalculator({ onBack }: Props): React.JSX.Element {
  const [offset, setOffset] = useState(0)
  const [haveArs, setHaveArs] = useState('')
  const [haveUsd, setHaveUsd] = useState('')
  const [picked, setPicked] = useState<Record<string, PickedItem>>({})
  const [custom, setCustom] = useState<(PickedItem & { id: string })[]>([])
  const [draftLabel, setDraftLabel] = useState('')
  const [draftAmount, setDraftAmount] = useState('')
  const [draftQuantity, setDraftQuantity] = useState('1')

  const { monthItems: rawMonthItems } = useCalendarData(offset)
  // Primero los pagos fijos; dentro de cada grupo, por fecha.
  const monthItems = useMemo(
    () =>
      [...rawMonthItems].sort(
        (a, b) => Number(b.isFixed) - Number(a.isFixed) || a.isoDate.localeCompare(b.isoDate)
      ),
    [rawMonthItems]
  )
  const today = startOfDay(new Date())

  const togglePicked = (key: string, item: PickedItem, checked: boolean): void => {
    setPicked((previous) => {
      const next = { ...previous }
      if (checked) next[key] = item
      else delete next[key]
      return next
    })
  }

  const setMany = (predicate: (index: number) => boolean | null): void => {
    setPicked((previous) => {
      const next = { ...previous }
      monthItems.forEach((item, index) => {
        const key = `${item.isoDate}|${item.id}|${item.currency}`
        const decision = predicate(index)
        if (decision === true) {
          next[key] = { label: item.label, amount: item.amount, currency: item.currency }
        } else if (decision === false) {
          delete next[key]
        }
      })
      return next
    })
  }

  const addCustom = (): void => {
    const amount = parseAmount(draftAmount)
    const quantity = Math.max(1, Math.floor(Number(draftQuantity) || 1))
    if (amount <= 0) return
    const label = draftLabel.trim() || 'Gasto'
    setCustom((previous) => [
      ...previous,
      ...Array.from({ length: quantity }, (_, index) => ({
        id: `${Date.now()}-${index}-${previous.length}`,
        label,
        amount,
        currency: Currency.ARS
      }))
    ])
    setDraftLabel('')
    setDraftAmount('')
    setDraftQuantity('1')
  }

  const selected = useMemo(() => [...Object.values(picked), ...custom], [picked, custom])
  const totalArs = sumBy(selected, Currency.ARS)
  const totalUsd = sumBy(selected, Currency.USD)
  const leftArs = parseAmount(haveArs) - totalArs
  const leftUsd = parseAmount(haveUsd) - totalUsd
  // Sin monto cargado solo se muestra la suma: no hay con qué comparar.
  const hasArsBudget = parseAmount(haveArs) > 0
  const hasUsdBudget = parseAmount(haveUsd) > 0
  const resultColor = (value: number): string =>
    value >= 0 ? organicColors.income.main : organicColors.overdue.main

  return (
    <Stack spacing={3}>
      <Typography
        component="h2"
        sx={{ fontFamily: organicTypography.titleFontFamily, fontSize: '1.25rem' }}
      >
        Calcular — cuentas rápidas (no se guarda nada)
      </Typography>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <NumberField
          label="Plata que voy a tener (pesos, opcional)"
          value={haveArs}
          onChange={(event) => setHaveArs(event.target.value)}
          placeholder="600000"
          fullWidth
        />
        <NumberField
          label="Dólares que voy a tener (opcional)"
          value={haveUsd}
          onChange={(event) => setHaveUsd(event.target.value)}
          placeholder="0"
          fullWidth
        />
      </Stack>

      <TextField
        select
        label="Mes"
        value={offset}
        onChange={(event) => setOffset(Number(event.target.value))}
        fullWidth
      >
        {MONTH_OFFSETS.map((value) => (
          <MenuItem key={value} value={value} sx={{ textTransform: 'capitalize' }}>
            {format(addMonths(today, value), "MMMM 'de' yyyy", { locale: es })}
          </MenuItem>
        ))}
      </TextField>

      <Box>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 1 }}>
          <Button size="small" onClick={() => setMany(() => true)}>
            Marcar todos
          </Button>
          <Button size="small" onClick={() => setMany((index) => monthItems[index].isFixed)}>
            Marcar solo pagos fijos
          </Button>
          <Button size="small" onClick={() => setMany(() => false)}>
            Desmarcar
          </Button>
        </Stack>
        {monthItems.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            No hay pagos cargados en este mes. Podés agregar uno abajo.
          </Typography>
        ) : (
          <Stack
            sx={{
              border: `1px solid ${organicColors.neutral.border}`,
              maxHeight: 280,
              overflowY: 'auto'
            }}
          >
            {monthItems.map((item) => {
              const key = `${item.isoDate}|${item.id}|${item.currency}`
              return (
                <FormControlLabel
                  key={key}
                  sx={{ mx: 0, pr: 1.5, '& .MuiFormControlLabel-label': { flexGrow: 1 } }}
                  control={
                    <Checkbox
                      size="small"
                      checked={key in picked}
                      onChange={(event) =>
                        togglePicked(
                          key,
                          { label: item.label, amount: item.amount, currency: item.currency },
                          event.target.checked
                        )
                      }
                    />
                  }
                  label={
                    <Stack direction="row" justifyContent="space-between" spacing={2}>
                      <Typography variant="body2">
                        {item.isoDate.slice(8)}/{item.isoDate.slice(5, 7)} · {item.label}
                        {item.isFixed ? ' (fijo)' : ''}
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 700, flexShrink: 0 }}>
                        {formatCurrency(item.amount, item.currency)}
                      </Typography>
                    </Stack>
                  }
                />
              )
            })}
          </Stack>
        )}
      </Box>

      <Box>
        <Typography sx={{ fontWeight: 700, mb: 1 }}>
          Agregar un gasto solo para la cuenta
        </Typography>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
          <TextField
            label="Descripción"
            value={draftLabel}
            onChange={(event) => setDraftLabel(event.target.value)}
            fullWidth
          />
          <NumberField
            label="Monto"
            value={draftAmount}
            onChange={(event) => setDraftAmount(event.target.value)}
            placeholder="10000"
            sx={{ minWidth: 140 }}
          />
          <TextField
            label="Cantidad"
            type="number"
            value={draftQuantity}
            onChange={(event) => setDraftQuantity(event.target.value)}
            slotProps={{ htmlInput: { min: 1 } }}
            sx={{ minWidth: 100 }}
          />
          <Button variant="outlined" onClick={addCustom} disabled={parseAmount(draftAmount) <= 0}>
            Agregar
          </Button>
        </Stack>
        {custom.length > 0 && (
          <Stack sx={{ mt: 1 }}>
            {custom.map((item) => (
              <Stack
                key={item.id}
                direction="row"
                alignItems="center"
                justifyContent="space-between"
              >
                <Typography variant="body2">{item.label}</Typography>
                <Stack direction="row" alignItems="center">
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    {formatCurrency(item.amount)}
                  </Typography>
                  <IconButton
                    size="small"
                    aria-label={`Quitar ${item.label}`}
                    onClick={() =>
                      setCustom((prev) => prev.filter((entry) => entry.id !== item.id))
                    }
                  >
                    <DeleteOutlineIcon fontSize="small" />
                  </IconButton>
                </Stack>
              </Stack>
            ))}
          </Stack>
        )}
      </Box>

      <Box
        sx={{
          border: `2px solid ${organicColors.ink.main}`,
          p: 2,
          backgroundColor: organicColors.surface
        }}
      >
        <Typography variant="body2" color="text.secondary">
          {selected.length} {selected.length === 1 ? 'ítem' : 'ítems'} seleccionados
        </Typography>
        <Stack direction="row" justifyContent="space-between">
          <Typography>Total a pagar</Typography>
          <Typography sx={{ fontWeight: 800 }}>
            {formatCurrency(totalArs)}
            {totalUsd > 0 ? ` + ${formatCurrency(totalUsd, 'USD')}` : ''}
          </Typography>
        </Stack>
        {hasArsBudget && (
          <Stack direction="row" justifyContent="space-between">
            <Typography>{leftArs >= 0 ? 'Te queda (pesos)' : 'Te falta (pesos)'}</Typography>
            <Typography sx={{ fontWeight: 800, color: resultColor(leftArs) }}>
              {formatCurrency(Math.abs(leftArs))}
            </Typography>
          </Stack>
        )}
        {hasUsdBudget && (
          <Stack direction="row" justifyContent="space-between">
            <Typography>{leftUsd >= 0 ? 'Te queda (dólares)' : 'Te falta (dólares)'}</Typography>
            <Typography sx={{ fontWeight: 800, color: resultColor(leftUsd) }}>
              {formatCurrency(Math.abs(leftUsd), 'USD')}
            </Typography>
          </Stack>
        )}
      </Box>

      <Stack direction="row" spacing={1}>
        <Button variant="outlined" onClick={onBack}>
          Volver
        </Button>
        <Button
          color="inherit"
          onClick={() => {
            setPicked({})
            setCustom([])
          }}
        >
          Empezar de cero
        </Button>
      </Stack>
    </Stack>
  )
}
