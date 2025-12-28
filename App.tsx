import React, { useState, useEffect, useCallback } from 'react';
import {
  SafeAreaView,
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  StatusBar,
  Alert,
  ActivityIndicator,
  PermissionsAndroid,
  Platform,
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import GoogleFit, { Scopes } from 'react-native-google-fit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import AppNavigator from './src/navigation/AppNavigator';

// Request Activity Recognition permission for Android 10+
const requestActivityRecognitionPermission = async (): Promise<boolean> => {
  if (Platform.OS !== 'android') {
    return true;
  }

  try {
    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION,
      {
        title: 'Activity Recognition Permission',
        message:
          'This app needs access to your physical activity to track steps and fitness data.',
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

const App = () => {
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(true);

  const handleAuthorize = useCallback(async () => {
    setLoading(true);

    try {
      const permissionGranted = await requestActivityRecognitionPermission();
      if (!permissionGranted) {
        Alert.alert(
          'Permission Required',
          'Please grant activity recognition permission to use this app.',
          [{ text: 'OK' }],
        );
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

        // Add event listener for authorization changes
        GoogleFit.onAuthorize((res: any) => {
          if (res && res.success) {
            setAuthorized(true);
            AsyncStorage.setItem('@is_google_fit_authorized', 'true');
          }
        });

        // 1. Initial check of storage to show dashboard immediately
        const wasAuthorized = await AsyncStorage.getItem('@is_google_fit_authorized');
        if (wasAuthorized === 'true') {
          setAuthorized(true);
        }

        // 2. Perform background check (Don't clear automatically on startup flicker)
        await GoogleFit.checkIsAuthorized();
        if (GoogleFit.isAuthorized) {
          setAuthorized(true);
          await AsyncStorage.setItem('@is_google_fit_authorized', 'true');
        } else if (wasAuthorized === 'true') {
          // We only log it now instead of kicking the user out immediately
          // This prevents the annoying disconnect on every reload
          console.log('Background auth check failed, but keeping session active for retry');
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
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#A855F7" />
      </View>
    );
  }

  if (!authorized) {
    return (
      <SafeAreaView style={styles.authContainer}>
        <StatusBar barStyle="light-content" />
        <View style={styles.authContent}>
          <Text style={styles.authEmoji}>🏃</Text>
          <Text style={styles.authTitle}>Health Tracker</Text>
          <Text style={styles.authSubtitle}>Connect to Google Fit to start tracking your progress and get personalized insights.</Text>
          <TouchableOpacity
            style={styles.connectBtn}
            onPress={handleAuthorize}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.connectBtnText}>Connect Google Fit</Text>
            )}
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <NavigationContainer>
      <AppNavigator />
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0F172A',
  },
  authContainer: {
    flex: 1,
    backgroundColor: '#0F172A',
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
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 10,
  },
  authSubtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 40,
  },
  connectBtn: {
    backgroundColor: '#A855F7',
    paddingHorizontal: 40,
    paddingVertical: 18,
    borderRadius: 20,
    width: '100%',
    alignItems: 'center',
  },
  connectBtnText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default App;
