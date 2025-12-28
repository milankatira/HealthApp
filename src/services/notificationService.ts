import notifee, { TimestampTrigger, TriggerType, RepeatFrequency, AndroidImportance } from '@notifee/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

class NotificationService {

    async requestPermission() {
        await notifee.requestPermission();
    }

    async createChannel() {
        await notifee.createChannel({
            id: 'health-updates',
            name: 'Health Updates',
            importance: AndroidImportance.HIGH,
        });
    }

    // Triggered when steps >= 6000
    async triggerMilestoneNotification(currentSteps: number) {
        const today = new Date().toISOString().split('T')[0];
        const hasNotifiedKey = `@notified_6000_${today}`;

        try {
            const hasNotified = await AsyncStorage.getItem(hasNotifiedKey);
            if (hasNotified === 'true') {
                return; // Already notified today
            }

            // Create Channel if not exists
            await this.createChannel();

            // Display Notification
            await notifee.displayNotification({
                title: '🎉 Goal Crushed!',
                body: `You've hit ${currentSteps} steps! Keep up the great work! 🚀`,
                android: {
                    channelId: 'health-updates',
                    smallIcon: 'ic_launcher', // Default icon, assuming standard setup
                    pressAction: {
                        id: 'default',
                    },
                },
            });

            // Mark as notified
            await AsyncStorage.setItem(hasNotifiedKey, 'true');

        } catch (error) {
            console.error('Milestone notification error:', error);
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
