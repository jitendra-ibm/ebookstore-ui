import { createTheme, type Theme } from '@mui/material/styles';

export type ThemeMode = 'dark' | 'light';

export function createAppTheme(mode: ThemeMode): Theme {
  const isDark = mode === 'dark';

  return createTheme({
    palette: {
      mode,
      // Contrast (WCAG AA, checked against the surfaces below): #0f62fe is 4.6:1 to 5.0:1 on the light
      // surfaces but only 3.0:1 to 3.6:1 as text on the dark ones, so dark mode uses a lighter blue
      // (6.4:1 to 7.7:1) with dark text on filled buttons (7.7:1).
      primary: isDark
        ? { main: '#78a9ff', contrastText: '#161616' }
        : { main: '#0f62fe', contrastText: '#ffffff' },
      // Used for rating stars (yellow in the reference screens).
      warning: { main: '#f1c21b' },
      background: isDark
        ? { default: '#161616', paper: '#262626' }
        : { default: '#f4f4f4', paper: '#ffffff' },
    },
    shape: { borderRadius: 4 },
    typography: {
      fontFamily: '"IBM Plex Sans", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
      button: { textTransform: 'none' },
    },
    components: {
      // Yellow stars are 1.5:1 to 1.7:1 on the light surfaces (graphics need 3:1), so light mode uses a darker gold (4.5:1 to 5.0:1).
      MuiRating: {
        styleOverrides: { iconFilled: { color: isDark ? '#f1c21b' : '#946800' } },
      },
      // Keeps link text readable (WCAG AA) on the dark surface.
      MuiLink: {
        styleOverrides: { root: { color: isDark ? '#78a9ff' : '#0f62fe' } },
      },
    },
  });
}
