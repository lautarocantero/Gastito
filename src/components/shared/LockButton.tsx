import { Button, Tooltip } from '@mui/material'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import { useAppDispatch } from '@/store/hooks'
import { lockVaultThunk } from '@/store/vault/vaultThunks'

type LockButtonProps = {
  collapsed?: boolean
}

const LABEL = 'Bloquear'

/** Bloquea la app: pide la clave del hogar para volver a entrar. */
export function LockButton({ collapsed = false }: LockButtonProps): React.JSX.Element {
  const dispatch = useAppDispatch()

  const button = (
    <Button
      variant="outlined"
      startIcon={collapsed ? undefined : <LockOutlinedIcon />}
      onClick={() => void dispatch(lockVaultThunk())}
      aria-label={collapsed ? LABEL : undefined}
      sx={{
        width: '100%',
        minHeight: 48,
        justifyContent: collapsed ? 'center' : 'flex-start',
        borderRadius: 0,
        border: 0,
        color: 'rgba(255,253,249,0.95)',
        px: collapsed ? 0 : 2,
        '&:hover': { backgroundColor: 'rgba(255,255,255,0.08)', border: 0 }
      }}
    >
      {collapsed ? <LockOutlinedIcon fontSize="small" /> : LABEL}
    </Button>
  )

  return collapsed ? (
    <Tooltip title={LABEL} placement="right">
      {button}
    </Tooltip>
  ) : (
    button
  )
}
