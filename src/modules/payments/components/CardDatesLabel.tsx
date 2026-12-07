import { Typography } from '@mui/material'
import { formatDayMonth } from '@/utils/formatting/formatDate'
import { useT } from '@/i18n'
import type { CardDates } from '@/utils/domain/resolveCardDates'

function shortDate(isoDate: string): string {
  const { day, month } = formatDayMonth(isoDate)
  return `${day} ${month}`
}

/** "Cierre 10 dic / Vence 17 dic" + "Compra 3 dic". */
export function CardDatesLabel({
  cardDates,
  color
}: {
  cardDates: CardDates
  color?: string
}): React.JSX.Element {
  const t = useT()
  return (
    <>
      <Typography variant="body2" component="span" display="block" sx={{ color }}>
        {t('payments.date.closing')} {shortDate(cardDates.closingDate)} / {t('payments.date.due')}{' '}
        {shortDate(cardDates.cardDueDate)}
      </Typography>
      <Typography variant="caption" component="span" display="block" sx={{ color: color ?? 'text.secondary' }}>
        {t('payments.date.bought')} {shortDate(cardDates.boughtDate)}
      </Typography>
    </>
  )
}
