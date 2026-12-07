import { FontSizeLevel } from './FontScale/typings/enums'

/**
 * Paleta "Dinero" (rediseño 2026). Se mantienen los nombres históricos de las claves
 * (orange, sage, brown…) para que todas las pantallas tomen la nueva UI sin tocar su código:
 *   - orange → tinta / pendiente / gasto (neutro oscuro)
 *   - sage   → verde de marca / ingreso / "a favor"
 *   - brown  → tinta profunda (botones fuertes, cuentas bancarias)
 * Los colores nuevos de marca viven en `brand` e `ink`.
 */
export const organicColors = {
  background: '#f3f4f2',
  surface: '#ffffff',
  brand: {
    // main con texto blanco ≥ 4.5:1 (WCAG AA)
    main: '#0b7d3c',
    bright: '#12a150',
    dark: '#08522a',
    deep: '#05351b',
    line: '#9bdcb2',
    light: '#cdeed9',
    tint: '#eaf7ef'
  },
  ink: {
    main: '#1a1f1b',
    soft: '#4b524d',
    muted: '#5d655f',
    faint: '#a9b0aa'
  },
  orange: {
    main: '#2b322d',
    dark: '#1a1f1b',
    tint: '#eff1ef'
  },
  sage: {
    main: '#0b7d3c',
    dark: '#08522a',
    tint: '#eaf7ef'
  },
  brown: {
    main: '#2b322d',
    dark: '#1a1f1b',
    tint: '#eff1ef'
  },
  blue: {
    main: '#2f6b8f',
    dark: '#1d4a66',
    tint: '#e8f1f6'
  },
  income: {
    main: '#08522a',
    border: '#cdeed9',
    iconBg: '#cdeed9',
    tint: '#eaf7ef'
  },
  paid: {
    main: '#0a6e36',
    border: '#9bdcb2',
    tint: '#d5efdd'
  },
  overdue: {
    main: '#b3260c',
    border: '#e2553a',
    tint: '#fdebe6'
  },
  neutral: {
    textSecondary: '#5d655f',
    border: '#dfe3df'
  },
  violet: {
    main: '#6a4a8a',
    dark: '#4a2f66',
    tint: '#f2e9f7',
    border: '#d9c4e8'
  },
  weakYellow: 'rgba(240, 212, 146, 0.85)',
  weakYellowMuted: 'rgba(240, 212, 146, 0.55)'
} as const

/** Paneles oscuros (sidebar, cabeceras de Calendario y Cuentas): verde profundo plano. */
export const sidebarColors = {
  gradient: '#05351b',
  patternOpacity: 0,
  onDark: '#ffffff'
} as const

export const headerColors = {
  gradient: '#ffffff',
  patternOpacity: 0
} as const

export const organicTypography = {
  /** "Gastito Display" = Archivo 800 sin importar el peso pedido (ver theme/displayFont.ts). */
  titleFontFamily: '"Gastito Display", "Archivo", system-ui, sans-serif',
  bodyFontFamily: '"Archivo", system-ui, sans-serif'
} as const

export const organicShape = {
  containerRadius: 0,
  /** Sin esquinas redondeadas: botones y chips también son rectos. */
  pillRadius: 0,
  minTouchTargetHeight: 48
} as const

export const organicFontScaleLevels: Record<FontSizeLevel, number> = {
  [FontSizeLevel.XSMALL]: 0.8,
  [FontSizeLevel.SMALL]: 0.9,
  [FontSizeLevel.NORMAL]: 1,
  [FontSizeLevel.LARGE]: 1.15,
  [FontSizeLevel.XLARGE]: 1.3
}

export const organicLayout = {
  sidebarWidth: 260,
  sidebarWidthCollapsed: 88,
  /** En mobile el drawer deja ver una franja del fondo para que se entienda cómo cerrarlo. */
  sidebarMobileMaxWidth: '85vw',
  /** Márgenes seguros de iOS (notch / home indicator); valen 0 donde no aplican. */
  safeArea: {
    top: 'env(safe-area-inset-top, 0px)',
    right: 'env(safe-area-inset-right, 0px)',
    bottom: 'env(safe-area-inset-bottom, 0px)',
    left: 'env(safe-area-inset-left, 0px)'
  }
} as const
