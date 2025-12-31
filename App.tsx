import React, {useMemo, useEffect} from 'react';
import {StyleSheet} from 'react-native';
import {NavigationContainer} from '@react-navigation/native';
import {PaperProvider} from 'react-native-paper';
import AppNavigator from './src/navigation/AppNavigator';
import {lightTheme, darkTheme} from './src/theme';
import {ThemeProvider, useAppTheme} from './src/context/ThemeContext';
import enhancedStepCounter from './src/services/enhancedStepCounter';
import batteryOptimization from './src/services/batteryOptimization';
import notificationService from './src/services/notificationService';

const AppContent = () => {
  const {isDarkMode} = useAppTheme();
  const theme = useMemo(
    () => (isDarkMode ? darkTheme : lightTheme),
    [isDarkMode],
  );

  useEffect(() => {
    // Initialize enhanced step counter and related services
    const initializeServices = async () => {
      try {
        // Initialize notification service first
        await notificationService.requestPermission();

        // Initialize battery optimization
        await batteryOptimization.initialize();

        // Initialize enhanced step counter
        await enhancedStepCounter.initialize();

        console.log('Enhanced step tracking services initialized');
      } catch (error) {
        console.error('Failed to initialize step tracking services:', error);
      }
    };

    initializeServices();
  }, []);

  return (
    <PaperProvider theme={theme}>
      <NavigationContainer theme={theme as any}>
        <AppNavigator />
      </NavigationContainer>
    </PaperProvider>
  );
};

const App = () => (
  <ThemeProvider>
    <AppContent />
  </ThemeProvider>
);

export default App;
