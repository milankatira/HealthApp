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
      title: 'First Steps! 🚀',
      messages: [
        "You've taken the first 1,000 steps toward a healthier you!",
        "1,000 steps down! You're building amazing habits!",
        'The journey of a thousand steps begins with one! Keep going!',
      ],
      emoji: '🚀',
    },
    {
      steps: 2500,
      title: 'Getting Stronger! 💪',
      messages: [
        "2,500 steps! You're 25% closer to your daily goal!",
        'Your dedication is showing! 2,500 steps completed!',
        'Every step counts toward a better you!',
      ],
      emoji: '💪',
    },
    {
      steps: 5000,
      title: 'Halfway Champion! 🏃',
      messages: [
        "5,000 steps! You're halfway to greatness!",
        'Halfway there! Your persistence is inspiring!',
        "5,000 steps - you're unstoppable! Keep the pace!",
      ],
      emoji: '🏃',
    },
    {
      steps: 7500,
      title: 'On Fire! 🔥',
      messages: [
        '7,500 steps! The finish line is in sight!',
        '75% complete! You are absolutely crushing it!',
        'So close to the finish line! Give it everything!',
      ],
      emoji: '🔥',
    },
    {
      steps: 10000,
      title: 'GOAL MASTER! 🏆',
      messages: [
        "🎉 10,000 STEPS! You did it! You're a champion!",
        'Incredible achievement! Goal reached!',
        'You just completed 10,000 steps - legendary!',
      ],
      emoji: '🏆',
    },
    {
      steps: 12500,
      title: 'Beyond Amazing! 🌟',
      messages: [
        "12,500 steps! You've exceeded expectations!",
        'Above and beyond! 125% of your goal completed!',
        'Your dedication is truly inspiring!',
      ],
      emoji: '🌟',
    },
    {
      steps: 15000,
      title: 'Step Legend! 👑',
      messages: [
        "15,000 steps! You're a walking legend! 👑",
        'Incredible achievement! 15,000 steps!',
        'Legendary status unlocked! 15K steps!',
      ],
      emoji: '👑',
    },
    {
      steps: 20000,
      title: 'Superhuman! ⚡',
      messages: [
        "20,000 steps! You're in a league of your own!",
        'Mind-blowing! 20K steps completed!',
        'Superhuman effort! You are unstoppable!',
      ],
      emoji: '⚡',
    },
  ];

  private notifiedMilestones: Set<number> = new Set();
  private lastNotificationDate = '';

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

      if (today !== this.lastNotificationDate) {
        this.notifiedMilestones.clear();
        this.lastNotificationDate = today;
      }

      let milestone: Milestone | undefined;
      for (const m of this.milestones) {
        if (currentSteps >= m.steps && !this.notifiedMilestones.has(m.steps)) {
          milestone = m;
          break;
        }
      }

      if (!milestone) return;

      await this.createChannel('milestone-alerts');

      const messageIndex = Math.floor(
        Math.random() * milestone.messages.length,
      );
      const message = milestone.messages[messageIndex];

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

      this.notifiedMilestones.add(milestone.steps);
    } catch (error) {}
  }

  async scheduleDailyProgress() {
    try {
      await this.createChannel();

      const now = new Date();
      const target = new Date();
      target.setHours(18, 0, 0, 0);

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
          body: 'Time to check your progress! How did you do today? 💪',
          android: {
            channelId: 'health-updates',
            pressAction: {
              id: 'default',
            },
          },
        },
        trigger,
      );
    } catch (error) {}
  }

  async cancelAllNotifications(): Promise<void> {
    try {
      await notifee.cancelAllNotifications();
      this.notifiedMilestones.clear();
    } catch (error) {}
  }
}

export default new NotificationService();
