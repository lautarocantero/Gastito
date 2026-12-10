import { Box } from '@mui/material'
import Grid from '@mui/material/Grid2'
import { ROUTES } from '@/router/routes'
import { HeroBalanceCard } from './components/HeroBalanceCard'
import { MonthStatusCards } from './components/MonthStatusCards'
import { HomeStatsRow } from './components/HomeStatsRow'
import { HomeSection } from './components/HomeSection'
import { HomeDebtsCard } from './components/HomeDebtsCard'
import { UpcomingPaymentsList } from './components/UpcomingPaymentsList'
import { RecentMovementsList } from './components/RecentMovementsList'
import { useHomeData } from './useHomeData'

const GAP = { xs: 2, md: 3 }

export function HomePage(): React.JSX.Element {
  const data = useHomeData()

  return (
    <Box
      component="section"
      aria-label="Resumen de hoy"
      sx={{ display: 'flex', flexDirection: 'column', gap: GAP, maxWidth: 1440 }}
    >
      <Grid container spacing={GAP} sx={{ alignItems: 'stretch' }}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <HeroBalanceCard
            totalAvailable={data.totalAvailable}
            usdBalance={data.usdBalance}
            usdRate={data.usdRate}
            accounts={data.accounts}
            balanceSeries={data.balanceSeries}
            todayDay={data.todayDay}
            daysInMonth={data.daysInMonth}
            projectedEndBalance={data.projectedEndBalance}
          />
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <MonthStatusCards
            pendingTotal={data.pendingTotal}
            pendingCount={data.pendingCount}
            remainingAfterPayments={data.remainingAfterPayments}
          />
        </Grid>
      </Grid>

      <HomeStatsRow
        monthIncome={data.monthIncome}
        monthExpense={data.monthExpense}
        totalSaved={data.totalSaved}
        totalDebt={data.totalDebt}
      />

      <Grid container spacing={GAP} sx={{ alignItems: 'stretch' }}>
        <Grid size={{ xs: 12, md: 6 }}>
          <HomeSection
            id="upcoming-payments-title"
            title="Lo más urgente"
            linkTo={ROUTES.CALENDAR}
            linkLabel="Ver calendario"
          >
            <UpcomingPaymentsList
              payments={data.upcomingPayments}
              extraCount={data.upcomingExtraCount}
              extraTotal={data.upcomingExtraTotal}
            />
          </HomeSection>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <HomeSection
            id="recent-movements-title"
            title="Lo último que pasó"
            linkTo={ROUTES.CALENDAR}
            linkLabel="Ver todos"
          >
            <RecentMovementsList movements={data.recentMovements} />
          </HomeSection>
        </Grid>
      </Grid>

      <HomeDebtsCard debts={data.debts} totalDebt={data.totalDebt} />
    </Box>
  )
}
