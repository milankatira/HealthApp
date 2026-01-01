import {
  Platform,
  PermissionsAndroid,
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
  private todayActiveTimeMs = 0;
  private stepCountListeners: ((data: DailyStepData) => void)[] = [];
  private lastResetDate = '';
  private trackingInterval: NodeJS.Timeout | null = null;
  private accelerometerSubscription: any = null;
  private appStateSubscription: any = null;
  private lastMilestoneNotified = 0;

  private accelData = {x: 0, y: 0, z: 0};
  private filteredMagnitude = 0;
  private filterAlpha = 0.2;
  private stepBuffer: number[] = [];
  private peakThreshold = 9.8;
  private stepCooldown = 250;
  private lastStepTimestamp = 0;
  private stepTimestamps: number[] = [];
  private lastActiveCalcTimestamp = 0;
  private lastUpdateFromAccelerometer = false;

  private isBackgroundMode = false;
  private syncInterval: NodeJS.Timeout | null = null;
  private foregroundPollInterval: NodeJS.Timeout | null = null;
  private userWeightKg = 70;
  private userHeightCm = 170;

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

  private getLocalDateString(date: Date = new Date()): string {
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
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
      try {
        const profile = await getUserProfile();
        this.userWeightKg = profile.weight ?? 70;
        this.userHeightCm = profile.height ?? 170;
        console.log('[EnhancedStepCounter] Loaded user profile for metrics');
      } catch (e) {}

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
      const today = this.getLocalDateString();
      const storedData = await AsyncStorage.getItem(`@steps_${today}`);

      if (storedData) {
        const data: DailyStepData = JSON.parse(storedData);
        this.currentSteps = data.steps;
        this.todayActiveTimeMs = (data.activeMinutes || 0) * 60 * 1000;
        this.lastResetDate = data.date;
        this.lastMilestoneNotified = data.steps - (data.steps % 1000);
      } else {
        this.currentSteps = 0;
        this.todayActiveTimeMs = 0;
        this.lastResetDate = today;
        this.lastMilestoneNotified = 0;
      }
    } catch (error) {
      this.currentSteps = 0;
      this.todayActiveTimeMs = 0;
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

    const today = this.getLocalDateString();
    if (this.lastResetDate !== today) {
      this.currentSteps = 0;
      this.todayActiveTimeMs = 0;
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
    this.filteredMagnitude =
      this.filterAlpha * magnitude +
      (1 - this.filterAlpha) * this.filteredMagnitude;
    this.detectStepFromAccelerometer(this.filteredMagnitude);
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
    const walkThresholdMs = this.getDynamicWalkThresholdMs();

    if (
      magnitude > adaptiveThreshold &&
      currentTime - this.lastStepTimestamp > this.stepCooldown
    ) {
      this.lastUpdateFromAccelerometer = true;
      if (this.lastActiveCalcTimestamp > 0) {
        const diff = currentTime - this.lastActiveCalcTimestamp;
        if (diff < walkThresholdMs) {
          this.todayActiveTimeMs += diff;
        }
      }
      this.lastActiveCalcTimestamp = currentTime;
      this.lastStepTimestamp = currentTime;
      this.stepTimestamps.push(currentTime);
      this.updateSteps(this.currentSteps + 1);
    }
  }

  private getDynamicWalkThresholdMs(): number {
    const cadence = this.getCurrentCadence();
    if (cadence >= 130) return 2000;
    if (cadence >= 80) return 2500;
    return 3000;
  }

  private handleNativeStepUpdate(event: any): void {
    if (event && event.steps !== undefined) {
      console.log(
        '[EnhancedStepCounter] Received native step update:',
        event.steps,
      );
      if (event.activeMinutes !== undefined) {
        this.todayActiveTimeMs = Math.max(
          0,
          Math.floor(event.activeMinutes) * 60000,
        );
      } else {
        this.lastUpdateFromAccelerometer = false;
      }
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
    if (stepCount > this.currentSteps || this.currentSteps === 0) {
      const previousSteps = this.currentSteps;
      const stepDiff = stepCount - this.currentSteps;
      this.currentSteps = stepCount;

      // If step updates come from native service (no accelerometer intervals), estimate active time per step
      if (stepDiff > 0 && !this.lastUpdateFromAccelerometer) {
        this.todayActiveTimeMs += stepDiff * 600; // ~100 steps/min
      }

      const distance = this.calculateDistance(this.currentSteps);
      const cadence = this.getCurrentCadence();
      const activeMinutes = Math.floor(this.todayActiveTimeMs / 60000);
      const avgPace = this.calculateAveragePace();

      this.calculateCalories(this.currentSteps, activeMinutes).then(
        calories => {
          this.saveStepData({
            steps: this.currentSteps,
            distance: distance,
            calories: calories,
            cadence: cadence,
            activeMinutes: activeMinutes,
            avgPace: avgPace,
            timestamp: Date.now(),
          });
        },
      );

      this.checkMilestone(previousSteps, stepCount);
    } else if (stepCount < this.currentSteps) {
      // This case handles a day reset or a bug in the native module
      console.log(
        '[EnhancedStepCounter] Detected step count decrease. Resetting current steps.',
      );
      this.currentSteps = stepCount;
    } else {
      console.log(
        '[EnhancedStepCounter] Skipping update - stepCount',
        stepCount,
        'is not greater than current',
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
    const stepLengthM =
      this.userHeightCm && this.userHeightCm > 0
        ? (0.413 * this.userHeightCm) / 100
        : 0.78;
    return steps * stepLengthM;
  }

  private async calculateCalories(
    steps: number,
    activeMinutes: number,
  ): Promise<number> {
    try {
      const weight = this.userWeightKg || 70;
      if (activeMinutes && activeMinutes > 0) {
        const distanceKm = this.calculateDistance(steps) / 1000;
        const hours = activeMinutes / 60;
        const speedKmh = hours > 0 ? distanceKm / hours : 0;
        let MET = 3.5;
        if (speedKmh < 3) MET = 2.0;
        else if (speedKmh < 4) MET = 3.3;
        else if (speedKmh < 5.5) MET = 3.8;
        else if (speedKmh < 6.5) MET = 4.5;
        else MET = 6.0;
        return ((MET * 3.5 * weight) / 200) * activeMinutes;
      }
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

  private calculateAveragePace(): number {
    const distanceKm = this.calculateDistance(this.currentSteps) / 1000;
    if (distanceKm === 0) return 0;

    const activeMinutes = Math.floor(this.todayActiveTimeMs / 60000);
    if (activeMinutes === 0) return 0;

    // Pace = Minutes / Kilometers
    return activeMinutes / distanceKm;
  }

  private async saveStepData(data: Partial<DailyStepData>): Promise<void> {
    try {
      const today = this.getLocalDateString();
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

      this.stepCountListeners.forEach(listener => listener(dailyData));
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
    const today = this.getLocalDateString();
    const todayData = await this.getDailySteps(today);

    const steps = todayData?.steps || this.currentSteps || 0;
    const distance = (this.calculateDistance(steps) / 1000).toFixed(2);
    const activeMinutes =
      todayData?.activeMinutes || Math.floor(this.todayActiveTimeMs / 60000);
    const calories =
      todayData?.calories ??
      (await this.calculateCalories(steps, activeMinutes));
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

  async getStepsForDateRange(
    startDate: Date,
    endDate: Date,
  ): Promise<DailyStepData[]> {
    try {
      const keys: string[] = [];
      const dateMap: string[] = [];
      const current = new Date(startDate);
      const end = new Date(endDate);

      // Normalize dates to ensure full coverage
      current.setHours(0, 0, 0, 0);
      end.setHours(0, 0, 0, 0);

      while (current <= end) {
        const dateStr = this.getLocalDateString(current);
        keys.push(`@steps_${dateStr}`);
        dateMap.push(dateStr);
        current.setDate(current.getDate() + 1);
      }

      if (keys.length === 0) return [];

      const result = await AsyncStorage.multiGet(keys);

      return result.map(([_key, value], index) => {
        if (value) {
          return JSON.parse(value);
        }
        // Return empty data structure if no data exists for that day
        return {
          date: dateMap[index],
          steps: 0,
          distance: 0,
          calories: 0,
          activeMinutes: 0,
          cadence: 0,
          avgPace: 0,
          timestamp: new Date(dateMap[index]).getTime(),
        };
      });
    } catch (error) {
      console.error('[EnhancedStepCounter] Error fetching range:', error);
      return [];
    }
  }

  onStepCountUpdate(listener: (data: DailyStepData) => void): void {
    this.stepCountListeners.push(listener);
  }

  removeStepCountListener(listener?: (data: DailyStepData) => void): void {
    if (listener) {
      this.stepCountListeners = this.stepCountListeners.filter(
        l => l !== listener,
      );
    } else {
      this.stepCountListeners = [];
    }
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
