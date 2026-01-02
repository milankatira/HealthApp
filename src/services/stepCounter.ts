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
        return false;
      }
    }
    return true;
  }

  async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }

    const hasPermission = await this.requestPermissions();
    if (!hasPermission) {
      Alert.alert(
        'Permission Required',
        'Please grant activity recognition permission for accurate step tracking.',
        [{text: 'OK'}],
      );
      return;
    }

    if (
      Platform.OS === 'android' &&
      StepCounterModule &&
      StepCounterModule.checkSensorAvailability
    ) {
      try {
        const sensorInfo = await StepCounterModule.checkSensorAvailability();

        if (sensorInfo.sensorType === 'none') {
          Alert.alert(
            'Sensors Not Supported',
            'Your device does not have step counting sensors. This feature requires hardware sensor support.',
            [{text: 'OK'}],
          );
          return;
        }
      } catch (error) {}
    }

    await this.loadTodayData();

    DeviceEventEmitter.addListener('stepCountUpdate', (event: any) => {
      this.handleStepUpdate(event);
    });

    DeviceEventEmitter.addListener('serviceStatusUpdate', (event: any) => {});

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
      } catch (error) {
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
        this.lastMilestoneNotified = data.steps - (data.steps % 1000);
      } else {
        this.currentSteps = 0;
        this.lastMilestoneNotified = 0;
      }
    } catch (error) {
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

      if (this.stepCountListener) {
        this.stepCountListener(dailyData);
      }
    } catch (error) {}
  }

  private async handleStepUpdate(event: any): Promise<void> {
    const newSteps = event.steps;

    if (newSteps <= this.currentSteps) {
      return;
    }

    const previousSteps = this.currentSteps;
    this.currentSteps = newSteps;

    await this.saveStepData(this.currentSteps);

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
      return Math.round(steps * 0.04 * 10) / 10;
    } catch (error) {
      return Math.round(steps * 0.04 * 10) / 10;
    }
  }

  stopTracking(): void {
    if (
      Platform.OS === 'android' &&
      StepCounterModule &&
      StepCounterModule.stopStepCounting
    ) {
      try {
        StepCounterModule.stopStepCounting();
      } catch (error) {}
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
