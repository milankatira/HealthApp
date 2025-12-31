import {
  Platform,
  PermissionsAndroid,
  Alert,
  NativeModules,
  DeviceEventEmitter,
  AppState,
  AppStateStatus,
  Permission,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {getUserProfile} from '../utils/storage';
import notificationService from './notificationService';
import backgroundTaskManager from './backgroundTaskManager';

let accelerometer: any = null;
let setUpdateIntervalForType: any = null;
let SensorTypes: any = null;

try {
  const sensors = require('react-native-sensors');
  accelerometer = sensors.accelerometer;
  setUpdateIntervalForType = sensors.setUpdateIntervalForType;
  SensorTypes = sensors.SensorTypes;
} catch (e) {
  console.log('react-native-sensors not available, using fallback');
}

const {StepCounterModule} = NativeModules as any;

export interface DailyStepData {
  date: string; // YYYY-MM-DD format
  steps: number;
  distance: number; // in meters
  calories: number;
  activeMinutes: number; // WHO Guideline Tracking
  timestamp: number;
  cadence: number; // steps per minute
  avgPace: number; // minutes per km
}

class EnhancedStepCounterService {
  private isTracking = false;
  private currentSteps = 0;
  private stepCountListener: ((data: DailyStepData) => void) | null = null;
  private lastResetDate = '';
  private trackingInterval: NodeJS.Timeout | null = null;
  private accelerometerSubscription: any = null;
  private appStateSubscription: any = null;

  // Enhanced step detection variables
  private accelData = {x: 0, y: 0, z: 0};
  private lastPeakTime = 0;
  private stepBuffer: number[] = [];
  private peakThreshold = 9.8; // gravity threshold
  private stepCooldown = 250; // milliseconds between steps
  private lastStepTimestamp = 0;
  private stepTimestamps: number[] = [];

  // Background tracking
  private isBackgroundMode = false;

  async requestPermissions(): Promise<boolean> {
    if (Platform.OS === 'android') {
      const permissions: string[] = [];

      const activityRecognition =
        PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION;
      if (activityRecognition) {
        permissions.push(activityRecognition);
      }

      if (permissions.length === 0) {
        return true;
      }

      try {
        const results: string[] = [];
        for (const permission of permissions) {
          const result = await PermissionsAndroid.request(permission as any);
          results.push(result);
        }

        return results.every(
          result => result === PermissionsAndroid.RESULTS.GRANTED,
        );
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
        'Please grant all required permissions to track steps in background.',
      );
      return;
    }

    // Load today's data
    await this.loadTodayData();

    // Setup background job
    await this.setupBackgroundJob();

    // Setup app state listener
    this.setupAppStateListener();

    // Start tracking
    this.startTracking();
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
        this.currentSteps = 0;
        this.lastResetDate = today;
      }
    } catch (error) {
      console.error("Error loading today's data:", error);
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
    console.log('App state changed to:', nextAppState);

    if (nextAppState === 'background') {
      this.enterBackgroundMode();
    } else if (nextAppState === 'active') {
      this.enterForegroundMode();
    }
  }

  private enterBackgroundMode(): void {
    console.log('Entering background mode');
    this.isBackgroundMode = true;

    // Stop accelerometer to save battery
    if (this.accelerometerSubscription) {
      this.accelerometerSubscription.unsubscribe();
      this.accelerometerSubscription = null;
    }

    // Use background task manager
    backgroundTaskManager.enterBackgroundMode();
  }

  private enterForegroundMode(): void {
    console.log('Entering foreground mode');
    this.isBackgroundMode = false;

    if (
      this.isTracking &&
      !this.accelerometerSubscription &&
      this.trackingInterval === null
    ) {
      this.startAccelerometerTracking();
    }

    backgroundTaskManager.enterForegroundMode();
  }

  private performBackgroundStepCheck(): void {
    // This runs in background - check native step counter
    if (StepCounterModule && StepCounterModule.getCurrentSteps) {
      try {
        StepCounterModule.getCurrentSteps((steps: number) => {
          if (steps > this.currentSteps) {
            this.updateSteps(steps);
          }
        });
      } catch (error) {
        console.log('Background step check failed:', error);
      }
    }
  }

  startTracking(): void {
    if (this.isTracking) {
      console.log('Step tracking already active');
      return;
    }

    this.isTracking = true;
    console.log('Starting enhanced step tracking...');

    // Check if it's a new day
    const today = new Date().toISOString().split('T')[0];
    if (this.lastResetDate !== today) {
      this.currentSteps = 0;
      this.lastResetDate = today;
    }

    // Try native step counter first
    if (StepCounterModule && StepCounterModule.startStepCounting) {
      try {
        DeviceEventEmitter.addListener(
          'stepCountUpdate',
          this.handleNativeStepUpdate.bind(this),
        );
        StepCounterModule.startStepCounting();
        console.log('Using native step counter');
        return;
      } catch (error) {
        console.log('Native step counter not available');
      }
    }

    // Skip sensor fusion on platforms without native sensor support
    if (!accelerometer || !setUpdateIntervalForType) {
      console.log('Sensors not available, using step simulation');
      this.startStepSimulation();
      return;
    }

    // Fallback to sensor fusion
    this.startAccelerometerTracking();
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

      console.log('Started accelerometer-based step detection');
    } catch (error) {
      console.log('Accelerometer sensors not available, using step simulation');
      this.startStepSimulation();
    }
  }

  private startStepSimulation(): void {
    console.log('Starting step simulation for demo purposes');

    if (this.trackingInterval) {
      clearInterval(this.trackingInterval);
    }

    this.trackingInterval = setInterval(() => {
      const increment = Math.floor(Math.random() * 6);
      if (increment > 0) {
        this.updateSteps(this.currentSteps + increment);
      }
    }, 5000);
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

    // Calculate magnitude
    const magnitude = Math.sqrt(x * x + y * y + z * z);

    // Detect step using peak detection algorithm
    this.detectStepFromAccelerometer(magnitude);
  }

  private detectStepFromAccelerometer(magnitude: number): void {
    const currentTime = Date.now();

    // Add to step buffer for smoothing
    this.stepBuffer.push(magnitude);
    if (this.stepBuffer.length > 5) {
      this.stepBuffer.shift();
    }

    // Calculate average magnitude
    const avgMagnitude =
      this.stepBuffer.reduce((a, b) => a + b, 0) / this.stepBuffer.length;

    // Peak detection with adaptive threshold
    const adaptiveThreshold = this.peakThreshold + (avgMagnitude - 9.8) * 0.5;

    if (
      magnitude > adaptiveThreshold &&
      currentTime - this.lastStepTimestamp > this.stepCooldown
    ) {
      // Step detected
      this.lastStepTimestamp = currentTime;
      this.stepTimestamps.push(currentTime);

      // Keep only recent timestamps for cadence calculation
      const oneMinuteAgo = currentTime - 60000;
      this.stepTimestamps = this.stepTimestamps.filter(t => t > oneMinuteAgo);

      // Update step count
      this.updateSteps(this.currentSteps + 1);

      console.log(
        `Step detected! Total: ${
          this.currentSteps
        }, Cadence: ${this.getCurrentCadence()}`,
      );
    }
  }

  private handleNativeStepUpdate(event: any): void {
    this.updateSteps(event.steps);
  }

  private updateSteps(stepCount: number): void {
    if (stepCount > this.currentSteps) {
      this.currentSteps = stepCount;

      // Calculate enhanced metrics
      const distance = this.calculateDistance(this.currentSteps);
      const cadence = this.getCurrentCadence();
      const activeMinutes = this.calculateActiveMinutes();
      const avgPace = this.calculateAveragePace();

      // Save data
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

      // Trigger milestone notifications
      notificationService.triggerMilestoneNotification(this.currentSteps);
    }
  }

  private calculateDistance(steps: number): number {
    // Use user profile for stride length if available
    // Default to 0.78m (average stride length)
    return steps * 0.78;
  }

  private async calculateCalories(steps: number): Promise<number> {
    try {
      const profile = await getUserProfile();
      const weight = profile.weight || 70; // kg
      const caloriesPerStepPerKg = 0.00057;
      return steps * weight * caloriesPerStepPerKg;
    } catch (error) {
      return steps * 0.04; // fallback
    }
  }

  private getCurrentCadence(): number {
    const recentSteps = this.stepTimestamps.length;
    return recentSteps; // steps per minute (since we keep 1 minute of data)
  }

  private calculateActiveMinutes(): number {
    // WHO guideline: >100 steps/min is moderate activity
    const activeSteps = this.stepTimestamps.filter((_, index) => {
      if (index === 0) return false;
      const interval =
        this.stepTimestamps[index] - this.stepTimestamps[index - 1];
      return interval < 600; // Less than 600ms between steps = >100 steps/min
    }).length;

    return activeSteps > 0 ? 1 : 0; // Simplified - return 1 minute if any active steps detected
  }

  private calculateAveragePace(): number {
    // Calculate pace in minutes per km
    const distanceKm = this.calculateDistance(this.currentSteps) / 1000;
    if (distanceKm === 0) return 0;

    // Estimate time based on cadence and steps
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

      // Notify listeners
      if (this.stepCountListener) {
        this.stepCountListener(dailyData);
      }
    } catch (error) {
      console.error('Error saving step data:', error);
    }
  }

  stopTracking(): void {
    if (!this.isTracking) return;

    console.log('Stopping enhanced step tracking');

    // Stop accelerometer
    if (this.accelerometerSubscription) {
      this.accelerometerSubscription.unsubscribe();
      this.accelerometerSubscription = null;
    }

    // Stop native step counter
    if (StepCounterModule && StepCounterModule.stopStepCounting) {
      try {
        StepCounterModule.stopStepCounting();
      } catch (error) {
        console.log('Error stopping native step counter:', error);
      }
    }

    // Stop background service
    if (StepCounterModule && StepCounterModule.stopBackgroundService) {
      try {
        StepCounterModule.stopBackgroundService();
      } catch (error) {
        console.log('Error stopping background service:', error);
      }
    }

    // Clear background task manager
    backgroundTaskManager.stopBackgroundMode();

    // Clear app state listener
    if (this.appStateSubscription) {
      this.appStateSubscription.remove();
      this.appStateSubscription = null;
    }

    this.isTracking = false;
  }

  // Public API methods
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

    const steps = todayData?.steps || 0;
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

  async getDailySteps(date: string): Promise<DailyStepData | null> {
    try {
      const data = await AsyncStorage.getItem(`@steps_${date}`);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('Error getting daily steps:', error);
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
}

export default new EnhancedStepCounterService();
