import { useMemo } from 'react'
import { useAppSelector } from '@/store/hooks'
import { selectAllAccounts } from '@/store/accounts/accountsSelectors'
import { selectAllMembers } from '@/store/household/householdSelectors'
import { computeCreditCardAvailable } from '@/utils/domain/computeCreditCardAvailable'
import { resolveOwnerLabel } from '@/utils/domain/resolveOwnerLabel'
import { resolveAccountTypeLabel } from '@/utils/domain/resolveAccountTypeLabel'
import { useI18n } from '@/i18n'
import { useTotalAvailable } from '@/hooks/shared/useTotalAvailable'
import type { AccountsData } from './typings/types'

export function useAccountsData(): AccountsData {
  const accounts = useAppSelector(selectAllAccounts)
  const { total: totalAvailable, usdBalance, usdRate } = useTotalAvailable()
  const members = useAppSelector(selectAllMembers)
  // Las etiquetas (dueño, tipo) se traducen con el idioma activo: se recalculan al cambiarlo.
  const { locale } = useI18n()

  return useMemo(() => {
    const accountViews = accounts
      .map((account, index) => ({
        ...account,
        ownerLabel: resolveOwnerLabel(account.ownerType, account.ownerId, members),
        typeLabel: resolveAccountTypeLabel(account.type),
        sourceAccountName: account.sourceAccountId
          ? accounts.find((candidate) => candidate.id === account.sourceAccountId)?.name
          : undefined,
        sortOrder: account.sortOrder ?? index
      }))
      .sort((a, b) => a.sortOrder - b.sortOrder)

    return {
      totalAvailable,
      usdBalance,
      usdRate,
      totalCreditAvailable: computeCreditCardAvailable(accounts),
      accountViews
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accounts, totalAvailable, usdBalance, usdRate, members, locale])
}
