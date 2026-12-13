import { useState } from 'react'
import { Box, Drawer, IconButton, List, ListItem, Typography } from '@mui/material'
import MenuOpenIcon from '@mui/icons-material/MenuOpen'
import MenuIcon from '@mui/icons-material/Menu'
import CloseIcon from '@mui/icons-material/Close'
import { NavLink } from 'react-router-dom'
import { ROUTES } from '@/router/routes'
import { sidebarColors, organicLayout, organicTypography } from '@/theme/tokens'
import { useT } from '@/i18n'
import { useAppSelector } from '@/store/hooks'
import { selectIsDemoMode } from '@/store/vault/vaultSelectors'
import { DemoModeExitButton } from '@/components/shared/DemoModeExitButton'
import { LogoutButton } from '@/components/shared/LogoutButton'
import { LockButton } from '@/components/shared/LockButton'
import { SidebarItem } from './SidebarItem'
import { useSidebarItems } from './useSidebarItems'
import type { SidebarProps } from './typings/props'

const RULE = '2px solid rgba(255,255,255,0.12)'

export function Sidebar({
  id,
  isMobile,
  mobileOpen,
  onMobileClose
}: SidebarProps): React.JSX.Element {
  const t = useT()
  const items = useSidebarItems()
  const isDemoMode = useAppSelector(selectIsDemoMode)
  const [collapsedPreference, setCollapsed] = useState(false)

  // En mobile el drawer siempre se muestra completo: colapsarlo no tiene sentido ahí.
  const collapsed = !isMobile && collapsedPreference
  const width = collapsed ? organicLayout.sidebarWidthCollapsed : organicLayout.sidebarWidth
  const expandOnNavigate = (): void => setCollapsed(false)
  const handleNavigate = isMobile ? onMobileClose : collapsed ? expandOnNavigate : undefined
  const toggleLabel = isMobile
    ? t('layout.closeMenu')
    : collapsed
      ? t('layout.showPanel')
      : t('layout.hidePanel')
  const ToggleIcon = isMobile ? CloseIcon : collapsed ? MenuIcon : MenuOpenIcon

  return (
    <Drawer
      variant={isMobile ? 'temporary' : 'permanent'}
      open={isMobile ? mobileOpen : true}
      onClose={onMobileClose}
      ModalProps={{ keepMounted: true }}
      sx={{
        width: isMobile ? undefined : width,
        flexShrink: 0,
        height: isMobile ? undefined : '100%',
        transition: (theme) => theme.transitions.create('width'),
        '& .MuiDrawer-paper': {
          position: isMobile ? 'fixed' : 'relative',
          width: isMobile
            ? `min(${organicLayout.sidebarWidth}px, ${organicLayout.sidebarMobileMaxWidth})`
            : width,
          height: '100%',
          overflowX: 'hidden',
          overflowY: 'auto',
          boxSizing: 'border-box',
          border: 'none',
          background: sidebarColors.gradient,
          color: sidebarColors.onDark,
          paddingTop: organicLayout.safeArea.top,
          paddingBottom: organicLayout.safeArea.bottom,
          paddingLeft: organicLayout.safeArea.left,
          transition: (theme) => theme.transitions.create('width')
        }
      }}
    >
      <Box
        component="nav"
        id={id}
        aria-label={t('layout.mainNavigation')}
        sx={{ position: 'relative', display: 'flex', flexDirection: 'column', flexGrow: 1 }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: collapsed ? 'center' : 'space-between',
            flexDirection: collapsed ? 'column' : 'row',
            gap: 1,
            px: collapsed ? 1 : 2.5,
            py: 2.5,
            borderBottom: RULE
          }}
        >
          <Box
            component={NavLink}
            to={ROUTES.HOME}
            title={t('common.appName')}
            onClick={isMobile ? onMobileClose : undefined}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.25,
              minHeight: 44,
              textDecoration: 'none',
              color: sidebarColors.onDark
            }}
          >
            <Typography
              sx={{
                fontFamily: organicTypography.titleFontFamily,
                fontSize: collapsed ? '0.875rem' : '1.75rem',
                letterSpacing: '-0.03em',
                lineHeight: 1,
                color: sidebarColors.onDark,
                whiteSpace: 'nowrap'
              }}
            >
              Gastito
            </Typography>
          </Box>
          <IconButton
            aria-label={toggleLabel}
            title={toggleLabel}
            onClick={isMobile ? onMobileClose : (): void => setCollapsed((prev) => !prev)}
            sx={{
              width: 40,
              height: 40,
              minWidth: 40,
              minHeight: 40,
              color: 'rgba(255,255,255,0.75)',
              '&:hover': { backgroundColor: 'rgba(255,255,255,0.08)', color: '#ffffff' }
            }}
          >
            <ToggleIcon fontSize="small" />
          </IconButton>
        </Box>

        <List sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: 0.25, py: 1.5 }}>
          {items.map((item) => (
            <SidebarItem
              key={item.path}
              item={item}
              collapsed={collapsed}
              onNavigate={handleNavigate}
            />
          ))}
        </List>

        <Box sx={{ px: collapsed ? 1.25 : 2, pb: 2.25, pt: 2, borderTop: RULE }}>
          <List disablePadding sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            {isDemoMode && (
              <ListItem disablePadding>
                <DemoModeExitButton collapsed={collapsed} />
              </ListItem>
            )}
            {!isDemoMode && (
              <ListItem disablePadding>
                <LockButton collapsed={collapsed} />
              </ListItem>
            )}
            <ListItem disablePadding>
              <LogoutButton collapsed={collapsed} />
            </ListItem>
          </List>
          {!collapsed && (
            <Typography
              sx={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.45)', mt: 1.5, px: 0.5 }}
            >
              v{__APP_VERSION__}
            </Typography>
          )}
        </Box>
      </Box>
    </Drawer>
  )
}
