import { AppBar, Box, IconButton, Toolbar, Typography } from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import MenuIcon from '@mui/icons-material/Menu'
import { useNavigate } from 'react-router-dom'
import { headerColors, organicColors, organicLayout, organicTypography } from '@/theme/tokens'
import { useT } from '@/i18n'
import { NotificationsBell } from '@/components/shared/NotificationsBell'
import { SyncStatusIndicator } from '@/components/shared/SyncStatusIndicator'
import { useResponsive } from '@/hooks/shared/useResponsive'
import movementLogo from '@/assets/images/movement_logo.png'
import { useTodayLabel } from './useTodayLabel'
import { useScreenTitle } from './useScreenTitle'
import type { AppHeaderProps } from './typings/props'

const SQUARE_BUTTON = {
  color: organicColors.ink.main,
  border: `2px solid ${organicColors.neutral.border}`,
  width: 44,
  height: 44,
  minWidth: 44,
  minHeight: 44,
  '&:hover': {
    backgroundColor: organicColors.brand.tint,
    borderColor: organicColors.brand.line
  }
} as const

export function AppHeader({ onOpenQuickAdd, navigation }: AppHeaderProps): React.JSX.Element {
  const t = useT()
  const todayLabel = useTodayLabel()
  const { title, parentPath } = useScreenTitle()
  const navigate = useNavigate()
  const { isPhone } = useResponsive()

  return (
    <AppBar
      position="sticky"
      component="header"
      elevation={0}
      sx={{
        position: 'relative',
        background: headerColors.gradient,
        color: organicColors.ink.main,
        borderBottom: `2px solid ${organicColors.neutral.border}`,
        paddingTop: organicLayout.safeArea.top,
        paddingRight: organicLayout.safeArea.right
      }}
    >
      <Toolbar
        sx={{ gap: { xs: 1, sm: 1.5 }, px: { xs: 1.5, sm: 3, md: 4 }, minHeight: { xs: 64, sm: 80 } }}
      >
        {navigation && (
          <IconButton
            aria-label={t('layout.openMenu')}
            aria-controls={navigation.controlsId}
            aria-expanded={navigation.isOpen}
            aria-haspopup="true"
            onClick={navigation.onOpen}
            sx={SQUARE_BUTTON}
          >
            <MenuIcon />
          </IconButton>
        )}
        {parentPath && (
          <IconButton aria-label={t('layout.back')} onClick={() => navigate(parentPath)} sx={SQUARE_BUTTON}>
            <ArrowBackIcon />
          </IconButton>
        )}
        <Box flexGrow={1} minWidth={0} sx={{ pl: { xs: 0.5, sm: 0 } }}>
          {/* La fecha es secundaria: en teléfonos se oculta para dejarle lugar al título. */}
          <Typography
            noWrap
            sx={{
              display: { xs: 'none', sm: 'block' },
              fontSize: '0.8125rem',
              fontWeight: 600,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: organicColors.neutral.textSecondary
            }}
          >
            {todayLabel}
          </Typography>
          <Typography
            component="h1"
            noWrap
            title={title}
            sx={{
              fontFamily: organicTypography.titleFontFamily,
              fontSize: { xs: '1.25rem', sm: '1.75rem' },
              letterSpacing: '-0.02em',
              lineHeight: 1.15,
              color: organicColors.ink.main
            }}
          >
            {title}
          </Typography>
        </Box>
        <SyncStatusIndicator compact={isPhone} />
        <NotificationsBell />
        <Box
          aria-hidden="true"
          sx={{ display: { xs: 'none', sm: 'block' }, width: 2, height: 34, flexShrink: 0, backgroundColor: organicColors.neutral.border }}
        />
        <IconButton
          aria-label={t('layout.newMovement')}
          title={t('layout.newMovement')}
          onClick={onOpenQuickAdd}
          sx={{
            width: 48,
            height: 48,
            p: 0,
            flexShrink: 0,
            overflow: 'hidden',
            borderRadius: '50%',
            '&:hover': { filter: 'brightness(1.08)' }
          }}
        >
          <Box
            component="img"
            src={movementLogo}
            alt=""
            sx={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scale(1.2)', display: 'block' }}
          />
        </IconButton>
      </Toolbar>
    </AppBar>
  )
}
