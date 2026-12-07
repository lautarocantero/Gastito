import { Button } from '@mui/material'
import type { ButtonProps } from '@mui/material'
import { organicColors } from '@/theme/tokens'

/** Botón de acción fuerte: verde de marca plano, esquinas rectas, etiqueta alineada a la izquierda. */
export function LeafButton({ sx, ...props }: ButtonProps): React.JSX.Element {
  return (
    <Button
      variant="contained"
      {...props}
      sx={{
        borderRadius: 0,
        backgroundColor: organicColors.brand.main,
        color: '#ffffff',
        '&:hover': { backgroundColor: organicColors.brand.dark },
        '&:active': { backgroundColor: organicColors.brand.deep },
        '&.Mui-disabled': {
          backgroundColor: organicColors.brand.main,
          opacity: 0.45,
          color: '#ffffff'
        },
        ...sx
      }}
    />
  )
}
