import {Platform, PermissionsAndroid, Alert, Linking} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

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

    // Load saved settings
    await this.loadSettings();

    // Check and request necessary permissions
    if (Platform.OS === 'android') {
      await this.checkAndroidBatteryOptimizations();
    }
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

  private async checkAndroidBatteryOptimizations(): Promise<void> {
    if (typeof Platform.Version === 'number' && Platform.Version >= 23) {
      try {
        // Check if battery optimizations are ignored
        const hasPermission = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
        );

        if (!hasPermission && this.settings.ignoreBatteryOptimizations) {
          await this.requestIgnoreBatteryOptimizations();
        }
      } catch (error) {
        console.error('Error checking battery optimizations:', error);
      }
    }
  }

  private async requestIgnoreBatteryOptimizations(): Promise<void> {
    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
      );

      if (granted === PermissionsAndroid.RESULTS.GRANTED) {
        console.log('Battery optimization permission granted');
        this.openBatteryOptimizationSettings();
      } else {
        console.log('Battery optimization permission denied');
        this.showBatteryOptimizationDialog();
      }
    } catch (error) {
      console.error('Error requesting battery optimization permission:', error);
    }
  }

  private openBatteryOptimizationSettings(): void {
    Alert.alert(
      'Battery Optimization',
      'To ensure accurate step tracking in background, please disable battery optimization for this app.',
      [
        {
          text: 'Open Settings',
          onPress: () => {
            if (Platform.OS === 'android') {
              Linking.openSettings();
            }
          },
        },
        {
          text: 'Later',
          style: 'cancel',
        },
      ],
    );
  }

  private showBatteryOptimizationDialog(): void {
    Alert.alert(
      'Battery Optimization Recommended',
      'For the best step tracking experience, we recommend disabling battery optimization. This may affect battery life slightly but ensures accurate tracking.',
      [
        {
          text: 'Enable',
          onPress: () => {
            Linking.openSettings();
          },
        },
        {
          text: 'Skip',
          style: 'cancel',
        },
      ],
    );
  }

  // Adaptive sensor frequency based on activity and battery level
  getSensorFrequency(): number {
    if (!this.settings.adaptiveFrequency) {
      return this.settings.highAccuracyMode ? 50 : 100; // ms
    }

    const now = new Date();
    const hour = now.getHours();

    // Night mode - reduce frequency
    if (this.settings.nightMode && (hour >= 22 || hour <= 6)) {
      return 500; // 500ms at night
    }

    // Daytime normal frequency
    return this.settings.highAccuracyMode ? 50 : 100; // ms
  }

  // Background task frequency based on settings
  getBackgroundTaskFrequency(): number {
    if (!this.settings.allowBackgroundActivity) {
      return 0; // No background tasks
    }

    if (this.settings.adaptiveFrequency) {
      const now = new Date();
      const hour = now.getHours();

      // Night mode - less frequent background checks
      if (this.settings.nightMode && (hour >= 22 || hour <= 6)) {
        return 600000; // 10 minutes
      }
    }

    return 300000; // 5 minutes normal
  }

  // Wake lock duration based on settings
  getWakeLockDuration(): number {
    if (!this.settings.allowBackgroundActivity) {
      return 0;
    }

    if (this.settings.adaptiveFrequency) {
      const now = new Date();
      const hour = now.getHours();

      // Night mode - minimal wake lock
      if (this.settings.nightMode && (hour >= 22 || hour <= 6)) {
        return 60000; // 1 minute
      }
    }

    return 600000; // 10 minutes normal
  }

  // Update settings
  async updateSetting<K extends keyof BatteryOptimizationSettings>(
    key: K,
    value: BatteryOptimizationSettings[K],
  ): Promise<void> {
    this.settings[key] = value;
    await this.saveSettings();

    // If battery optimization setting changed, check permissions
    if (key === 'ignoreBatteryOptimizations' && Platform.OS === 'android') {
      await this.checkAndroidBatteryOptimizations();
    }
  }

  // Get current settings
  getSettings(): BatteryOptimizationSettings {
    return {...this.settings};
  }

  // Check if background activity is allowed
  isBackgroundActivityAllowed(): boolean {
    return this.settings.allowBackgroundActivity;
  }

  // Check if high accuracy mode is enabled
  isHighAccuracyMode(): boolean {
    return this.settings.highAccuracyMode;
  }

  // Check if adaptive frequency is enabled
  isAdaptiveFrequencyEnabled(): boolean {
    return this.settings.adaptiveFrequency;
  }

  // Check if night mode is enabled
  isNightModeEnabled(): boolean {
    return this.settings.nightMode;
  }

  // Get battery optimization recommendations
  async getBatteryOptimizationRecommendations(): Promise<string[]> {
    const recommendations: string[] = [];

    if (!this.settings.ignoreBatteryOptimizations) {
      recommendations.push(
        'Enable "Ignore Battery Optimizations" for better background tracking',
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

  // Optimize for current battery level (if we could access it)
  optimizeForBatteryLevel(batteryLevel: number): void {
    if (!this.settings.adaptiveFrequency) return;

    if (batteryLevel < 20) {
      // Low battery - switch to power saving
      this.settings.highAccuracyMode = false;
      console.log('Switching to power saving mode due to low battery');
    } else if (batteryLevel > 80) {
      // High battery - can use high accuracy
      this.settings.highAccuracyMode = true;
      console.log('Switching to high accuracy mode with sufficient battery');
    }
  }

  // Reset to default settings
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
