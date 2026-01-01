import {MD3LightTheme, MD3DarkTheme} from 'react-native-paper';

export const COLORS = {
  primary: '#14B8A6',
  primaryLight: '#5EEAD4',
  primaryDark: '#0D9488',
  secondary: '#8B5CF6',
  accent: '#F43F5E',
  success: '#22C55E',
  warning: '#F59E0B',

  backgroundDark: '#0A0A0F',
  backgroundLight: '#F8FAFC',

  surfaceDark: '#12121A',
  surfaceLight: '#FFFFFF',

  cardDark: '#1A1A24',
  cardLight: '#FFFFFF',

  textPrimaryDark: '#FFFFFF',
  textSecondaryDark: 'rgba(255, 255, 255, 0.7)',
  textTertiaryDark: 'rgba(255, 255, 255, 0.5)',

  textPrimaryLight: '#0F172A',
  textSecondaryLight: 'rgba(15, 23, 42, 0.7)',
  textTertiaryLight: 'rgba(15, 23, 42, 0.5)',

  borderDark: 'rgba(255, 255, 255, 0.08)',
  borderLight: 'rgba(0, 0, 0, 0.06)',

  overlayDark: 'rgba(0, 0, 0, 0.6)',
  overlayLight: 'rgba(255, 255, 255, 0.8)',
};

export const lightTheme = {
  ...MD3LightTheme,
  dark: false,
  colors: {
    ...MD3LightTheme.colors,
    primary: COLORS.primary,
    onPrimary: '#FFFFFF',
    primaryContainer: '#CCFBF1',
    onPrimaryContainer: '#134E4A',
    secondary: COLORS.secondary,
    onSecondary: '#FFFFFF',
    secondaryContainer: COLORS.surfaceLight,
    onSecondaryContainer: '#4C1D95',
    tertiary: COLORS.accent,
    onTertiary: '#FFFFFF',
    tertiaryContainer: '#FFE4E6',
    onTertiaryContainer: '#9F1239',
    error: '#EF4444',
    onError: '#FFFFFF',
    errorContainer: '#FEE2E2',
    onErrorContainer: '#7F1D1D',
    background: COLORS.backgroundLight,
    onBackground: COLORS.textPrimaryLight,
    surface: COLORS.surfaceLight,
    onSurface: COLORS.textPrimaryLight,
    surfaceVariant: '#F1F5F9',
    onSurfaceVariant: COLORS.textSecondaryLight,
    surfaceDisabled: 'rgba(15, 23, 42, 0.12)',
    onSurfaceDisabled: 'rgba(15, 23, 42, 0.38)',
    outline: '#E2E8F0',
    outlineVariant: COLORS.borderLight,
    inverseSurface: '#1E293B',
    inverseOnSurface: '#F8FAFC',
    inversePrimary: COLORS.primaryLight,
    shadow: '#000000',
    scrim: '#000000',
    elevation: {
      level0: 'transparent',
      level1: '#F1F5F9',
      level2: '#E2E8F0',
      level3: '#CBD5E1',
      level4: '#94A3B8',
      level5: '#64748B',
    },
  },
};

export const darkTheme = {
  ...MD3DarkTheme,
  dark: true,
  colors: {
    ...MD3DarkTheme.colors,
    primary: COLORS.primaryLight,
    onPrimary: '#064E3B',
    primaryContainer: '#115E59',
    onPrimaryContainer: '#CCFBF1',
    secondary: '#A78BFA',
    onSecondary: '#4C1D95',
    secondaryContainer: COLORS.surfaceDark,
    onSecondaryContainer: '#EDE9FE',
    tertiary: '#FB7185',
    onTertiary: '#881337',
    tertiaryContainer: '#BE123C',
    onTertiaryContainer: '#FFE4E6',
    error: '#F87171',
    onError: '#7F1D1D',
    errorContainer: '#B91C1C',
    onErrorContainer: '#FEE2E2',
    background: COLORS.backgroundDark,
    onBackground: COLORS.textPrimaryDark,
    surface: COLORS.surfaceDark,
    onSurface: COLORS.textPrimaryDark,
    surfaceVariant: '#1E1E2E',
    onSurfaceVariant: COLORS.textSecondaryDark,
    surfaceDisabled: 'rgba(255, 255, 255, 0.08)',
    onSurfaceDisabled: 'rgba(255, 255, 255, 0.3)',
    outline: '#2D2D3A',
    outlineVariant: COLORS.borderDark,
    inverseSurface: '#E2E8F0',
    inverseOnSurface: '#0F172A',
    inversePrimary: COLORS.primary,
    shadow: '#000000',
    scrim: '#000000',
    elevation: {
      level0: 'transparent',
      level1: '#1A1A24',
      level2: '#22222E',
      level3: '#2A2A38',
      level4: '#32324A',
      level5: '#3D3D5C',
    },
  },
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const BORDER_RADIUS = {
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  full: 9999,
};

export const SHADOWS = {
  light: {
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  dark: {
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
};
