import {Platform, Alert, Linking, NativeModules} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const {PowerManagerModule} = NativeModules as any;

export interface BatteryOptimizationSettings {
  ignoreBatteryOptimizations: boolean;
  allowBackgroundActivity: boolean;
  highAccuracyMode: boolean;
  adaptiveFrequency: boolean;
  nightMode: boolean;
}

class BatteryOptimizationManager {
  private static instance: BatteryOptimizationManager;
  private settings: BatteryOptimizationSettings = {
    ignoreBatteryOptimizations: true,
    allowBackgroundActivity: true,
    highAccuracyMode: false,
    adaptiveFrequency: true,
    nightMode: true,
  };

  static getInstance(): BatteryOptimizationManager {
    if (!BatteryOptimizationManager.instance) {
      BatteryOptimizationManager.instance = new BatteryOptimizationManager();
    }
    return BatteryOptimizationManager.instance;
  }

  async initialize(): Promise<void> {
    console.log('Initializing battery optimization manager');
    await this.loadSettings();
  }

  private async loadSettings(): Promise<void> {
    try {
      const savedSettings = await AsyncStorage.getItem('@battery_settings');
      if (savedSettings) {
        this.settings = {...this.settings, ...JSON.parse(savedSettings)};
      }
    } catch (error) {
      console.error('Failed to load battery settings:', error);
    }
  }

  async saveSettings(): Promise<void> {
    try {
      await AsyncStorage.setItem(
        '@battery_settings',
        JSON.stringify(this.settings),
      );
    } catch (error) {
      console.error('Failed to save battery settings:', error);
    }
  }

  async checkAndRequestIgnoreBatteryOptimizations(): Promise<boolean> {
    if (Platform.OS !== 'android') {
      return true;
    }

    try {
      const isIgnoring = await this.isIgnoringBatteryOptimizations();

      if (!isIgnoring && this.settings.ignoreBatteryOptimizations) {
        return new Promise<boolean>(resolve => {
          Alert.alert(
            'Battery Optimization',
            'To ensure accurate step tracking even when the app is closed, please disable battery optimization for HealthApp.',
            [
              {
                text: 'Open Settings',
                onPress: () => {
                  this.openBatteryOptimizationSettings();
                  resolve(true);
                },
              },
              {
                text: 'Later',
                style: 'cancel',
                onPress: () => resolve(false),
              },
            ],
          );
        });
      }

      return isIgnoring;
    } catch (error) {
      console.error('Error checking battery optimizations:', error);
      return false;
    }
  }

  async isIgnoringBatteryOptimizations(): Promise<boolean> {
    if (Platform.OS !== 'android') {
      return true;
    }

    try {
      if (Platform.Version >= 23 && PowerManagerModule) {
        const isIgnoring =
          await PowerManagerModule.isIgnoringBatteryOptimizations();
        return isIgnoring;
      }
      return true;
    } catch (error) {
      return true;
    }
  }

  openBatteryOptimizationSettings(): void {
    try {
      if (Platform.OS === 'android') {
        Linking.openSettings();
      }
    } catch (error) {
      console.error('Error opening battery settings:', error);
    }
  }

  showBatteryOptimizationDialog(): void {
    Alert.alert(
      'Battery Optimization Recommended',
      'For the best step tracking experience, please disable battery optimization for HealthApp in your device settings.',
      [
        {
          text: 'Open Settings',
          onPress: () => this.openBatteryOptimizationSettings(),
        },
        {
          text: 'Skip',
          style: 'cancel',
        },
      ],
    );
  }

  getSensorFrequency(): number {
    if (!this.settings.adaptiveFrequency) {
      return this.settings.highAccuracyMode ? 50 : 100;
    }

    const hour = new Date().getHours();

    if (this.settings.nightMode && (hour >= 22 || hour <= 6)) {
      return 500;
    }

    return this.settings.highAccuracyMode ? 50 : 100;
  }

  getBackgroundTaskFrequency(): number {
    if (!this.settings.allowBackgroundActivity) {
      return 0;
    }

    if (this.settings.adaptiveFrequency) {
      const hour = new Date().getHours();

      if (this.settings.nightMode && (hour >= 22 || hour <= 6)) {
        return 600000;
      }
    }

    return 300000;
  }

  getWakeLockDuration(): number {
    if (!this.settings.allowBackgroundActivity) {
      return 0;
    }

    if (this.settings.adaptiveFrequency) {
      const hour = new Date().getHours();

      if (this.settings.nightMode && (hour >= 22 || hour <= 6)) {
        return 60000;
      }
    }

    return 600000;
  }

  async updateSetting<K extends keyof BatteryOptimizationSettings>(
    key: K,
    value: BatteryOptimizationSettings[K],
  ): Promise<void> {
    this.settings[key] = value;
    await this.saveSettings();

    if (key === 'ignoreBatteryOptimizations' && Platform.OS === 'android') {
      await this.checkAndRequestIgnoreBatteryOptimizations();
    }
  }

  getSettings(): BatteryOptimizationSettings {
    return {...this.settings};
  }

  isBackgroundActivityAllowed(): boolean {
    return this.settings.allowBackgroundActivity;
  }

  isHighAccuracyMode(): boolean {
    return this.settings.highAccuracyMode;
  }

  isAdaptiveFrequencyEnabled(): boolean {
    return this.settings.adaptiveFrequency;
  }

  isNightModeEnabled(): boolean {
    return this.settings.nightMode;
  }

  async getBatteryOptimizationRecommendations(): Promise<string[]> {
    const recommendations: string[] = [];

    try {
      const isIgnoring = await this.isIgnoringBatteryOptimizations();
      if (!isIgnoring && this.settings.ignoreBatteryOptimizations) {
        recommendations.push(
          'Enable "Ignore Battery Optimizations" for better background tracking',
        );
      }
    } catch (e) {
      recommendations.push(
        'Check "Ignore Battery Optimizations" settings for reliable tracking',
      );
    }

    if (!this.settings.allowBackgroundActivity) {
      recommendations.push(
        'Enable "Background Activity" for continuous step counting',
      );
    }

    if (!this.settings.adaptiveFrequency) {
      recommendations.push(
        'Enable "Adaptive Frequency" to save battery during inactivity',
      );
    }

    if (!this.settings.nightMode) {
      recommendations.push(
        'Enable "Night Mode" to reduce battery usage while sleeping',
      );
    }

    return recommendations;
  }

  optimizeForBatteryLevel(batteryLevel: number): void {
    if (!this.settings.adaptiveFrequency) return;

    if (batteryLevel < 20) {
      this.settings.highAccuracyMode = false;
      console.log('Switching to power saving mode due to low battery');
    } else if (batteryLevel > 80) {
      this.settings.highAccuracyMode = true;
      console.log('Switching to high accuracy mode with sufficient battery');
    }
  }

  async resetToDefaults(): Promise<void> {
    this.settings = {
      ignoreBatteryOptimizations: true,
      allowBackgroundActivity: true,
      highAccuracyMode: false,
      adaptiveFrequency: true,
      nightMode: true,
    };
    await this.saveSettings();
  }
}

export default BatteryOptimizationManager.getInstance();
