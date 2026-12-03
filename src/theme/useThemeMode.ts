import { useContext } from 'react';
import { ThemeModeContext, type ThemeModeContextValue } from '@/theme/themeModeContext';

export function useThemeMode(): ThemeModeContextValue {
  const context = useContext(ThemeModeContext);
  if (!context) {
    throw new Error('useThemeMode must be used within ThemeModeProvider');
  }
  return context;
}
