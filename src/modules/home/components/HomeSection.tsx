import { Box, Link as MuiLink, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'
import { organicColors, organicTypography } from '@/theme/tokens'

type HomeSectionProps = {
  id: string
  title: string
  aside?: React.ReactNode
  linkTo?: string
  linkLabel?: string
  children: React.ReactNode
  footer?: React.ReactNode
}

/** Panel blanco con borde de 2px y cabecera separada por una regla fuerte. */
export function HomeSection({
  id,
  title,
  aside,
  linkTo,
  linkLabel,
  children,
  footer
}: HomeSectionProps): React.JSX.Element {
  return (
    <Box
      component="section"
      aria-labelledby={id}
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: organicColors.surface,
        border: `2px solid ${organicColors.neutral.border}`
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.5,
          px: { xs: 2, sm: 3 },
          py: 2.25,
          borderBottom: `2px solid ${organicColors.neutral.border}`
        }}
      >
        <Typography
          id={id}
          component="h2"
          sx={{
            fontFamily: organicTypography.titleFontFamily,
            fontSize: { xs: '1.25rem', sm: '1.375rem' },
            letterSpacing: '-0.02em',
            color: organicColors.ink.main
          }}
        >
          {title}
        </Typography>
        {aside}
        {linkTo && linkLabel && (
          <MuiLink component={RouterLink} to={linkTo} sx={{ fontSize: '0.875rem', whiteSpace: 'nowrap' }}>
            {linkLabel}
          </MuiLink>
        )}
      </Box>
      <Box sx={{ flexGrow: 1 }}>{children}</Box>
      {footer}
    </Box>
  )
}
