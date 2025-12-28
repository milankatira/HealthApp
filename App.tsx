import React, { useState, useEffect, useCallback } from 'react';
import {
  SafeAreaView,
  StyleSheet,
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  StatusBar,
  Alert,
  ActivityIndicator,
  RefreshControl,
  PermissionsAndroid,
  Platform,
} from 'react-native';
import GoogleFit, { Scopes, BucketUnit } from 'react-native-google-fit';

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
  const [dailySteps, setDailySteps] = useState(0);
  const [dailyDistance, setDailyDistance] = useState(0);
  const [dailyCalories, setDailyCalories] = useState(0);
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Fetch all health data from Google Fit
  const fetchHealthData = useCallback(async () => {
    if (!authorized) {
      return;
    }

    setError(null);

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const options = {
      startDate: startOfDay.toISOString(),
      endDate: new Date().toISOString(),
      bucketUnit: BucketUnit.DAY,
      bucketInterval: 1,
    };

    console.log('=== GOOGLE FIT DATA FETCH ===');
    console.log('Date Range:', options.startDate, 'to', options.endDate);

    try {
      // Fetch Steps
      const stepResults = await GoogleFit.getDailyStepCountSamples(options);
      console.log('=== STEPS RAW DATA ===');
      console.log(JSON.stringify(stepResults, null, 2));

      if (stepResults && stepResults.length > 0) {
        // Look for the merged step data source first (most accurate)
        const mergeSource = stepResults.find(
          s => s.source === 'com.google.android.gms:merge_step_deltas',
        );
        const estimatedSource = stepResults.find(
          s => s.source === 'com.google.android.gms:estimated_steps',
        );
        const dataSource = mergeSource || estimatedSource || stepResults[0];

        console.log('Selected Source:', dataSource?.source);
        console.log('Steps Data:', JSON.stringify(dataSource?.steps, null, 2));

        if (dataSource && dataSource.steps && dataSource.steps.length > 0) {
          // Sum all steps for today
          const totalSteps = dataSource.steps.reduce(
            (sum, step) => sum + (step.value || 0),
            0,
          );
          console.log('Total Steps:', totalSteps);
          setDailySteps(totalSteps);
        } else {
          setDailySteps(0);
        }
      } else {
        setDailySteps(0);
      }

      // Fetch Distance
      const distanceResults = await GoogleFit.getDailyDistanceSamples(options);
      console.log('=== DISTANCE RAW DATA ===');
      console.log(JSON.stringify(distanceResults, null, 2));

      if (distanceResults && distanceResults.length > 0) {
        const totalDistance = distanceResults.reduce(
          (sum, item) => sum + (item.distance || 0),
          0,
        );
        console.log('Total Distance:', totalDistance);
        setDailyDistance(totalDistance);
      } else {
        setDailyDistance(0);
      }

      // Fetch Calories
      const calorieResults = await GoogleFit.getDailyCalorieSamples(options);
      console.log('=== CALORIES RAW DATA ===');
      console.log(JSON.stringify(calorieResults, null, 2));

      if (calorieResults && calorieResults.length > 0) {
        const totalCalories = calorieResults.reduce(
          (sum, item) => sum + (item.calorie || 0),
          0,
        );
        console.log('Total Calories:', totalCalories);
        setDailyCalories(totalCalories);
      } else {
        setDailyCalories(0);
      }
    } catch (err) {
      console.error('Error fetching health data:', err);
      setError('Failed to fetch health data. Please try again.');
    }
  }, [authorized]);

  // Handle authorization
  const handleAuthorize = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      // Request Activity Recognition permission first (required for Android 10+)
      const permissionGranted = await requestActivityRecognitionPermission();
      if (!permissionGranted) {
        setError('Activity recognition permission is required to track fitness data.');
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
        // Small delay to ensure authorization is fully complete
        setTimeout(() => {
          fetchHealthData();
        }, 500);
      } else {
        console.log('AUTH_DENIED:', authResult.message);
        setError(authResult.message || 'Authorization was denied');
        Alert.alert(
          'Authorization Denied',
          authResult.message || 'Please grant access to Google Fit to use this app.',
          [{ text: 'OK' }],
        );
      }
    } catch (err: any) {
      console.error('Authorization error:', err);
      setError(err.message || 'Authorization failed');
      Alert.alert(
        'Authorization Error',
        'Failed to connect to Google Fit. Please ensure Google Fit is installed and try again.',
        [{ text: 'OK' }],
      );
    } finally {
      setLoading(false);
    }
  }, [fetchHealthData]);

  // Check authorization status on mount
  useEffect(() => {
    const initializeGoogleFit = async () => {
      try {
        // Request Activity Recognition permission first (required for Android 10+)
        await requestActivityRecognitionPermission();

        await GoogleFit.checkIsAuthorized();

        if (GoogleFit.isAuthorized) {
          setAuthorized(true);
          await fetchHealthData();
        }
      } catch (err) {
        console.error('Error checking authorization:', err);
      } finally {
        setInitializing(false);
      }
    };

    initializeGoogleFit();
  }, [fetchHealthData]);

  // Refresh data handler
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchHealthData();
    setRefreshing(false);
  }, [fetchHealthData]);

  // Manual refresh button handler
  const handleManualRefresh = useCallback(async () => {
    setLoading(true);
    await fetchHealthData();
    setLoading(false);
  }, [fetchHealthData]);

  // Disconnect from Google Fit
  const handleDisconnect = useCallback(() => {
    Alert.alert(
      'Disconnect Google Fit',
      'Are you sure you want to disconnect from Google Fit?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Disconnect',
          style: 'destructive',
          onPress: async () => {
            try {
              await GoogleFit.disconnect();
              setAuthorized(false);
              setDailySteps(0);
              setDailyDistance(0);
              setDailyCalories(0);
            } catch (err) {
              console.error('Error disconnecting:', err);
            }
          },
        },
      ],
    );
  }, []);

  // Loading state during initialization
  if (initializing) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#F5FCFF" />
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Connecting to Google Fit...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F5FCFF" />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          authorized ? (
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
          ) : undefined
        }>
        <Text style={styles.title}>🏃 Health Tracker</Text>
        <Text style={styles.subtitle}>Powered by Google Fit</Text>

        {error && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {authorized ? (
          <View style={styles.statsContainer}>
            <View style={styles.statusBadge}>
              <View style={styles.statusDot} />
              <Text style={styles.statusText}>Connected to Google Fit</Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardEmoji}>👟</Text>
              <Text style={styles.cardTitle}>Steps Today</Text>
              <Text style={styles.cardValue}>
                {dailySteps.toLocaleString()}
              </Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardEmoji}>📍</Text>
              <Text style={styles.cardTitle}>Distance</Text>
              <Text style={styles.cardValue}>
                {(dailyDistance / 1000).toFixed(2)} km
              </Text>
              <Text style={styles.cardSubtext}>
                ({dailyDistance.toFixed(0)} meters)
              </Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardEmoji}>🔥</Text>
              <Text style={styles.cardTitle}>Calories Burned</Text>
              <Text style={styles.cardValue}>
                {dailyCalories.toFixed(0)} kcal
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.button, styles.refreshButton]}
              onPress={handleManualRefresh}
              disabled={loading}>
              {loading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.buttonText}>🔄 Refresh Data</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, styles.disconnectButton]}
              onPress={handleDisconnect}>
              <Text style={styles.disconnectButtonText}>
                Disconnect Google Fit
              </Text>
            </TouchableOpacity>

            <Text style={styles.pullToRefreshHint}>
              Pull down to refresh data
            </Text>
          </View>
        ) : (
          <View style={styles.connectContainer}>
            <View style={styles.connectCard}>
              <Text style={styles.connectEmoji}>🏋️</Text>
              <Text style={styles.connectTitle}>Connect to Google Fit</Text>
              <Text style={styles.connectDescription}>
                Connect your Google Fit account to track your daily steps,
                distance, and calories burned.
              </Text>

              <TouchableOpacity
                style={[styles.button, styles.connectButton]}
                onPress={handleAuthorize}
                disabled={loading}>
                {loading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.buttonText}>🔗 Connect Google Fit</Text>
                )}
              </TouchableOpacity>

              <Text style={styles.privacyNote}>
                Your health data stays on your device and is only used within
                this app.
              </Text>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5FCFF',
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  content: {
    padding: 20,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 4,
    color: '#333',
  },
  subtitle: {
    fontSize: 14,
    color: '#888',
    marginBottom: 20,
  },
  errorContainer: {
    backgroundColor: '#FFE5E5',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    width: '100%',
  },
  errorText: {
    color: '#D32F2F',
    textAlign: 'center',
    fontSize: 14,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 20,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#4CAF50',
    marginRight: 8,
  },
  statusText: {
    fontSize: 14,
    color: '#2E7D32',
    fontWeight: '500',
  },
  statsContainer: {
    width: '100%',
    alignItems: 'center',
  },
  card: {
    backgroundColor: 'white',
    padding: 24,
    borderRadius: 16,
    width: '100%',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    alignItems: 'center',
  },
  cardEmoji: {
    fontSize: 40,
    marginBottom: 8,
  },
  cardTitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 8,
    fontWeight: '500',
  },
  cardValue: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  cardSubtext: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  button: {
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 200,
  },
  refreshButton: {
    backgroundColor: '#007AFF',
    marginTop: 8,
  },
  disconnectButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#FF5252',
    marginTop: 16,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  disconnectButtonText: {
    color: '#FF5252',
    fontSize: 14,
    fontWeight: '500',
  },
  pullToRefreshHint: {
    marginTop: 24,
    fontSize: 12,
    color: '#AAA',
  },
  connectContainer: {
    width: '100%',
    alignItems: 'center',
    marginTop: 40,
  },
  connectCard: {
    backgroundColor: 'white',
    padding: 32,
    borderRadius: 20,
    width: '100%',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
  },
  connectEmoji: {
    fontSize: 60,
    marginBottom: 16,
  },
  connectTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  connectDescription: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  connectButton: {
    backgroundColor: '#4CAF50',
  },
  privacyNote: {
    marginTop: 20,
    fontSize: 11,
    color: '#AAA',
    textAlign: 'center',
    lineHeight: 16,
  },
});

export default App;
