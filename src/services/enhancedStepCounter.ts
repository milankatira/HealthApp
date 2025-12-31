import {
  Platform,
  PermissionsAndroid,
  Alert,
  NativeModules,
  DeviceEventEmitter,
  AppState,
  AppStateStatus,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {getUserProfile} from '../utils/storage';
import backgroundTaskManager from './backgroundTaskManager';

let accelerometer: any = null;
let setUpdateIntervalForType: any = null;
let SensorTypes: any = null;

try {
  const sensors = require('react-native-sensors');
  accelerometer = sensors.accelerometer;
  setUpdateIntervalForType = sensors.setUpdateIntervalForType;
  SensorTypes = sensors.SensorTypes;
} catch (e) {}

const {StepCounterModule} = NativeModules as any;

export interface DailyStepData {
  date: string;
  steps: number;
  distance: number;
  calories: number;
  activeMinutes: number;
  timestamp: number;
  cadence: number;
  avgPace: number;
}

class EnhancedStepCounterService {
  private isTracking = false;
  private currentSteps = 0;
  private stepCountListener: ((data: DailyStepData) => void) | null = null;
  private lastResetDate = '';
  private trackingInterval: NodeJS.Timeout | null = null;
  private accelerometerSubscription: any = null;
  private appStateSubscription: any = null;
  private lastMilestoneNotified = 0;

  private accelData = {x: 0, y: 0, z: 0};
  private stepBuffer: number[] = [];
  private peakThreshold = 9.8;
  private stepCooldown = 250;
  private lastStepTimestamp = 0;
  private stepTimestamps: number[] = [];

  private isBackgroundMode = false;
  private syncInterval: NodeJS.Timeout | null = null;
  private foregroundPollInterval: NodeJS.Timeout | null = null;

  async requestPermissions(): Promise<boolean> {
    if (Platform.OS === 'android') {
      try {
        console.log(
          '[EnhancedStepCounter] Requesting both permissions together...',
        );

        // Check if permissions are already granted
        const activityCheck = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION as any,
        );

        let notificationCheck = true;
        if (parseInt(Platform.Version.toString()) >= 33) {
          notificationCheck = await PermissionsAndroid.check(
            PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS as any,
          );
        }

        // If both are already granted, return true immediately
        if (activityCheck && notificationCheck) {
          console.log('[EnhancedStepCounter] All permissions already granted');
          return true;
        }

        const permissions: string[] = [
          PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION,
        ];

        // Add notification permission for Android 13+ (API 33+)
        if (parseInt(Platform.Version.toString()) >= 33) {
          permissions.push(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
        }

        // Request all permissions at once (like modern apps)
        const results = await PermissionsAndroid.requestMultiple(
          permissions as any,
        );

        console.log('[EnhancedStepCounter] Permission results:', results);

        const activityResult =
          results[PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION];
        const activityGranted =
          activityResult === PermissionsAndroid.RESULTS.GRANTED ||
          activityCheck; // Also check if it was already granted

        if (!activityGranted) {
          console.log(
            '[EnhancedStepCounter] Physical Activity permission denied',
          );
          return false;
        }

        // Check notification permission (optional, don't fail if denied)
        if (parseInt(Platform.Version.toString()) >= 33) {
          const notificationResult =
            results[PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS];
          if (
            notificationResult !== PermissionsAndroid.RESULTS.GRANTED &&
            !notificationCheck
          ) {
            console.log(
              '[EnhancedStepCounter] Notifications permission denied (optional)',
            );
          } else {
            console.log(
              '[EnhancedStepCounter] Notifications permission granted',
            );
          }
        }

        console.log(
          '[EnhancedStepCounter] All permissions requested - step tracking ready',
        );
        return true;
      } catch (err) {
        console.error('[EnhancedStepCounter] Permission request error:', err);
        return false;
      }
    }
    return true;
  }

  async initialize(): Promise<void> {
    if (this.isTracking) {
      console.log('[EnhancedStepCounter] Already initialized, skipping...');
      return;
    }

    try {
      console.log(
        '[EnhancedStepCounter] Starting step counter initialization...',
      );

      // PERMISSIONS ARE ALREADY REQUESTED FROM HOMESCREEN - SKIP REQUESTING AGAIN
      console.log('[EnhancedStepCounter] Loading today data...');
      await this.loadTodayData();

      console.log('[EnhancedStepCounter] Setting up background job...');
      await this.setupBackgroundJob();

      console.log('[EnhancedStepCounter] Setting up app state listener...');
      this.setupAppStateListener();

      console.log('[EnhancedStepCounter] Adding native event listener...');
      DeviceEventEmitter.addListener(
        'stepCountUpdate',
        this.handleNativeStepUpdate.bind(this),
      );

      console.log('[EnhancedStepCounter] Starting tracking...');
      this.startTracking();

      console.log(
        '[EnhancedStepCounter] Checking StepCounterModule availability...',
      );
      if (StepCounterModule) {
        console.log(
          '[EnhancedStepCounter] StepCounterModule available:',
          !!StepCounterModule.startStepCounting,
        );
        if (StepCounterModule.refreshNotification) {
          setTimeout(() => {
            console.log('[EnhancedStepCounter] Refreshing notification...');
            StepCounterModule.refreshNotification();
          }, 2000);
        }
      } else {
        console.error('[EnhancedStepCounter] StepCounterModule is null!');
      }

      // Refresh from native immediately after starting
      setTimeout(() => {
        console.log(
          '[EnhancedStepCounter] Refreshing from native after start...',
        );
        this.refreshFromNative();
      }, 1000);

      // Start foreground polling if app is already in foreground
      if (!this.isBackgroundMode) {
        this.startForegroundPolling();
      }

      console.log(
        '[EnhancedStepCounter] Initialization completed successfully!',
      );
    } catch (error) {
      console.error('[EnhancedStepCounter] Initialization failed:', error);
    }
  }

  private async loadTodayData(): Promise<void> {
    try {
      const today = new Date().toISOString().split('T')[0];
      const storedData = await AsyncStorage.getItem(`@steps_${today}`);

      if (storedData) {
        const data: DailyStepData = JSON.parse(storedData);
        this.currentSteps = data.steps;
        this.lastResetDate = data.date;
        this.lastMilestoneNotified = data.steps - (data.steps % 1000);
      } else {
        this.currentSteps = 0;
        this.lastResetDate = today;
        this.lastMilestoneNotified = 0;
      }
    } catch (error) {
      this.currentSteps = 0;
    }
  }

  private async setupBackgroundJob(): Promise<void> {
    await backgroundTaskManager.initializeBackgroundMode();
  }

  private setupAppStateListener(): void {
    this.appStateSubscription = AppState.addEventListener(
      'change',
      this.handleAppStateChange.bind(this),
    );
  }

  private handleAppStateChange(nextAppState: AppStateStatus): void {
    if (nextAppState === 'background') {
      this.enterBackgroundMode();
    } else if (nextAppState === 'active') {
      this.enterForegroundMode();
    }
  }

  private enterBackgroundMode(): void {
    this.isBackgroundMode = true;

    if (this.accelerometerSubscription) {
      this.accelerometerSubscription.unsubscribe();
      this.accelerometerSubscription = null;
    }

    // Stop foreground polling when app goes to background
    this.stopForegroundPolling();

    backgroundTaskManager.enterBackgroundMode();
  }

  private enterForegroundMode(): void {
    this.isBackgroundMode = false;

    if (
      this.isTracking &&
      !this.accelerometerSubscription &&
      this.trackingInterval === null
    ) {
      this.startAccelerometerTracking();
    }

    backgroundTaskManager.enterForegroundMode();

    // Refresh immediately when entering foreground
    this.refreshFromNative();

    // Start periodic polling for real-time updates when app is open
    this.startForegroundPolling();
  }

  startTracking(): void {
    console.log('[EnhancedStepCounter] startTracking called');

    const today = new Date().toISOString().split('T')[0];
    if (this.lastResetDate !== today) {
      this.currentSteps = 0;
      this.lastResetDate = today;
      this.lastMilestoneNotified = 0;
      console.log('[EnhancedStepCounter] Reset for new day:', today);
    }

    console.log(
      '[EnhancedStepCounter] StepCounterModule available:',
      !!StepCounterModule,
    );
    console.log(
      '[EnhancedStepCounter] StepCounterModule.startStepCounting available:',
      !!(StepCounterModule && StepCounterModule.startStepCounting),
    );

    if (StepCounterModule && StepCounterModule.startStepCounting) {
      try {
        console.log(
          '[EnhancedStepCounter] Calling StepCounterModule.startStepCounting()',
        );
        StepCounterModule.startStepCounting();
        this.isTracking = true;
        console.log(
          '[EnhancedStepCounter] Native service started successfully',
        );
        return;
      } catch (error) {
        console.error(
          '[EnhancedStepCounter] Failed to start native service:',
          error,
        );
      }
    } else {
      console.warn(
        '[EnhancedStepCounter] Using fallback tracking (no native module)',
      );
    }

    this.isTracking = true;
  }

  private startAccelerometerTracking(): void {
    try {
      if (!setUpdateIntervalForType || !accelerometer || !SensorTypes) {
        throw new Error('Sensors not available');
      }

      setUpdateIntervalForType(SensorTypes.accelerometer, 50);

      this.accelerometerSubscription = accelerometer.subscribe(
        this.handleAccelerometerData.bind(this),
      );
    } catch (error) {}
  }

  private handleAccelerometerData({
    x,
    y,
    z,
  }: {
    x: number;
    y: number;
    z: number;
  }): void {
    this.accelData = {x, y, z};
    const magnitude = Math.sqrt(x * x + y * y + z * z);
    this.detectStepFromAccelerometer(magnitude);
  }

  private detectStepFromAccelerometer(magnitude: number): void {
    const currentTime = Date.now();

    this.stepBuffer.push(magnitude);
    if (this.stepBuffer.length > 5) {
      this.stepBuffer.shift();
    }

    const avgMagnitude =
      this.stepBuffer.reduce((a, b) => a + b, 0) / this.stepBuffer.length;

    const adaptiveThreshold = this.peakThreshold + (avgMagnitude - 9.8) * 0.5;

    if (
      magnitude > adaptiveThreshold &&
      currentTime - this.lastStepTimestamp > this.stepCooldown
    ) {
      this.lastStepTimestamp = currentTime;
      this.stepTimestamps.push(currentTime);

      const oneMinuteAgo = currentTime - 60000;
      this.stepTimestamps = this.stepTimestamps.filter(t => t > oneMinuteAgo);

      this.updateSteps(this.currentSteps + 1);
    }
  }

  private handleNativeStepUpdate(event: any): void {
    if (event && event.steps !== undefined) {
      console.log(
        '[EnhancedStepCounter] Received native step update:',
        event.steps,
      );
      this.updateSteps(event.steps);
    }
  }

  private updateSteps(stepCount: number): void {
    console.log(
      '[EnhancedStepCounter] updateSteps called with:',
      stepCount,
      'current:',
      this.currentSteps,
    );

    // Always update if stepCount is greater, or if currentSteps is 0 (initial load)
    if (stepCount >= this.currentSteps || this.currentSteps === 0) {
      const previousSteps = this.currentSteps;
      this.currentSteps = stepCount;

      const distance = this.calculateDistance(this.currentSteps);
      const cadence = this.getCurrentCadence();
      const activeMinutes = this.calculateActiveMinutes();
      const avgPace = this.calculateAveragePace();

      this.calculateCalories(this.currentSteps).then(calories => {
        this.saveStepData({
          steps: this.currentSteps,
          distance: distance,
          calories: calories,
          cadence: cadence,
          activeMinutes: activeMinutes,
          avgPace: avgPace,
          timestamp: Date.now(),
        });
      });

      this.checkMilestone(previousSteps, stepCount);
    } else {
      console.log(
        '[EnhancedStepCounter] Skipping update - stepCount',
        stepCount,
        'is less than current',
        this.currentSteps,
      );
    }
  }

  private checkMilestone(previousSteps: number, currentSteps: number): void {
    const milestoneStep = 1000;
    const previousMilestone = Math.floor(previousSteps / milestoneStep);
    const currentMilestone = Math.floor(currentSteps / milestoneStep);

    if (currentMilestone > previousMilestone && currentMilestone > 0) {
      this.lastMilestoneNotified = currentMilestone * milestoneStep;

      if (StepCounterModule && StepCounterModule.onMilestoneReached) {
        try {
          StepCounterModule.onMilestoneReached(this.lastMilestoneNotified);
        } catch (error) {}
      }
    }
  }

  private calculateDistance(steps: number): number {
    return steps * 0.78;
  }

  private async calculateCalories(steps: number): Promise<number> {
    try {
      const profile = await getUserProfile();
      const weight = profile.weight || 70;
      const caloriesPerStepPerKg = 0.00057;
      return steps * weight * caloriesPerStepPerKg;
    } catch (error) {
      return steps * 0.04;
    }
  }

  private getCurrentCadence(): number {
    const recentSteps = this.stepTimestamps.length;
    return recentSteps;
  }

  private calculateActiveMinutes(): number {
    const activeSteps = this.stepTimestamps.filter((_, index) => {
      if (index === 0) return false;
      const interval =
        this.stepTimestamps[index] - this.stepTimestamps[index - 1];
      return interval < 600;
    }).length;

    return activeSteps > 0 ? 1 : 0;
  }

  private calculateAveragePace(): number {
    const distanceKm = this.calculateDistance(this.currentSteps) / 1000;
    if (distanceKm === 0) return 0;

    const cadence = this.getCurrentCadence();
    if (cadence === 0) return 0;

    const totalMinutes = (this.currentSteps / cadence) * 60;
    return totalMinutes / distanceKm;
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
          activeMinutes: 0,
          cadence: 0,
          avgPace: 0,
          timestamp: Date.now(),
          ...data,
        };
      }

      await AsyncStorage.setItem(`@steps_${today}`, JSON.stringify(dailyData));

      if (this.stepCountListener) {
        this.stepCountListener(dailyData);
      }
    } catch (error) {}
  }

  stopTracking(): void {
    if (!this.isTracking) return;

    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }

    this.stopForegroundPolling();

    DeviceEventEmitter.removeAllListeners('stepCountUpdate');

    if (this.accelerometerSubscription) {
      this.accelerometerSubscription.unsubscribe();
      this.accelerometerSubscription = null;
    }

    if (StepCounterModule && StepCounterModule.stopStepCounting) {
      try {
        StepCounterModule.stopStepCounting();
      } catch (error) {}
    }

    if (StepCounterModule && StepCounterModule.stopBackgroundService) {
      try {
        StepCounterModule.stopBackgroundService();
      } catch (error) {}
    }

    backgroundTaskManager.stopBackgroundMode();

    if (this.appStateSubscription) {
      this.appStateSubscription.remove();
      this.appStateSubscription = null;
    }

    this.isTracking = false;
  }

  getCurrentSteps(): number {
    return this.currentSteps;
  }

  async getTodayStats(): Promise<{
    steps: number;
    distance: string;
    calories: number;
    activeMinutes: number;
    cadence: number;
    avgPace: string;
    goalProgress: number;
  }> {
    const today = new Date().toISOString().split('T')[0];
    const todayData = await this.getDailySteps(today);

    const steps = todayData?.steps || this.currentSteps || 0;
    const distance = ((steps * 0.78) / 1000).toFixed(2);
    const calories = todayData?.calories || 0;
    const activeMinutes = todayData?.activeMinutes || 0;
    const cadence = todayData?.cadence || 0;
    const avgPace = todayData?.avgPace ? todayData.avgPace.toFixed(1) : '0.0';

    const goalProgress = Math.min(100, (steps / 10000) * 100);

    return {
      steps,
      distance,
      calories,
      activeMinutes: Math.floor(activeMinutes),
      cadence,
      avgPace: `${avgPace} min/km`,
      goalProgress,
    };
  }

  async refreshFromNative(): Promise<void> {
    if (StepCounterModule && StepCounterModule.getCurrentSteps) {
      try {
        const steps = await StepCounterModule.getCurrentSteps();
        console.log(
          '[EnhancedStepCounter] Polling steps from native:',
          steps,
          'current:',
          this.currentSteps,
        );
        // Update if steps are greater OR if currentSteps is 0 (initial load)
        if (steps >= this.currentSteps || this.currentSteps === 0) {
          console.log(
            '[EnhancedStepCounter] Polling found new/updated steps:',
            steps,
            'current:',
            this.currentSteps,
          );
          this.updateSteps(steps);
        }
      } catch (error) {
        console.error('[EnhancedStepCounter] Error polling steps:', error);
      }
    }

    if (StepCounterModule && StepCounterModule.refreshNotification) {
      try {
        StepCounterModule.refreshNotification();
      } catch (error) {}
    }
  }

  private startForegroundPolling(): void {
    // Stop any existing polling
    this.stopForegroundPolling();

    // Poll every 2 seconds when app is in foreground for real-time updates
    this.foregroundPollInterval = setInterval(() => {
      if (!this.isBackgroundMode && this.isTracking) {
        this.refreshFromNative();
      }
    }, 2000);

    console.log('[EnhancedStepCounter] Started foreground polling');
  }

  private stopForegroundPolling(): void {
    if (this.foregroundPollInterval) {
      clearInterval(this.foregroundPollInterval);
      this.foregroundPollInterval = null;
      console.log('[EnhancedStepCounter] Stopped foreground polling');
    }
  }

  async getDailySteps(date: string): Promise<DailyStepData | null> {
    try {
      const data = await AsyncStorage.getItem(`@steps_${date}`);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      return null;
    }
  }

  onStepCountUpdate(listener: (data: DailyStepData) => void): void {
    this.stepCountListener = listener;
  }

  removeStepCountListener(): void {
    this.stepCountListener = null;
  }

  isTrackingActive(): boolean {
    return this.isTracking;
  }

  async checkServiceStatus(): Promise<{
    isRunning: boolean;
    hasModule: boolean;
    currentSteps: number;
  }> {
    const hasModule = !!(
      StepCounterModule && StepCounterModule.isServiceRunning
    );
    let isRunning = false;

    if (hasModule) {
      try {
        isRunning = await StepCounterModule.isServiceRunning();
      } catch (error) {
        console.error(
          '[EnhancedStepCounter] Error checking service status:',
          error,
        );
      }
    }

    return {
      isRunning,
      hasModule,
      currentSteps: this.currentSteps,
    };
  }
}

export default new EnhancedStepCounterService();
