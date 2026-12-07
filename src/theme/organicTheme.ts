import { createTheme } from '@mui/material/styles'
import { organicColors, organicLayout, organicShape, organicTypography } from './tokens'
import './displayFont'

const display = {
  fontFamily: organicTypography.titleFontFamily,
  fontWeight: 800,
  letterSpacing: '-0.02em'
} as const

export const organicTheme = createTheme({
  palette: {
    mode: 'light',
    background: {
      default: organicColors.background,
      paper: organicColors.surface
    },
    primary: {
      main: organicColors.brand.main,
      dark: organicColors.brand.dark,
      light: organicColors.brand.bright,
      contrastText: '#ffffff'
    },
    secondary: {
      main: organicColors.ink.main,
      dark: '#000000',
      contrastText: '#ffffff'
    },
    success: {
      main: organicColors.brand.main,
      dark: organicColors.brand.dark,
      contrastText: '#ffffff'
    },
    error: {
      main: organicColors.overdue.main,
      contrastText: '#ffffff'
    },
    text: {
      primary: organicColors.ink.main,
      secondary: organicColors.neutral.textSecondary
    },
    divider: organicColors.neutral.border
  },
  shape: {
    borderRadius: organicShape.containerRadius
  },
  typography: {
    fontFamily: organicTypography.bodyFontFamily,
    htmlFontSize: 16,
    fontSize: 16,
    h1: display,
    h2: display,
    h3: display,
    h4: display,
    h5: display,
    h6: { ...display, letterSpacing: '-0.01em' },
    body1: { fontSize: '1rem' },
    body2: { fontSize: '0.9375rem' },
    button: { fontWeight: 700, textTransform: 'none' }
  },
  components: {
    // MuiButtonBase pone outline:0 en .Mui-focusVisible por defecto — sin esto, todo
    // Button/IconButton/ListItemButton queda sin anillo de foco visible con teclado.
    MuiButtonBase: {
      styleOverrides: {
        root: {
          '&.Mui-focusVisible': {
            outline: `2px solid ${organicColors.brand.main}`,
            outlineOffset: 2
          }
        }
      }
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: 0,
          minHeight: organicShape.minTouchTargetHeight,
          textTransform: 'none',
          fontSize: '1rem',
          fontWeight: 700,
          justifyContent: 'flex-start',
          paddingLeft: 20,
          paddingRight: 20
        },
        outlined: {
          borderWidth: 2,
          '&:hover': { borderWidth: 2 }
        },
        outlinedPrimary: {
          borderColor: organicColors.brand.main,
          '&:hover': { backgroundColor: organicColors.brand.tint }
        },
        containedPrimary: {
          '&:hover': { backgroundColor: organicColors.brand.dark }
        }
      }
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          borderRadius: 0,
          minWidth: organicShape.minTouchTargetHeight,
          minHeight: organicShape.minTouchTargetHeight
        }
      }
    },
    MuiFab: {
      styleOverrides: { root: { borderRadius: 0, boxShadow: 'none' } }
    },
    // Área táctil mínima de 40px para los toggles (p. ej. tipo de gráfico en Informes).
    MuiToggleButton: {
      styleOverrides: {
        root: {
          minWidth: 40,
          minHeight: 40,
          borderRadius: 0,
          fontWeight: 700,
          textTransform: 'none',
          '&.Mui-selected': {
            backgroundColor: organicColors.ink.main,
            color: '#ffffff',
            '&:hover': { backgroundColor: '#000000' }
          }
        }
      }
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 0,
          fontWeight: 600
        }
      }
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 0,
          border: `2px solid ${organicColors.neutral.border}`
        }
      }
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          borderRadius: 0
        }
      }
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 0,
          '& .MuiOutlinedInput-notchedOutline': { borderWidth: 2, borderColor: organicColors.neutral.border },
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: organicColors.ink.soft },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: organicColors.brand.main }
        }
      }
    },
    MuiLinearProgress: {
      styleOverrides: {
        root: { height: 8, borderRadius: 0, backgroundColor: '#e9ece9' },
        bar: { borderRadius: 0 }
      }
    },
    MuiLink: {
      defaultProps: { underline: 'hover' },
      styleOverrides: {
        root: { color: organicColors.brand.main, fontWeight: 600 }
      }
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: { borderRadius: 0, backgroundColor: organicColors.ink.main, fontSize: '0.8125rem' }
      }
    },
    // En teléfonos los diálogos que no son fullScreen (confirmaciones) usan márgenes de
    // 16px en vez de 32px. Los de formulario se abren en pantalla completa con
    // `useFullScreenDialog` (src/hooks/shared/useResponsive.ts).
    MuiDialog: {
      styleOverrides: {
        paper: ({ theme }) => ({
          borderRadius: 0,
          [theme.breakpoints.down('sm')]: {
            '&:not(.MuiDialog-paperFullScreen)': {
              margin: theme.spacing(2),
              maxWidth: `calc(100% - ${theme.spacing(4)})`,
              maxHeight: `calc(100% - ${theme.spacing(4)})`
            },
            '&.MuiDialog-paperFullWidth:not(.MuiDialog-paperFullScreen)': {
              width: `calc(100% - ${theme.spacing(4)})`
            },
            '&.MuiDialog-paperFullScreen': {
              paddingTop: organicLayout.safeArea.top,
              paddingBottom: organicLayout.safeArea.bottom
            }
          }
        })
      }
    },
    MuiDialogTitle: {
      styleOverrides: {
        root: ({ theme }) => ({
          ...display,
          [theme.breakpoints.down('sm')]: {
            paddingLeft: theme.spacing(2),
            fontSize: '1.125rem'
          }
        })
      }
    },
    MuiDialogContent: {
      styleOverrides: {
        root: ({ theme }) => ({
          [theme.breakpoints.down('sm')]: {
            paddingLeft: theme.spacing(2),
            paddingRight: theme.spacing(2)
          }
        })
      }
    },
    MuiDialogActions: {
      styleOverrides: {
        root: ({ theme }) => ({
          [theme.breakpoints.down('sm')]: {
            flexWrap: 'wrap',
            gap: theme.spacing(1),
            '& > :not(style) ~ :not(style)': { marginLeft: 0 }
          }
        })
      }
    },
    MuiTableHead: {
      styleOverrides: {
        root: {
          '& .MuiTableCell-root': {
            fontWeight: 700,
            color: organicColors.ink.soft,
            borderBottom: `2px solid ${organicColors.ink.main}`
          }
        }
      }
    },
    // Tablas: en pantallas chicas se reduce el padding de las celdas.
    MuiTableCell: {
      styleOverrides: {
        root: ({ theme }) => ({
          borderBottomColor: organicColors.neutral.border,
          [theme.breakpoints.down('sm')]: {
            paddingLeft: theme.spacing(1),
            paddingRight: theme.spacing(1)
          }
        })
      }
    },
    MuiTableContainer: {
      styleOverrides: {
        root: {
          overflowX: 'auto',
          WebkitOverflowScrolling: 'touch'
        }
      }
    }
  }
})
