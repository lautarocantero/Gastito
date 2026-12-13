import { useState } from 'react'
import {
  Box,
  Button,
  ButtonBase,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  FormControlLabel,
  IconButton,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Typography
} from '@mui/material'
import SettingsIcon from '@mui/icons-material/Settings'
import RefreshIcon from '@mui/icons-material/Refresh'
import { DialogHeader } from '@/components/shared/DialogHeader'
import { NumberField } from '@/components/shared/NumberField'
import { useCurrencyQuotes } from '@/hooks/shared/useCurrencyQuotes'
import type { CurrencyQuote } from '@/hooks/shared/useCurrencyQuotes'
import { organicColors, organicTypography } from '@/theme/tokens'
import { formatCurrency } from '@/utils/formatting/formatCurrency'

const STORAGE_KEY = 'gastito.currencies.selection'
const DEFAULT_SELECTION = ['USD:cripto', 'USD:bolsa', 'USD:blue', 'EUR:oficial']

const UNIT_NAMES: Record<string, { plural: string; label: string }> = {
  USD: { plural: 'Dólares', label: 'dólares' },
  EUR: { plural: 'Euros', label: 'euros' },
  BRL: { plural: 'Reales', label: 'reales' },
  CLP: { plural: 'Pesos chilenos', label: 'pesos chilenos' },
  UYU: { plural: 'Pesos uruguayos', label: 'pesos uruguayos' }
}

function unitName(currency: string): { plural: string; label: string } {
  return UNIT_NAMES[currency] ?? { plural: currency, label: currency }
}

function readSelection(): string[] {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null') as unknown
    if (Array.isArray(parsed) && parsed.every((item) => typeof item === 'string')) return parsed
  } catch {
    // preferencia de este dispositivo
  }
  return DEFAULT_SELECTION
}

function parseAmount(raw: string): number {
  const value = Number(raw.replace(/\./g, '').replace(',', '.'))
  return Number.isFinite(value) && value > 0 ? value : 0
}

type Direction = 'usdToArs' | 'arsToUsd'

function ConverterDialog({
  quote,
  onClose
}: {
  quote: CurrencyQuote
  onClose: () => void
}): React.JSX.Element {
  const [direction, setDirection] = useState<Direction>('usdToArs')
  const [amountText, setAmountText] = useState('10')
  const amount = parseAmount(amountText)
  // Vendés dólares al precio de compra; comprás dólares al precio de venta.
  const rate = direction === 'usdToArs' ? quote.compra : quote.venta
  const result = direction === 'usdToArs' ? amount * rate : amount / rate

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs" aria-labelledby="dollar-calc-title">
      <DialogHeader id="dollar-calc-title" onClose={onClose}>
        <Typography component="span" sx={{ fontFamily: organicTypography.titleFontFamily }}>
          {quote.label}
        </Typography>
      </DialogHeader>
      <DialogContent>
        <Stack spacing={2}>
          <ToggleButtonGroup
            exclusive
            fullWidth
            size="small"
            value={direction}
            onChange={(_, next: Direction | null) => next && setDirection(next)}
          >
            <ToggleButton value="usdToArs">{unitName(quote.currency).plural} a pesos</ToggleButton>
            <ToggleButton value="arsToUsd">Pesos a {unitName(quote.currency).label}</ToggleButton>
          </ToggleButtonGroup>
          <NumberField
            label={direction === 'usdToArs' ? unitName(quote.currency).plural : 'Pesos'}
            value={amountText}
            onChange={(event) => setAmountText(event.target.value)}
            autoFocus
          />
          <Box>
            <Typography variant="body2" color="text.secondary">
              {direction === 'usdToArs' ? 'Son' : 'Comprás'}
            </Typography>
            <Typography
              sx={{
                fontFamily: organicTypography.titleFontFamily,
                fontSize: '1.75rem',
                color: organicColors.orange.dark
              }}
            >
              {direction === 'usdToArs' ? formatCurrency(result) : formatCurrency(result, 'USD')}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              A {formatCurrency(rate)} ({direction === 'usdToArs' ? 'compra' : 'venta'}).
            </Typography>
          </Box>
        </Stack>
      </DialogContent>
    </Dialog>
  )
}

function SettingsDialog({
  quotes,
  selection,
  onChange,
  onClose
}: {
  quotes: CurrencyQuote[]
  selection: string[]
  onChange: (next: string[]) => void
  onClose: () => void
}): React.JSX.Element {
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs" aria-labelledby="dollar-settings-title">
      <DialogHeader id="dollar-settings-title" onClose={onClose}>
        <Typography component="span" sx={{ fontFamily: organicTypography.titleFontFamily }}>
          Qué monedas ver
        </Typography>
      </DialogHeader>
      <DialogContent>
        <Stack>
          {quotes.map((quote) => (
            <FormControlLabel
              key={quote.id}
              control={
                <Checkbox
                  checked={selection.includes(quote.id)}
                  onChange={(event) =>
                    onChange(
                      event.target.checked
                        ? [...selection, quote.id]
                        : selection.filter((id) => id !== quote.id)
                    )
                  }
                />
              }
              label={quote.label}
            />
          ))}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Listo</Button>
      </DialogActions>
    </Dialog>
  )
}

export function CurrenciesPage(): React.JSX.Element {
  const { quotes, isLoading, hasError, refresh } = useCurrencyQuotes()
  const [selection, setSelection] = useState<string[]>(readSelection)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [converting, setConverting] = useState<CurrencyQuote | null>(null)

  const updateSelection = (next: string[]): void => {
    setSelection(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // preferencia de este dispositivo
    }
  }

  const visible = quotes.filter((quote) => selection.includes(quote.id))

  return (
    <Box
      component="section"
      aria-label="Monedas"
      sx={{
        maxWidth: 1100,
        p: { xs: 2.5, sm: 3 },
        border: `2px solid ${organicColors.neutral.border}`,
        backgroundColor: organicColors.surface
      }}
    >
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
        <Typography
          component="h2"
          sx={{ fontFamily: organicTypography.titleFontFamily, fontSize: '1.375rem' }}
        >
          Monedas
        </Typography>
        <Stack direction="row">
          <IconButton aria-label="Actualizar cotizaciones" onClick={refresh}>
            <RefreshIcon />
          </IconButton>
          <IconButton aria-label="Elegir qué monedas ver" onClick={() => setSettingsOpen(true)}>
            <SettingsIcon />
          </IconButton>
        </Stack>
      </Stack>

      {isLoading && quotes.length === 0 && (
        <Typography color="text.secondary">Consultando cotizaciones…</Typography>
      )}
      {hasError && (
        <Typography color="error">
          No se pudo consultar las cotizaciones. Probá actualizar en un rato.
        </Typography>
      )}
      {!isLoading && !hasError && visible.length === 0 && (
        <Typography color="text.secondary">
          No elegiste ninguna moneda. Tocá la ruedita para elegir cuáles ver.
        </Typography>
      )}

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' },
          gap: 2
        }}
      >
        {visible.map((quote) => (
          <ButtonBase
            key={quote.id}
            onClick={() => setConverting(quote)}
            aria-label={`Calculadora de ${quote.label}`}
            sx={{
              display: 'block',
              textAlign: 'left',
              p: 2,
              border: `2px solid ${organicColors.neutral.border}`,
              '&:hover': { borderColor: organicColors.ink.main }
            }}
          >
            <Typography sx={{ fontWeight: 800 }}>{quote.label}</Typography>
            <Typography
              sx={{
                fontFamily: organicTypography.titleFontFamily,
                fontSize: '1.75rem',
                color: organicColors.orange.dark
              }}
            >
              {formatCurrency(quote.venta)}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Compra {formatCurrency(quote.compra)} · Venta {formatCurrency(quote.venta)}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Tocá para calcular
            </Typography>
          </ButtonBase>
        ))}
      </Box>

      {settingsOpen && (
        <SettingsDialog
          quotes={quotes}
          selection={selection}
          onChange={updateSelection}
          onClose={() => setSettingsOpen(false)}
        />
      )}
      {converting && <ConverterDialog quote={converting} onClose={() => setConverting(null)} />}
    </Box>
  )
}
