import {Platform, NativeModules} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const {StepCounterModule} = NativeModules as any;

export class BackgroundTaskManager {
  private static instance: BackgroundTaskManager;
  private isBackgroundMode = false;
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private lastHeartbeat = 0;

  static getInstance(): BackgroundTaskManager {
    if (!BackgroundTaskManager.instance) {
      BackgroundTaskManager.instance = new BackgroundTaskManager();
    }
    return BackgroundTaskManager.instance;
  }

  async initializeBackgroundMode(): Promise<void> {
    console.log('Initializing background task manager');

    // Save tracking state
    await this.setTrackingEnabled(true);

    // Start heartbeat
    this.startHeartbeat();

    // Request background permissions for Android
    if (Platform.OS === 'android') {
      await this.requestAndroidBackgroundPermissions();
    }
  }

  private async requestAndroidBackgroundPermissions(): Promise<void> {
    if (StepCounterModule && StepCounterModule.requestBackgroundPermissions) {
      try {
        await StepCounterModule.requestBackgroundPermissions();
      } catch (error) {
        console.error('Failed to request background permissions:', error);
      }
    }
  }

  enterBackgroundMode(): void {
    console.log('Entering background mode');
    this.isBackgroundMode = true;

    // Start native background service
    if (StepCounterModule && StepCounterModule.startBackgroundService) {
      try {
        StepCounterModule.startBackgroundService();
      } catch (error) {
        console.error('Failed to start background service:', error);
      }
    }

    // Start periodic sync
    this.startPeriodicSync();
  }

  enterForegroundMode(): void {
    console.log('Entering foreground mode');
    this.isBackgroundMode = false;

    // Stop background service
    if (StepCounterModule && StepCounterModule.stopBackgroundService) {
      try {
        StepCounterModule.stopBackgroundService();
      } catch (error) {
        console.error('Failed to stop background service:', error);
      }
    }

    // Stop periodic sync
    this.stopPeriodicSync();
  }

  private startHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }

    this.heartbeatInterval = setInterval(() => {
      this.lastHeartbeat = Date.now();
      this.performHeartbeat();
    }, 30000); // Every 30 seconds
  }

  private performHeartbeat(): void {
    // This keeps the app alive in background
    if (this.isBackgroundMode) {
      console.log('Background heartbeat');

      // Check if service is still running
      if (StepCounterModule && StepCounterModule.isServiceRunning) {
        StepCounterModule.isServiceRunning((running: boolean) => {
          if (!running) {
            console.log('Service stopped, restarting...');
            this.restartBackgroundService();
          }
        });
      }
    }
  }

  private restartBackgroundService(): void {
    if (StepCounterModule && StepCounterModule.startBackgroundService) {
      try {
        StepCounterModule.startBackgroundService();
      } catch (error) {
        console.error('Failed to restart background service:', error);
      }
    }
  }

  private startPeriodicSync(): void {
    // Sync data every 5 minutes in background
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }

    this.heartbeatInterval = setInterval(() => {
      this.syncBackgroundData();
    }, 300000); // 5 minutes
  }

  private stopPeriodicSync(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  private async syncBackgroundData(): Promise<void> {
    try {
      console.log('Syncing background data');

      // Get current steps from native service
      if (StepCounterModule && StepCounterModule.getCurrentSteps) {
        StepCounterModule.getCurrentSteps((steps: number) => {
          console.log('Background sync - current steps:', steps);
          // Save to storage
          this.saveBackgroundSteps(steps);
        });
      }
    } catch (error) {
      console.error('Background sync failed:', error);
    }
  }

  private async saveBackgroundSteps(steps: number): Promise<void> {
    try {
      const today = new Date().toISOString().split('T')[0];
      const key = `@steps_${today}`;

      const existingData = await AsyncStorage.getItem(key);
      let data: any = {};

      if (existingData) {
        data = JSON.parse(existingData);
      }

      data.steps = steps;
      data.timestamp = Date.now();

      await AsyncStorage.setItem(key, JSON.stringify(data));
    } catch (error) {
      console.error('Failed to save background steps:', error);
    }
  }

  private async setTrackingEnabled(enabled: boolean): Promise<void> {
    try {
      await AsyncStorage.setItem('@tracking_enabled', JSON.stringify(enabled));
    } catch (error) {
      console.error('Failed to save tracking state:', error);
    }
  }

  async isTrackingEnabled(): Promise<boolean> {
    try {
      const enabled = await AsyncStorage.getItem('@tracking_enabled');
      return enabled ? JSON.parse(enabled) : false;
    } catch (error) {
      console.error('Failed to get tracking state:', error);
      return false;
    }
  }

  async stopBackgroundMode(): Promise<void> {
    console.log('Stopping background mode');

    this.isBackgroundMode = false;

    // Stop heartbeat
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }

    // Stop background service
    if (StepCounterModule && StepCounterModule.stopBackgroundService) {
      try {
        StepCounterModule.stopBackgroundService();
      } catch (error) {
        console.error('Failed to stop background service:', error);
      }
    }

    // Update tracking state
    await this.setTrackingEnabled(false);
  }

  getLastHeartbeat(): number {
    return this.lastHeartbeat;
  }

  isInBackgroundMode(): boolean {
    return this.isBackgroundMode;
  }
}

export default BackgroundTaskManager.getInstance();
