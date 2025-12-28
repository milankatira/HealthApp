import { MD3LightTheme, MD3DarkTheme } from 'react-native-paper';

export const COLORS = {
  primary: '#14B8A6', // Teal 500 - Brighter for high contrast
  secondary: '#A855F7', // Purple accent
  backgroundDark: '#000000', // True Black (OLED)
  backgroundLight: '#FFFFFF', // Pure White
  surfaceDark: '#121212', // Deep Gray for cards
  surfaceLight: '#F8FAFC', // Slate 50 for cards
  textDark: '#FFFFFF',
  textLight: '#0F172A', // Slate 900
  accent: '#F43F5E', // Rose/Red
};

export const lightTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#0D9488', // Teal 600 - Sharp on White
    secondary: COLORS.secondary,
    background: COLORS.backgroundLight,
    surface: COLORS.surfaceLight,
    onSurface: COLORS.textLight,
    onSurfaceVariant: '#334155', // Slate 700
    text: COLORS.textLight,
    outline: '#E2E8F0', // Slate 200
    elevation: {
      level0: 'transparent',
      level1: '#F1F5F9', // Slate 100
      level2: '#E2E8F0', // Slate 200
      level3: '#CBD5E1', // Slate 300
      level4: '#94A3B8', // Slate 400
      level5: '#64748B', // Slate 500
    }
  },
};

export const darkTheme = {
  ...MD3DarkTheme,
  dark: true,
  colors: {
    ...MD3DarkTheme.colors,
    primary: COLORS.primary, // Teal 500 - Neon pop on Black
    secondary: '#94A3B8',
    background: COLORS.backgroundDark,
    surface: COLORS.surfaceDark,
    onSurface: COLORS.textDark,
    onSurfaceVariant: '#E2E8F0', // Slate 200
    text: COLORS.textDark,
    outline: '#27272a', // Zinc 800
    elevation: {
      level0: 'transparent',
      level1: '#18181b', // Zinc 950
      level2: '#27272a', // Zinc 900
      level3: '#3f3f46', // Zinc 700
      level4: '#52525b', // Zinc 600
      level5: '#71717a', // Zinc 500
    }
  },
};
