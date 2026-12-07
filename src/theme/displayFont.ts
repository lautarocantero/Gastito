import archivo800Latin from '@fontsource/archivo/files/archivo-latin-800-normal.woff2'
import archivo800LatinExt from '@fontsource/archivo/files/archivo-latin-ext-800-normal.woff2'

/**
 * Registra "Gastito Display": Archivo 800 para cualquier peso pedido. Así los títulos que
 * todavía piden fontWeight 400 (herencia de Caprasimo) salen igual en negrita display.
 */
const FAMILY = 'Gastito Display'

function register(url: string, unicodeRange: string): void {
  if (typeof document === 'undefined' || !('fonts' in document)) return
  const face = new FontFace(FAMILY, `url(${url}) format('woff2')`, {
    weight: '100 900',
    style: 'normal',
    display: 'swap',
    unicodeRange
  })
  document.fonts.add(face)
  void face.load().catch(() => undefined)
}

register(
  archivo800Latin,
  'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD'
)
register(
  archivo800LatinExt,
  'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF'
)
