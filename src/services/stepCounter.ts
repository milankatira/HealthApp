import {
  Platform,
  PermissionsAndroid,
  Alert,
  NativeModules,
  DeviceEventEmitter,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {getUserProfile} from '../utils/storage';
import notificationService from './notificationService';

const {StepCounterModule} = NativeModules as any;

export interface DailyStepData {
  date: string;
  steps: number;
  distance: number;
  calories: number;
  activeMinutes: number;
  timestamp: number;
}

class StepCounterService {
  private currentSteps = 0;
  private stepCountListener: ((data: DailyStepData) => void) | null = null;
  private lastMilestoneNotified = 0;
  private initialized = false;

  async requestPermissions(): Promise<boolean> {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION,
          {
            title: 'Activity Recognition Permission',
            message:
              'This app needs access to track your steps for accurate fitness tracking.',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          },
        );

        // Also request notification permission for Android 13+
        if (parseInt(Platform.Version.toString()) >= 33) {
          const notificationGranted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
            {
              title: 'Notification Permission',
              message:
                'Enable notifications for step milestones and reminders.',
              buttonNeutral: 'Ask Me Later',
              buttonNegative: 'Cancel',
              buttonPositive: 'OK',
            },
          );

          if (
            granted !== PermissionsAndroid.RESULTS.GRANTED ||
            notificationGranted !== PermissionsAndroid.RESULTS.GRANTED
          ) {
            return false;
          }
        }

        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (err) {
        console.error('Permission request error:', err);
        return false;
      }
    }
    return true;
  }

  async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }

    console.log('StepCounterService: Initializing...');

    const hasPermission = await this.requestPermissions();
    if (!hasPermission) {
      Alert.alert(
        'Permission Required',
        'Please grant activity recognition permission for accurate step tracking.',
        [{text: 'OK'}],
      );
      return;
    }

    // Check sensor availability FIRST before starting service
    if (
      Platform.OS === 'android' &&
      StepCounterModule &&
      StepCounterModule.checkSensorAvailability
    ) {
      try {
        const sensorInfo = await StepCounterModule.checkSensorAvailability();
        console.log('Sensor info:', sensorInfo);

        if (sensorInfo.sensorType === 'none') {
          Alert.alert(
            '⚠️ Sensors Not Supported',
            'Your device does not have step counting sensors. This feature requires hardware sensor support.',
            [{text: 'OK'}],
          );
          return;
        }
      } catch (error) {
        console.error('Error checking sensor availability:', error);
      }
    }

    // Load today's saved steps
    await this.loadTodayData();

    // Listen for step count updates from foreground service
    DeviceEventEmitter.addListener('stepCountUpdate', (event: any) => {
      this.handleStepUpdate(event);
    });

    // Listen for service status updates
    DeviceEventEmitter.addListener('serviceStatusUpdate', (event: any) => {
      console.log('Service status:', event.status);
    });

    // Start foreground service for real tracking
    this.startForegroundService();

    this.initialized = true;
  }

  private startForegroundService(): void {
    if (
      Platform.OS === 'android' &&
      StepCounterModule &&
      StepCounterModule.startStepCounting
    ) {
      try {
        StepCounterModule.startStepCounting();
        console.log('Foreground service started - REAL step tracking active');
      } catch (error) {
        console.error('Error starting foreground service:', error);
        Alert.alert(
          'Error',
          'Could not start step tracking service. Please restart the app.',
          [{text: 'OK'}],
        );
      }
    } else {
      Alert.alert(
        'Not Supported',
        'Step tracking is not available on this device.',
      );
    }
  }

  private async loadTodayData(): Promise<void> {
    try {
      const today = new Date().toISOString().split('T')[0];
      const storedData = await AsyncStorage.getItem(`@steps_${today}`);

      if (storedData) {
        const data: DailyStepData = JSON.parse(storedData);
        this.currentSteps = data.steps;
        this.lastMilestoneNotified = data.steps - (data.steps % 1000); // Track last milestone
        console.log('Loaded today steps:', this.currentSteps);
      } else {
        this.currentSteps = 0;
        this.lastMilestoneNotified = 0;
      }
    } catch (error) {
      console.error('Error loading step data:', error);
      this.currentSteps = 0;
    }
  }

  private async saveStepData(steps: number): Promise<void> {
    try {
      const today = new Date().toISOString().split('T')[0];
      const distance = steps * 0.78;
      const calories = await this.calculateCalories(steps);

      const dailyData: DailyStepData = {
        date: today,
        steps: steps,
        distance: distance,
        calories: calories,
        activeMinutes: 0,
        timestamp: Date.now(),
      };

      await AsyncStorage.setItem(`@steps_${today}`, JSON.stringify(dailyData));

      // Notify listeners
      if (this.stepCountListener) {
        this.stepCountListener(dailyData);
      }
    } catch (error) {
      console.error('Error saving step data:', error);
    }
  }

  private async handleStepUpdate(event: any): Promise<void> {
    const newSteps = event.steps;

    // Only process if steps increased
    if (newSteps <= this.currentSteps) {
      return;
    }

    const previousSteps = this.currentSteps;
    this.currentSteps = newSteps;

    console.log(
      `Steps update: ${previousSteps} → ${this.currentSteps} (+${
        newSteps - previousSteps
      })`,
    );

    // Save data
    await this.saveStepData(this.currentSteps);

    // Check for milestone notifications
    await this.checkMilestones();
  }

  private async checkMilestones(): Promise<void> {
    const milestones = [
      1000, 2500, 5000, 7500, 10000, 12500, 15000, 17500, 20000,
    ];

    for (const milestone of milestones) {
      if (
        this.currentSteps >= milestone &&
        this.lastMilestoneNotified < milestone
      ) {
        this.lastMilestoneNotified = milestone;
        console.log(`🎯 MILESTONE: ${milestone} steps reached!`);
        await notificationService.triggerMilestoneNotification(
          this.currentSteps,
        );
        break;
      }
    }
  }

  async calculateCalories(steps: number): Promise<number> {
    try {
      const profile = await getUserProfile();
      const weight = profile.weight || 70;
      // Real calorie calculation: ~0.04 kcal per step for average person
      return Math.round(steps * 0.04 * 10) / 10;
    } catch (error) {
      return Math.round(steps * 0.04 * 10) / 10;
    }
  }

  stopTracking(): void {
    console.log('StepCounterService: stopTracking()');

    if (
      Platform.OS === 'android' &&
      StepCounterModule &&
      StepCounterModule.stopStepCounting
    ) {
      try {
        StepCounterModule.stopStepCounting();
      } catch (error) {
        console.error('Error stopping step counter:', error);
      }
    }

    DeviceEventEmitter.removeAllListeners('stepCountUpdate');
    DeviceEventEmitter.removeAllListeners('serviceStatusUpdate');
    this.initialized = false;
  }

  onStepCountUpdate(listener: (data: DailyStepData) => void): void {
    this.stepCountListener = listener;
  }

  removeStepCountListener(): void {
    this.stepCountListener = null;
  }

  async getDailySteps(date: string): Promise<DailyStepData | null> {
    try {
      const data = await AsyncStorage.getItem(`@steps_${date}`);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('Error getting daily steps:', error);
      return null;
    }
  }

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
    const distance = ((steps * 0.78) / 1000).toFixed(2);
    const calories = todayData?.calories || 0;
    const activeMinutes = todayData?.activeMinutes || 0;
    const goalProgress = Math.min(100, (steps / 10000) * 100);

    return {
      steps,
      distance,
      calories,
      activeMinutes: Math.floor(activeMinutes),
      goalProgress,
    };
  }

  async resetTodaySteps(): Promise<void> {
    const today = new Date().toISOString().split('T')[0];
    this.currentSteps = 0;
    this.lastMilestoneNotified = 0;
    await this.saveStepData(0);
  }

  getCurrentSteps(): number {
    return this.currentSteps;
  }

  isTrackingActive(): boolean {
    return this.initialized;
  }
}

export default new StepCounterService();
