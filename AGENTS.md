# AGENTS.md - HealthApp Development Guide

## Build, Lint, and Test Commands

```bash
# Run on Android device/emulator
yarn android

# Run on iOS simulator/device
yarn ios

# Start Metro bundler
yarn start

# Run linter on entire codebase
yarn lint

# Run all tests
yarn test

# Run a single test file
yarn test -- __tests__/App.test.tsx

# Run tests matching a pattern
yarn test -t "renders correctly"

# Build Android release
yarn build-android
```

## Code Style Guidelines

### Imports

Organize imports in this order:

1. React and hooks from 'react'
2. React Native core imports
3. Third-party library imports (navigation, paper, reanimated, etc.)
4. Component imports from local files
5. Service/utility imports
6. Theme and context imports

```tsx
import React, {useState, useEffect, useCallback} from 'react';
import {StyleSheet, View, Text} from 'react-native';
import {useTheme} from 'react-native-paper';
import Animated, {FadeInDown} from 'react-native-reanimated';
import ProgressRing from '../components/ProgressRing';
import {getUserGoals} from '../utils/storage';
import {COLORS, SPACING} from '../theme';
```

### Formatting (Prettier)

- Single quotes for strings
- No arrow function parentheses when possible: `() =>` not `(()) =>`
- Brackets on same line for object literals
- No bracket spacing: `{color: theme.colors.primary}`
- Trailing commas on all objects/arrays

### TypeScript

- Use TypeScript for all new code
- Define interfaces for component props
- Avoid `any` type when possible (existing code has some `as any` casts for compatibility)
- Use proper async/await patterns with error handling

### Naming Conventions

- Components: PascalCase (HomeScreen, ProgressRing)
- Hooks: camelCase with 'use' prefix (useAppTheme, useCallback)
- Functions: camelCase (fetchData, handlePress)
- Constants: UPPER_SNAKE_CASE (COLORS, SPACING, BORDER_RADIUS)
- Variables: camelCase
- Files: PascalCase for components, camelCase for utilities

### Error Handling

- Always wrap async operations in try/catch
- Log errors appropriately: `console.error('Failed to initialize:', error)`
- Handle errors gracefully in UI (existing code sometimes has empty catch blocks - prefer adding error state or fallback behavior)

### Component Patterns

- Use functional components with hooks
- Default exports for page components
- Named exports for shared components
- Use useCallback for functions passed to child components
- Use useMemo for expensive computed values
- Extract complex JSX into sub-components when appropriate

### Styling

- Use StyleSheet.create at the bottom of files
- Use theme colors: `theme.colors.primary`, `theme.colors.background`
- Use spacing constants from theme: `SPACING.lg`, `SPACING.md`
- Use react-native-paper components (Surface, Text with variants)
- Support dark mode via ThemeContext

### Testing

- Place tests in `__tests__/` directory with `.test.tsx` extension
- Use react-native test renderer
- Import from '@jest/globals' for type definitions

### File Structure

- Components: `src/components/`
- Screens: `src/screens/`
- Services: `src/services/` (step counter, notifications, etc.)
- Navigation: `src/navigation/`
- Theme: `src/theme/`
- Utils: `src/utils/`
- Context: `src/context/`

### React Native Specifics

- Use SafeAreaView for screen content
- StatusBar for proper theming
- RefreshControl for pull-to-refresh
- Animated from react-native-reanimated for smooth animations
- react-native-paper for Material Design components
- Platform-specific code when needed (not currently used)

## Configuration Files

- TypeScript: `tsconfig.json` extends `@react-native/typescript-config`
- ESLint: `.eslintrc.js` extends `@react-native`
- Prettier: `.prettierrc.js` with project-specific overrides
- Jest: `jest.config.js` with react-native preset

## Additional Notes

- This is a health/fitness tracking app with step counting via native modules
- Background services for step detection on Android
- Theme support (light/dark mode)
- Uses AsyncStorage for local data persistence
