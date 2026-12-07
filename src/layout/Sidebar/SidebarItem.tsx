import { ListItem, ListItemButton, ListItemIcon, ListItemText } from '@mui/material'
import { NavLink } from 'react-router-dom'
import { organicColors, sidebarColors } from '@/theme/tokens'
import type { SidebarItemProps } from './typings/props'

export function SidebarItem({
  item,
  collapsed = false,
  onNavigate
}: SidebarItemProps): React.JSX.Element {
  const Icon = item.icon

  const button = (
    <ListItemButton
      component={NavLink}
      to={item.path}
      end={item.path === '/'}
      onClick={onNavigate}
      sx={{
        borderRadius: 0,
        minHeight: collapsed ? 64 : 48,
        flexDirection: collapsed ? 'column' : 'row',
        gap: collapsed ? 0.5 : 0,
        justifyContent: collapsed ? 'center' : 'flex-start',
        px: collapsed ? 0.5 : 2.5,
        borderLeft: '4px solid transparent',
        color: 'rgba(255,255,255,0.82)',
        fontWeight: 600,
        '&:hover': { backgroundColor: 'rgba(255,255,255,0.08)', color: sidebarColors.onDark },
        '&.active': {
          backgroundColor: 'rgba(255,255,255,0.10)',
          borderLeftColor: organicColors.brand.bright,
          color: sidebarColors.onDark,
          '& .MuiListItemIcon-root': { color: organicColors.brand.line },
          '& .MuiListItemText-primary': { fontWeight: 800 }
        }
      }}
    >
      <ListItemIcon
        sx={{ minWidth: collapsed ? 0 : 40, justifyContent: collapsed ? 'center' : 'flex-start', color: 'inherit' }}
      >
        <Icon aria-hidden="true" />
      </ListItemIcon>
      <ListItemText
        sx={{ m: 0, textAlign: collapsed ? 'center' : 'left' }}
        slotProps={{
          primary: collapsed
            ? { fontSize: '0.6875rem', fontWeight: 600, lineHeight: 1.15, sx: { overflowWrap: 'anywhere' } }
            : { fontSize: '1rem', fontWeight: 600 }
        }}
      >
        {item.label}
      </ListItemText>
    </ListItemButton>
  )

  return (
    <ListItem disablePadding>
      {button}
    </ListItem>
  )
}
