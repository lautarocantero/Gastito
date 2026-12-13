import HomeIcon from '@mui/icons-material/Home'
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth'
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong'
import AccountBalanceIcon from '@mui/icons-material/AccountBalance'
import TrendingUpIcon from '@mui/icons-material/TrendingUp'
import SavingsIcon from '@mui/icons-material/Savings'
import RequestQuoteIcon from '@mui/icons-material/RequestQuote'
import BarChartIcon from '@mui/icons-material/BarChart'
import CurrencyExchangeIcon from '@mui/icons-material/CurrencyExchange'
import SettingsIcon from '@mui/icons-material/Settings'
import { ROUTES } from '@/router/routes'
import { useMemo } from 'react'
import { useT } from '@/i18n'
import type { SidebarItem } from './typings/types'

/** Opciones va al final de la lista principal (debajo de Informes). */
const SIDEBAR_ITEMS: Array<Omit<SidebarItem, 'label'> & { labelKey: string }> = [
  { labelKey: 'nav.home', path: ROUTES.HOME, icon: HomeIcon },
  { labelKey: 'nav.calendar', path: ROUTES.CALENDAR, icon: CalendarMonthIcon },
  { labelKey: 'nav.payments', path: ROUTES.PAYMENTS, icon: ReceiptLongIcon },
  { labelKey: 'nav.accounts', path: ROUTES.ACCOUNTS, icon: AccountBalanceIcon },
  { labelKey: 'nav.projection', path: ROUTES.PROJECTION, icon: TrendingUpIcon },
  { labelKey: 'nav.savings', path: ROUTES.SAVINGS, icon: SavingsIcon },
  { labelKey: 'nav.debts', path: ROUTES.DEBTS, icon: RequestQuoteIcon },
  { labelKey: 'nav.reports', path: ROUTES.REPORTS, icon: BarChartIcon },
  { labelKey: 'nav.currencies', path: ROUTES.CURRENCIES, icon: CurrencyExchangeIcon },
  { labelKey: 'nav.settings', path: ROUTES.SETTINGS, icon: SettingsIcon }
]

export function useSidebarItems(): SidebarItem[] {
  const t = useT()
  return useMemo(
    () => SIDEBAR_ITEMS.map(({ labelKey, ...item }) => ({ ...item, label: t(labelKey) })),
    [t]
  )
}
