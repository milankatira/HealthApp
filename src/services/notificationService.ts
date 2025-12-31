import notifee, {
  TimestampTrigger,
  TriggerType,
  RepeatFrequency,
  AndroidImportance,
} from '@notifee/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface Milestone {
  steps: number;
  title: string;
  messages: string[];
  emoji: string;
}

class NotificationService {
  private milestones: Milestone[] = [
    {
      steps: 1000,
      title: 'Great Start! 🎯',
      messages: [
        "You've hit 1,000 steps! Keep the momentum going!",
        "First 1,000 steps done! You're on fire! 🔥",
        'Awesome start! 1,000 steps completed! 💪',
      ],
      emoji: '🎯',
    },
    {
      steps: 2500,
      title: 'Quarter Goal! 🌟',
      messages: [
        "2,500 steps! You're 25% to your daily goal!",
        'Great progress! 2,500 steps completed! ⭐',
        'Halfway to 5,000! Keep going! 🚶‍♂️',
      ],
      emoji: '🌟',
    },
    {
      steps: 5000,
      title: 'Halfway There! 🎉',
      messages: [
        "5,000 steps! You're halfway to your goal!",
        'Amazing! 5,000 steps completed! 🏃‍♀️',
        "Halfway done! You're crushing it! 💯",
      ],
      emoji: '🎉',
    },
    {
      steps: 7500,
      title: 'Almost There! 🏃‍♂️',
      messages: [
        '7,500 steps! Just 2,500 more to go!',
        "Fantastic! You're at 75% of your goal! ⚡",
        'So close! 7,500 steps completed! 🎯',
      ],
      emoji: '🏃‍♂️',
    },
    {
      steps: 10000,
      title: 'GOAL ACHIEVED! 🏆',
      messages: [
        "10,000 steps! Goal achieved! You're a champion! 🏆",
        'Congratulations! 10,000 steps completed! 🎊',
        'Amazing! Daily goal reached! You did it! 🌟',
      ],
      emoji: '🏆',
    },
    {
      steps: 12500,
      title: 'Above and Beyond! ⭐',
      messages: [
        "12,500 steps! You've exceeded your goal! 🌟",
        'Incredible! 125% of daily goal completed! ⚡',
        'Above and beyond! 12,500 steps! 🚀',
      ],
      emoji: '⭐',
    },
    {
      steps: 15000,
      title: 'Step Master! 👑',
      messages: [
        "15,000 steps! You're a walking legend! 👑",
        'Incredible! 15,000 steps achieved! 🏆',
        'Legendary! 15,000 steps completed! ⭐',
      ],
      emoji: '👑',
    },
  ];

  async requestPermission() {
    await notifee.requestPermission();
  }

  async createChannel(
    channelId: string = 'health-updates',
    importance: AndroidImportance = AndroidImportance.HIGH,
  ) {
    await notifee.createChannel({
      id: channelId,
      name: this.getChannelName(channelId),
      importance: importance,
    });
  }

  private getChannelName(channelId: string): string {
    const channelNames: {[key: string]: string} = {
      'health-updates': 'Health Updates',
      'milestone-alerts': 'Milestone Alerts',
      'daily-summary': 'Daily Summary',
      motivation: 'Motivation Boosts',
    };
    return channelNames[channelId] || 'Health Notifications';
  }

  async triggerMilestoneNotification(currentSteps: number) {
    try {
      const today = new Date().toISOString().split('T')[0];

      // Find the next milestone to notify about
      let milestone: Milestone | undefined;
      for (const m of this.milestones) {
        if (
          currentSteps >= m.steps &&
          !(await this.hasNotifiedToday(m.steps, today))
        ) {
          milestone = m;
          break;
        }
      }

      if (!milestone) return;

      // Create milestone channel
      await this.createChannel('milestone-alerts');

      // Select a random message for variety
      const messageIndex = Math.floor(
        Math.random() * milestone.messages.length,
      );
      const message = milestone.messages[messageIndex];

      // Display notification
      await notifee.displayNotification({
        title: milestone.title,
        body: message,
        android: {
          channelId: 'milestone-alerts',
          smallIcon: 'ic_launcher',
          largeIcon: 'ic_launcher',
          importance: AndroidImportance.HIGH,
          pressAction: {
            id: 'default',
          },
          actions: [
            {
              title: 'View Progress',
              pressAction: {
                id: 'view-progress',
              },
            },
          ],
        },
        ios: {
          categoryId: 'milestone-notification',
        },
      });

      // Mark as notified
      await this.markNotifiedToday(milestone.steps, today);

      // Schedule follow-up motivation if not at final goal
      if (currentSteps < 10000) {
        this.scheduleMotivationBoost();
      }
    } catch (error) {
      console.error('Milestone notification error:', error);
    }
  }

  private async hasNotifiedToday(
    milestoneSteps: number,
    today: string,
  ): Promise<boolean> {
    const key = `@notified_${milestoneSteps}_${today}`;
    const hasNotified = await AsyncStorage.getItem(key);
    return hasNotified === 'true';
  }

  private async markNotifiedToday(
    milestoneSteps: number,
    today: string,
  ): Promise<void> {
    const key = `@notified_${milestoneSteps}_${today}`;
    await AsyncStorage.setItem(key, 'true');
  }

  async scheduleMotivationBoost() {
    try {
      await this.createChannel('motivation', AndroidImportance.DEFAULT);

      // Schedule motivation boost for 30 minutes from now
      const triggerTime = Date.now() + 30 * 60 * 1000;

      const trigger: TimestampTrigger = {
        type: TriggerType.TIMESTAMP,
        timestamp: triggerTime,
      };

      const motivations = [
        'Time for a quick walk? Every step counts! 🚶‍♀️',
        "You're doing great! Keep moving! 💪",
        'How about a short walk to boost your step count? 🌟',
        'Every step is progress! Keep going! ⚡',
        'Your health journey continues! Take a walk! 🏃‍♂️',
      ];

      const randomMotivation =
        motivations[Math.floor(Math.random() * motivations.length)];

      await notifee.createTriggerNotification(
        {
          id: `motivation-${Date.now()}`,
          title: 'Keep Moving! 🚀',
          body: randomMotivation,
          android: {
            channelId: 'motivation',
            pressAction: {
              id: 'default',
            },
          },
        },
        trigger,
      );
    } catch (error) {
      console.error('Motivation boost scheduling error:', error);
    }
  }

  async sendInactivityReminder() {
    try {
      const today = new Date().toISOString().split('T')[0];
      const lastActivityKey = '@last_activity';
      const lastActivity = await AsyncStorage.getItem(lastActivityKey);

      if (!lastActivity) return;

      const lastActivityTime = parseInt(lastActivity);
      const timeSinceActivity = Date.now() - lastActivityTime;
      const twoHoursInMs = 2 * 60 * 60 * 1000;

      if (timeSinceActivity > twoHoursInMs) {
        await this.createChannel('health-updates');

        await notifee.displayNotification({
          title: 'Time to Move! 🚶‍♂️',
          body: "It's been a while since your last activity. A short walk would do wonders!",
          android: {
            channelId: 'health-updates',
            smallIcon: 'ic_launcher',
            importance: AndroidImportance.DEFAULT,
            pressAction: {
              id: 'default',
            },
          },
        });
      }
    } catch (error) {
      console.error('Inactivity reminder error:', error);
    }
  }

  async sendEveningSummary(steps: number, calories: number, distance: number) {
    try {
      await this.createChannel('daily-summary');

      const summaryTitle =
        steps >= 10000 ? '🏆 Amazing Day!' : '💪 Good Effort!';
      const summaryBody = `Today: ${steps.toLocaleString()} steps, ${calories.toFixed(
        0,
      )} calories, ${(distance / 1000).toFixed(2)} km`;

      await notifee.displayNotification({
        title: summaryTitle,
        body: summaryBody,
        android: {
          channelId: 'daily-summary',
          smallIcon: 'ic_launcher',
          importance: AndroidImportance.HIGH,
          pressAction: {
            id: 'default',
          },
        },
      });
    } catch (error) {
      console.error('Evening summary error:', error);
    }
  }

  // Call this once on App start
  async scheduleDailyProgress() {
    try {
      // Create Channel
      await this.createChannel();

      // Check if already scheduled to avoid duplicates (optional, but good practice)
      // For now, simpler to cancel all and re-schedule to ensure time is correct
      // await notifee.cancelNotification('daily-progress');

      // Calculate 6 PM today
      const now = new Date();
      const target = new Date();
      target.setHours(18, 0, 0, 0);

      // If it's already past 6 PM, schedule for tomorrow
      if (now.getTime() >= target.getTime()) {
        target.setDate(target.getDate() + 1);
      }

      const trigger: TimestampTrigger = {
        type: TriggerType.TIMESTAMP,
        timestamp: target.getTime(),
        repeatFrequency: RepeatFrequency.DAILY,
      };

      await notifee.createTriggerNotification(
        {
          id: 'daily-progress',
          title: '📅 Daily Check-in',
          body: 'Check your progress! Did you hit your 150-minute active goal today? 💪',
          android: {
            channelId: 'health-updates',
            pressAction: {
              id: 'default',
            },
          },
        },
        trigger,
      );

      console.log('Daily 6 PM notification scheduled');
    } catch (error) {
      console.error('Daily scheduling error:', error);
    }
  }
}

export default new NotificationService();
