import {
  Platform,
  PermissionsAndroid,
  Alert,
  NativeModules,
  DeviceEventEmitter,
  Permission,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {getUserProfile} from '../utils/storage';
import notificationService from './notificationService';

const {StepCounterModule} = NativeModules as any;

export interface DailyStepData {
  date: string; // YYYY-MM-DD format
  steps: number;
  distance: number; // in meters
  calories: number;
  activeMinutes: number; // WHO Guideline Tracking
  timestamp: number;
}

class StepCounterService {
  private isTracking = false;
  private currentSteps = 0;
  private stepCountListener: ((data: DailyStepData) => void) | null = null;
  private sensorStatusListener:
    | ((status: string, message: string, accuracy: string) => void)
    | null = null;
  private lastResetDate = '';
  private trackingInterval: NodeJS.Timeout | null = null;
  private sensorInitialized = false;

  async requestPermissions(): Promise<boolean> {
    if (Platform.OS === 'android') {
      try {
        const permission = PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION;
        if (!permission) {
          return true;
        }

        const granted = await PermissionsAndroid.request(permission, {
          title: 'Activity Recognition Permission',
          message:
            'This app needs access to track your steps for fitness tracking.',
          buttonNeutral: 'Ask Me Later',
          buttonNegative: 'Cancel',
          buttonPositive: 'OK',
        });
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (err) {
        console.error('Permission request error:', err);
        return false;
      }
    }
    return true;
  }

  async initialize(): Promise<void> {
    const hasPermission = await this.requestPermissions();
    if (!hasPermission) {
      Alert.alert(
        'Permission Required',
        'Please grant activity recognition permission to track steps.',
      );
      return;
    }

    // Listen for sensor status updates
    DeviceEventEmitter.addListener('sensorStatusUpdate', (event: any) => {
      const {status, message, accuracy} = event;
      console.log('Sensor status:', status, message, accuracy);

      if (status === 'success') {
        if (accuracy === 'accurate') {
          Alert.alert(
            '✓ Step Counter Active',
            'Using hardware step counter sensor for accurate tracking.',
          );
        } else {
          Alert.alert(
            '⚠ Step Counter Active',
            'Using accelerometer for step detection. Tracking may be less accurate.',
          );
        }
      } else if (status === 'warning') {
        Alert.alert(
          '⚠️ Sensors Unavailable',
          'No step sensors found on this device. Step tracking cannot be enabled. Please try on a different device with step counting support.',
          [{text: 'OK'}],
        );
      }
    });

    // Load today's data
    await this.loadTodayData();

    // Check sensor availability and start tracking
    if (
      Platform.OS === 'android' &&
      StepCounterModule &&
      StepCounterModule.checkSensorAvailability
    ) {
      try {
        const sensorInfo = await StepCounterModule.checkSensorAvailability();
        if (sensorInfo.sensorType === 'none') {
          Alert.alert(
            '⚠️ Step Sensors Not Supported',
            'Your device does not have step counting sensors. This feature requires a device with step counter or accelerometer support.\n\nTry testing on a different device or emulator.',
            [{text: 'OK'}],
          );
          return;
        } else if (sensorInfo.hasStepCounter) {
          this.startTracking();
        } else if (sensorInfo.hasAccelerometer) {
          Alert.alert(
            '⚠️ Limited Sensor Support',
            'Your device does not have a hardware step counter. Using accelerometer for approximate step detection. Steps may not be 100% accurate.',
          );
          this.startTracking();
        }
      } catch (error) {
        console.error('Error checking sensor availability:', error);
        this.startTracking();
      }
    } else {
      this.startTracking();
    }
  }

  setSensorStatusListener(
    listener: (status: string, message: string, accuracy: string) => void,
  ): void {
    this.sensorStatusListener = listener;
  }

  private async loadTodayData(): Promise<void> {
    try {
      const today = new Date().toISOString().split('T')[0];
      const storedData = await AsyncStorage.getItem(`@steps_${today}`);

      if (storedData) {
        const data: DailyStepData = JSON.parse(storedData);
        this.currentSteps = data.steps;
        this.lastResetDate = data.date;
        console.log("Loaded today's data:", data);
      } else {
        // New day, reset steps
        this.currentSteps = 0;
        this.lastResetDate = today;
        this.lastResetDate = today;
      }
    } catch (error) {
      console.error("Error loading today's data:", error);
      this.currentSteps = 0;
    }
  }

  private async saveStepData(data: Partial<DailyStepData>): Promise<void> {
    try {
      const today = new Date().toISOString().split('T')[0];
      const existingData = await AsyncStorage.getItem(`@steps_${today}`);

      let dailyData: DailyStepData;
      if (existingData) {
        dailyData = {...JSON.parse(existingData), ...data};
      } else {
        dailyData = {
          date: today,
          steps: 0,
          distance: 0,
          calories: 0,
          activeMinutes: data.activeMinutes || 0,
          timestamp: Date.now(),
          ...data,
        };
      }

      await AsyncStorage.setItem(`@steps_${today}`, JSON.stringify(dailyData));

      // Notify listeners
      if (this.stepCountListener) {
        this.stepCountListener(dailyData);
      }
    } catch (error) {
      console.error('Error saving step data:', error);
    }
  }

  startTracking(): void {
    if (this.isTracking) {
      console.log('Step tracking already active');
      return;
    }

    this.isTracking = true;
    console.log('Starting step tracking...');

    // Check if it's a new day
    const today = new Date().toISOString().split('T')[0];
    if (this.lastResetDate !== today) {
      this.currentSteps = 0;
      this.lastResetDate = today;
    }

    // Try to use native step counter if available
    if (StepCounterModule && StepCounterModule.startStepCounting) {
      try {
        // Listen for step count updates from native module
        DeviceEventEmitter.addListener('stepCountUpdate', event => {
          this.updateSteps(event.steps);
        });

        StepCounterModule.startStepCounting();
        console.log('Using native step counter');
        return;
      } catch (error) {
        console.log('Native step counter not available, using simulation');
      }
    }

    // Fallback: Simulate steps (for testing/demo purposes)
    this.startStepSimulation();
  }

  private updateSteps(stepCount: number): void {
    if (stepCount > this.currentSteps) {
      this.currentSteps = stepCount;

      // Calculate distance (average stride length ~ 0.78m)
      const distance = this.currentSteps * 0.78;

      // Calculate calories using MET (Metabolic Equivalent of Task)
      // Standard walking MET is ~3.5
      // Formula: (MET * 3.5 * weight in kg) / 200 * duration in minutes
      // Simplified per step: Steps * 0.04 is decent, but let's use weight factor
      // New factor: Weight * 0.0005 per step (approximate)
      this.calculateCalories(this.currentSteps).then(calories => {
        this.saveStepData({
          steps: this.currentSteps,
          distance: distance,
          calories: calories,
          timestamp: Date.now(),
        });
      });

      // Calculate Cadence (Steps per minute, roughly approximated from update interval)
      const stepDelta = stepCount - this.currentSteps;
      // Assuming updates come every ~5 seconds in simulation or native
      const cadence = stepDelta * 12; // 5s * 12 = 60s

      // WHO Guideline: >100 steps/min is "Moderate Activity"
      const isActiveZone = cadence > 100;
      const activeMinutesIncrement = isActiveZone ? 5 / 60 : 0; // 5 seconds in minutes

      this.calculateCalories(this.currentSteps).then(calories => {
        this.getDailySteps(new Date().toISOString().split('T')[0]).then(
          oldData => {
            const currentActiveMinutes = oldData?.activeMinutes || 0;

            this.saveStepData({
              steps: this.currentSteps,
              distance: distance,
              calories: calories,
              activeMinutes: currentActiveMinutes + activeMinutesIncrement,
              timestamp: Date.now(),
            });
          },
        );
      });

      console.log(
        `Steps: ${this.currentSteps}, Active Min: ${
          activeMinutesIncrement > 0 ? '+5s' : '0'
        }`,
      );

      // Trigger Smart Notification Milestone
      notificationService.triggerMilestoneNotification(this.currentSteps);
    }
  }

  private startStepSimulation(): void {
    console.log('Starting step simulation for demo purposes');

    // Simulate step increases every few seconds
    this.trackingInterval = setInterval(() => {
      // Random step increment (0-5 steps)
      const increment = Math.floor(Math.random() * 6);
      if (increment > 0) {
        this.updateSteps(this.currentSteps + increment);
      }
    }, 5000); // Every 5 seconds
  }

  stopTracking(): void {
    if (this.trackingInterval) {
      clearInterval(this.trackingInterval);
      this.trackingInterval = null;
    }

    // Stop native step counter if available
    if (StepCounterModule && StepCounterModule.stopStepCounting) {
      try {
        StepCounterModule.stopStepCounting();
      } catch (error) {
        console.log('Error stopping native step counter:', error);
      }
    }

    this.isTracking = false;
    console.log('Step tracking stopped');
  }

  // Manual step addition (for testing)
  async addManualSteps(steps: number): Promise<void> {
    this.updateSteps(this.currentSteps + steps);
  }

  getCurrentSteps(): number {
    return this.currentSteps;
  }

  getCurrentDistance(): number {
    return this.currentSteps * 0.78; // in meters
  }

  async calculateCalories(steps: number): Promise<number> {
    try {
      const profile = await getUserProfile();
      const weight = profile.weight || 70; // Fallback to 70kg
      // Factor: 0.04 kcal per step for 70kg person -> 0.04 / 70 = 0.00057 per kg per step
      const caloriesPerStepPerKg = 0.00057;
      return steps * weight * caloriesPerStepPerKg;
    } catch (error) {
      return steps * 0.04; // Fallback
    }
  }

  async getCurrentCalories(): Promise<number> {
    return this.calculateCalories(this.currentSteps);
  }

  isTrackingActive(): boolean {
    return this.isTracking;
  }

  onStepCountUpdate(listener: (data: DailyStepData) => void): void {
    this.stepCountListener = listener;
  }

  removeStepCountListener(): void {
    this.stepCountListener = null;
  }

  // Get historical data
  async getDailySteps(date: string): Promise<DailyStepData | null> {
    try {
      const data = await AsyncStorage.getItem(`@steps_${date}`);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('Error getting daily steps:', error);
      return null;
    }
  }

  // Get weekly data
  async getWeeklySteps(): Promise<DailyStepData[]> {
    const weeklyData: DailyStepData[] = [];
    const today = new Date();

    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);
      const dateString = date.toISOString().split('T')[0];

      const dayData = await this.getDailySteps(dateString);
      if (dayData) {
        weeklyData.push(dayData);
      } else {
        weeklyData.push({
          date: dateString,
          steps: 0,
          distance: 0,
          calories: 0,
          activeMinutes: 0,
          timestamp: Date.now(),
        });
      }
    }

    return weeklyData;
  }

  // Reset today's steps
  async resetTodaySteps(): Promise<void> {
    const today = new Date().toISOString().split('T')[0];
    this.currentSteps = 0;
    this.lastResetDate = today;
    await this.saveStepData({
      steps: 0,
      distance: 0,
      calories: 0,
      activeMinutes: 0,
      timestamp: Date.now(),
    });
  }

  // Get user-friendly stats
  async getTodayStats(): Promise<{
    steps: number;
    distance: string;
    calories: number;
    activeMinutes: number;
    goalProgress: number;
  }> {
    const today = new Date().toISOString().split('T')[0];
    const todayData = await this.getDailySteps(today);

    const steps = todayData?.steps || 0;
    const distance = ((steps * 0.78) / 1000).toFixed(2); // Convert to km
    const calories = todayData?.calories || 0;
    const activeMinutes = todayData?.activeMinutes || 0;

    // Assuming 10,000 steps as default goal
    const goalProgress = Math.min(100, (steps / 10000) * 100);

    return {
      steps,
      distance,
      calories,
      activeMinutes: Math.floor(activeMinutes),
      goalProgress,
    };
  }
}

export default new StepCounterService();
