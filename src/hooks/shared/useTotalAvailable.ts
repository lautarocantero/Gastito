import { useMemo } from 'react'
import { useAppSelector } from '@/store/hooks'
import { selectAllAccounts } from '@/store/accounts/accountsSelectors'
import { computeAvailableBalance, computeUsdBalance } from '@/utils/domain/computeAvailableBalance'
import { useCryptoDollarRate } from './useCryptoDollarRate'

export type TotalAvailable = {
  /** Pesos + dólares convertidos al dólar cripto (solo pesos si no hay cotización). */
  total: number
  usdBalance: number
  usdRate: number | null
}

export function useTotalAvailable(): TotalAvailable {
  const accounts = useAppSelector(selectAllAccounts)
  const usdRate = useCryptoDollarRate()

  return useMemo(() => {
    const usdBalance = computeUsdBalance(accounts)
    const pesos = computeAvailableBalance(accounts)
    return { total: pesos + (usdRate ? usdBalance * usdRate : 0), usdBalance, usdRate }
  }, [accounts, usdRate])
}
