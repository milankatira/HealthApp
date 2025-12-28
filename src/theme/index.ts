import { MD3LightTheme, MD3DarkTheme } from 'react-native-paper';

export const COLORS = {
  primary: '#2DD4BF', // Teal green from Figma
  secondary: '#A855F7', // Purple accent
  backgroundDark: '#0F172A',
  backgroundLight: '#F8FAFC',
  surfaceDark: '#1E293B',
  surfaceLight: '#FFFFFF',
  textDark: '#FFFFFF',
  textLight: '#1E293B',
  accent: '#F43F5E', // Rose/Red for intensity metrics
};

export const lightTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: COLORS.primary,
    secondary: COLORS.secondary,
    background: COLORS.backgroundLight,
    surface: COLORS.surfaceLight,
    onSurface: '#1E293B', // Dark slate for text
    onSurfaceVariant: '#64748B', // Muted slate for secondary text
    text: COLORS.textLight,
    outline: 'rgba(0, 0, 0, 0.12)',
    elevation: {
      level0: 'transparent',
      level1: '#FFFFFF',
      level2: '#F8FAFC',
      level3: '#F1F5F9',
      level4: '#E2E8F0',
      level5: '#CBD5E1'
    }
  },
};

export const darkTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: COLORS.primary,
    secondary: COLORS.secondary,
    background: COLORS.backgroundDark,
    surface: COLORS.surfaceDark,
    text: COLORS.textDark,
    outline: 'rgba(255, 255, 255, 0.1)',
  },
};
