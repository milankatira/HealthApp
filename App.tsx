import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  SafeAreaView,
  StyleSheet,
  View,
  StatusBar,
  Alert,
  ActivityIndicator,
  PermissionsAndroid,
  Platform,
  TouchableOpacity,
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { PaperProvider, Text } from 'react-native-paper';
import GoogleFit, { Scopes } from 'react-native-google-fit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import AppNavigator from './src/navigation/AppNavigator';
import { lightTheme, darkTheme } from './src/theme';
import { ThemeProvider, useAppTheme } from './src/context/ThemeContext';

// Request Activity Recognition permission for Android 10+
const requestActivityRecognitionPermission = async (): Promise<boolean> => {
  if (Platform.OS !== 'android') return true;

  try {
    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION,
      {
        title: 'Activity Recognition Permission',
        message: 'This app needs access to your physical activity to track steps and fitness data.',
        buttonNeutral: 'Ask Me Later',
        buttonNegative: 'Cancel',
        buttonPositive: 'OK',
      },
    );
    return granted === PermissionsAndroid.RESULTS.GRANTED;
  } catch (err) {
    console.warn('Permission request error:', err);
    return false;
  }
};

const GOOGLE_FIT_OPTIONS = {
  scopes: [
    Scopes.FITNESS_ACTIVITY_READ,
    Scopes.FITNESS_ACTIVITY_WRITE,
    Scopes.FITNESS_BODY_READ,
    Scopes.FITNESS_BODY_WRITE,
    Scopes.FITNESS_LOCATION_READ,
  ],
};

const AppContent = () => {
  const { isDarkMode } = useAppTheme();
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(true);

  const theme = useMemo(() => (isDarkMode ? darkTheme : lightTheme), [isDarkMode]);

  const handleAuthorize = useCallback(async () => {
    setLoading(true);
    try {
      const permissionGranted = await requestActivityRecognitionPermission();
      if (!permissionGranted) {
        Alert.alert('Permission Required', 'Please grant activity recognition permission to use this app.', [{ text: 'OK' }]);
        setLoading(false);
        return;
      }

      const authResult = await GoogleFit.authorize(GOOGLE_FIT_OPTIONS);
      if (authResult.success) {
        setAuthorized(true);
        await AsyncStorage.setItem('@is_google_fit_authorized', 'true');
      } else {
        Alert.alert('Authorization Denied', authResult.message || 'Please grant access to Google Fit.');
      }
    } catch (err: any) {
      Alert.alert('Error', 'Failed to connect to Google Fit.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initialize = async () => {
      try {
        await requestActivityRecognitionPermission();
        GoogleFit.onAuthorize((res: any) => {
          if (res && res.success) {
            setAuthorized(true);
            AsyncStorage.setItem('@is_google_fit_authorized', 'true');
          }
        });

        const wasAuthorized = await AsyncStorage.getItem('@is_google_fit_authorized');
        await GoogleFit.checkIsAuthorized();

        if (GoogleFit.isAuthorized) {
          setAuthorized(true);
          await AsyncStorage.setItem('@is_google_fit_authorized', 'true');
        } else if (wasAuthorized === 'true') {
          console.log('Attempting silent re-auth...');
          const authResult = await GoogleFit.authorize(GOOGLE_FIT_OPTIONS);
          if (authResult.success) {
            setAuthorized(true);
            await AsyncStorage.setItem('@is_google_fit_authorized', 'true');
          } else {
            setAuthorized(false);
            await AsyncStorage.removeItem('@is_google_fit_authorized');
          }
        } else {
          setAuthorized(false);
        }
      } catch (err) {
        console.error('Init error:', err);
      } finally {
        setInitializing(false);
      }
    };
    initialize();
  }, []);

  if (initializing) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <PaperProvider theme={theme}>
      {!authorized ? (
        <SafeAreaView style={[styles.authContainer, { backgroundColor: theme.colors.background }]}>
          <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
          <View style={styles.authContent}>
            <Text style={styles.authEmoji}>🏃</Text>
            <Text variant="headlineLarge" style={[styles.authTitle, { color: theme.colors.onSurface }]}>Health Tracker</Text>
            <Text variant="bodyLarge" style={[styles.authSubtitle, { color: theme.colors.onSurfaceVariant }]}>
              Connect to Google Fit to start tracking your progress and get personalized insights.
            </Text>
            <TouchableOpacity
              style={[styles.connectBtn, { backgroundColor: theme.colors.primary }]}
              onPress={handleAuthorize}
              disabled={loading}
            >
              {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text variant="labelLarge" style={styles.connectBtnText}>Connect Google Fit</Text>}
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      ) : (
        <NavigationContainer theme={theme as any}>
          <AppNavigator />
        </NavigationContainer>
      )}
    </PaperProvider>
  );
};

const App = () => (
  <ThemeProvider>
    <AppContent />
  </ThemeProvider>
);

const styles = StyleSheet.create({
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  authContainer: {
    flex: 1,
  },
  authContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },
  authEmoji: {
    fontSize: 80,
    marginBottom: 20,
  },
  authTitle: {
    fontWeight: 'bold',
    marginBottom: 10,
  },
  authSubtitle: {
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 40,
  },
  connectBtn: {
    paddingHorizontal: 40,
    paddingVertical: 18,
    borderRadius: 20,
    width: '100%',
    alignItems: 'center',
  },
  connectBtnText: {
    color: '#000000',
    fontWeight: 'bold',
  },
});

export default App;
