import { Box } from '@mui/material'
import { organicColors } from '@/theme/tokens'
import type { BalanceChartProps } from '../typings/props'

const W = 600
const H = 200

/** Curva suave (Catmull-Rom → Bézier) a partir de puntos ya escalados. */
function smoothPath(points: Array<[number, number]>): string {
  if (points.length === 0) return ''
  if (points.length === 1) return `M${points[0][0]},${points[0][1]}`
  let d = `M${points[0][0].toFixed(1)},${points[0][1].toFixed(1)}`
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[i + 2] ?? p2
    const c1x = p1[0] + (p2[0] - p0[0]) / 6
    const c1y = p1[1] + (p2[1] - p0[1]) / 6
    const c2x = p2[0] - (p3[0] - p1[0]) / 6
    const c2y = p2[1] - (p3[1] - p1[1]) / 6
    d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`
  }
  return d
}

const compact = new Intl.NumberFormat('es-AR', { notation: 'compact', maximumFractionDigits: 1 })

export function BalanceChart({
  series,
  todayDay,
  daysInMonth,
  hidden
}: BalanceChartProps): React.JSX.Element | null {
  if (series.length === 0) return null

  const values = series.map((point) => point.balance)
  const rawMin = Math.min(...values, 0)
  const rawMax = Math.max(...values)
  const pad = (rawMax - rawMin) * 0.12 || 1
  const min = rawMin < 0 ? rawMin - pad : Math.max(0, rawMin - pad)
  const max = rawMax + pad

  const x = (day: number): number => ((day - 1) / Math.max(1, daysInMonth - 1)) * W
  const y = (value: number): number => H - 6 - ((value - min) / (max - min)) * (H - 12)

  const real = series.filter((point) => !point.projected).map((p) => [x(p.day), y(p.balance)] as [number, number])
  const todayPoint = real[real.length - 1]
  const projected = [
    ...(todayPoint ? [todayPoint] : []),
    ...series.filter((point) => point.projected).map((p) => [x(p.day), y(p.balance)] as [number, number])
  ]
  const endPoint = projected[projected.length - 1]

  const realPath = smoothPath(real)
  const projPath = projected.length > 1 ? smoothPath(projected) : ''
  const todayX = x(todayDay)
  const gridValues = [max - (max - min) * 0.15, (max + min) / 2, min + (max - min) * 0.15]

  const dot = (point: [number, number], fill: string): React.JSX.Element => (
    <Box
      aria-hidden="true"
      sx={{
        position: 'absolute',
        left: `${(point[0] / W) * 100}%`,
        top: `${(point[1] / H) * 100}%`,
        width: 14,
        height: 14,
        ml: '-7px',
        mt: '-7px',
        borderRadius: '50%',
        backgroundColor: fill,
        border: `3px solid ${organicColors.brand.line}`
      }}
    />
  )

  const xLabels: Array<{ day: number; label: string; shift: string; strong?: boolean }> = [
    { day: 1, label: '1', shift: '0%' },
    { day: todayDay, label: 'Hoy', shift: '-50%', strong: true },
    { day: daysInMonth, label: String(daysInMonth), shift: '-100%' }
  ]

  return (
    <Box>
      <Box sx={{ position: 'relative', height: { xs: 140, sm: 180 } }}>
        <Box
          component="svg"
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          role="img"
          aria-label="Evolución del saldo disponible en el mes, con la proyección hasta fin de mes"
          sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible' }}
        >
          {gridValues.map((value) => (
            <line
              key={value}
              x1={0}
              x2={W}
              y1={y(value)}
              y2={y(value)}
              stroke="rgba(255,255,255,0.12)"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {projPath && (
            <path
              d={`${projPath} L${endPoint[0]},${H} L${todayX},${H} Z`}
              fill={organicColors.brand.bright}
              fillOpacity={0.08}
            />
          )}
          {realPath && todayPoint && (
            <path
              d={`${realPath} L${todayPoint[0]},${H} L0,${H} Z`}
              fill={organicColors.brand.bright}
              fillOpacity={0.22}
            />
          )}
          <line
            x1={todayX}
            x2={todayX}
            y1={0}
            y2={H}
            stroke="rgba(255,255,255,0.35)"
            strokeDasharray="3 3"
            vectorEffect="non-scaling-stroke"
          />
          {projPath && (
            <path
              d={projPath}
              fill="none"
              stroke={organicColors.brand.line}
              strokeOpacity={0.75}
              strokeWidth={2.5}
              strokeDasharray="6 6"
              vectorEffect="non-scaling-stroke"
            />
          )}
          <path
            d={realPath}
            fill="none"
            stroke={organicColors.brand.line}
            strokeWidth={3.5}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </Box>
        {!hidden &&
          gridValues.map((value) => (
            <Box
              key={value}
              component="span"
              sx={{
                position: 'absolute',
                right: 0,
                top: `${(y(value) / H) * 100}%`,
                transform: 'translateY(-120%)',
                fontSize: '0.6875rem',
                color: '#a9c4b2'
              }}
            >
              ${compact.format(value)}
            </Box>
          ))}
        {todayPoint && dot(todayPoint, '#ffffff')}
        {endPoint && endPoint !== todayPoint && dot(endPoint, organicColors.brand.deep)}
      </Box>
      <Box sx={{ position: 'relative', height: 26, fontSize: '0.75rem', color: '#a9c4b2' }}>
        {xLabels.map((item) => (
          <Box
            key={item.label}
            component="span"
            sx={{
              position: 'absolute',
              top: 8,
              left: `${(x(item.day) / W) * 100}%`,
              transform: `translateX(${item.shift})`,
              whiteSpace: 'nowrap',
              color: item.strong ? '#ffffff' : undefined,
              fontWeight: item.strong ? 700 : undefined
            }}
          >
            {item.label}
          </Box>
        ))}
      </Box>
    </Box>
  )
}
