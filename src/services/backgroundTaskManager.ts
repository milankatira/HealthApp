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
    await this.setTrackingEnabled(true);
    this.startHeartbeat();

    if (Platform.OS === 'android') {
      await this.requestAndroidBackgroundPermissions();
    }
  }

  private async requestAndroidBackgroundPermissions(): Promise<void> {
    if (StepCounterModule && StepCounterModule.requestBackgroundPermissions) {
      try {
        await StepCounterModule.requestBackgroundPermissions();
      } catch (error) {}
    }
  }

  enterBackgroundMode(): void {
    this.isBackgroundMode = true;

    if (StepCounterModule && StepCounterModule.startBackgroundService) {
      try {
        StepCounterModule.startBackgroundService();
      } catch (error) {}
    }

    this.startPeriodicSync();
  }

  enterForegroundMode(): void {
    this.isBackgroundMode = false;

    if (StepCounterModule && StepCounterModule.stopBackgroundService) {
      try {
        StepCounterModule.stopBackgroundService();
      } catch (error) {}
    }

    this.stopPeriodicSync();
  }

  private startHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }

    this.heartbeatInterval = setInterval(() => {
      this.lastHeartbeat = Date.now();
      this.performHeartbeat();
    }, 30000);
  }

  private performHeartbeat(): void {
    if (this.isBackgroundMode) {
      if (StepCounterModule && StepCounterModule.isServiceRunning) {
        StepCounterModule.isServiceRunning((running: boolean) => {
          if (!running) {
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
      } catch (error) {}
    }
  }

  private startPeriodicSync(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }

    this.heartbeatInterval = setInterval(() => {
      this.syncBackgroundData();
    }, 300000);
  }

  private stopPeriodicSync(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  private async syncBackgroundData(): Promise<void> {
    try {
      if (StepCounterModule && StepCounterModule.getCurrentSteps) {
        StepCounterModule.getCurrentSteps((steps: number) => {
          this.saveBackgroundSteps(steps);
        });
      }
    } catch (error) {}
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
    } catch (error) {}
  }

  private async setTrackingEnabled(enabled: boolean): Promise<void> {
    try {
      await AsyncStorage.setItem('@tracking_enabled', JSON.stringify(enabled));
    } catch (error) {}
  }

  async isTrackingEnabled(): Promise<boolean> {
    try {
      const enabled = await AsyncStorage.getItem('@tracking_enabled');
      return enabled ? JSON.parse(enabled) : false;
    } catch (error) {
      return false;
    }
  }

  async stopBackgroundMode(): Promise<void> {
    this.isBackgroundMode = false;

    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }

    if (StepCounterModule && StepCounterModule.stopBackgroundService) {
      try {
        StepCounterModule.stopBackgroundService();
      } catch (error) {}
    }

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
