import React, { useState, useEffect, useCallback } from 'react';
import { StyleSheet, View, SafeAreaView, ScrollView, RefreshControl, Platform } from 'react-native';
import { Text, Card, useTheme, Surface, IconButton, Divider } from 'react-native-paper';
import Animated, { FadeInDown, FadeInUp, Layout, SlideInRight } from 'react-native-reanimated';
import _MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
const MaterialCommunityIcons = _MaterialCommunityIcons as any;
import GoogleFit, { BucketUnit } from 'react-native-google-fit';
import { getUserGoals } from '../utils/storage';

const ProgressScreen = () => {
    const theme = useTheme();
    const [weeklyData, setWeeklyData] = useState<any[]>([]);
    const [selectedDayIndex, setSelectedDayIndex] = useState<number | null>(null);
    const [goals, setGoals] = useState({ steps: 10000, calories: 500 });
    const [refreshing, setRefreshing] = useState(false);

    const fetchWeeklyData = useCallback(async () => {
        const userGoals = await getUserGoals();
        setGoals(userGoals);

        const now = new Date();
        const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6, 0, 0, 0, 0);

        const options = {
            startDate: start.toISOString(),
            endDate: now.toISOString(),
            bucketUnit: BucketUnit.DAY,
            bucketInterval: 1,
        };

        if (!GoogleFit.isAuthorized) return;

        try {
            const results = await GoogleFit.getDailyStepCountSamples(options);
            if (results && results.length > 0) {
                const mergedSource = results.find(s => s.source === 'com.google.android.gms:merge_step_deltas');
                const estimatedSource = results.find(s => s.source === 'com.google.android.gms:estimated_steps');
                const dataSource = mergedSource || estimatedSource || results[0];
                setWeeklyData(dataSource.steps || []);
            }
        } catch (err) {
            console.error('Error fetching weekly data:', err);
        }
    }, []);

    useEffect(() => {
        fetchWeeklyData();
    }, [fetchWeeklyData]);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await fetchWeeklyData();
        setRefreshing(false);
    }, [fetchWeeklyData]);

    const getDayName = (date: Date) => {
        return date.toLocaleDateString('en-US', { weekday: 'short' });
    };

    const processDays = () => {
        const days: { date: Date; dayName: string; value: number; achieved: boolean }[] = [];
        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            date.setHours(0, 0, 0, 0);

            const stepEntry = weeklyData.find(item => {
                const itemDate = new Date(item.date || item.startDate);
                return itemDate.getDate() === date.getDate() && itemDate.getMonth() === date.getMonth();
            });

            const value = stepEntry ? (stepEntry.value || 0) : 0;
            days.push({
                date,
                dayName: getDayName(date),
                value,
                achieved: value >= goals.steps
            });
        }
        return days;
    };

    const dailyStats = processDays();
    const today = dailyStats[6];

    // Achievements calculation
    const isGoalGetter = today.achieved;
    const isApexWalker = today.value >= goals.steps * 1.5;
    const isStreakAchieved = dailyStats.slice(4, 7).every(day => day.achieved);

    const renderChart = () => {
        const peakSteps = Math.max(...dailyStats.map(d => d.value));
        const chartMax = Math.max(peakSteps, goals.steps, 5000);

        return (
            <View style={styles.chart}>
                {dailyStats.map((day, index) => {
                    const barHeight = (day.value / chartMax) * 150;
                    const isToday = index === 6;
                    const isSelected = selectedDayIndex === index;

                    return (
                        <View key={index} style={styles.barColumn}>
                            {isSelected && (
                                <Animated.View entering={FadeInUp} style={styles.tooltip}>
                                    <Text style={styles.tooltipText}>{day.value.toLocaleString()}</Text>
                                </Animated.View>
                            )}
                            <View style={[styles.barTouchable, { height: 150 }]}>
                                <Animated.View
                                    entering={FadeInUp.delay(index * 100).duration(800)}
                                    style={[
                                        styles.bar,
                                        {
                                            height: Math.max(8, barHeight),
                                            backgroundColor: isToday || isSelected ? theme.colors.primary : 'rgba(45, 212, 191, 0.2)',
                                        }
                                    ]}
                                />
                            </View>
                            <Text style={[styles.barLabel, isToday && { color: theme.colors.primary, fontWeight: 'bold' }]}>
                                {day.dayName}
                            </Text>
                        </View>
                    );
                })}
            </View>
        );
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <View style={styles.header}>
                <Text variant="headlineMedium" style={styles.title}>Weekly Progress</Text>
                <Text variant="bodyMedium" style={styles.subtitle}>Your activity over the last 7 days</Text>
            </View>

            <ScrollView
                contentContainerStyle={styles.scrollContent}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.primary} />}
            >
                <Animated.View entering={FadeInDown.duration(800)} style={styles.chartCardWrapper}>
                    <Surface style={styles.chartCard} elevation={2}>
                        <View style={styles.chartHeader}>
                            <Text variant="titleMedium">Step Activity</Text>
                            <IconButton icon="information-outline" size={20} onPress={() => { }} />
                        </View>
                        {renderChart()}
                    </Surface>
                </Animated.View>

                <View style={styles.statsSection}>
                    <Text variant="titleLarge" style={styles.sectionTitle}>Achievements</Text>
                    <View style={styles.badgeRow}>
                        <AchievementBadge
                            earned={isGoalGetter}
                            icon="diamond-stone"
                            label="Goal Getter"
                            delay={400}
                        />
                        <AchievementBadge
                            earned={isStreakAchieved}
                            icon="fire"
                            label="3 Day Streak"
                            color="#F43F5E"
                            delay={600}
                        />
                        <AchievementBadge
                            earned={isApexWalker}
                            icon="rocket-launch"
                            label="Apex Walker"
                            color="#A855F7"
                            delay={800}
                        />
                    </View>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
};

interface AchievementBadgeProps {
    earned: boolean;
    icon: string;
    label: string;
    color?: string;
    delay: number;
}

const AchievementBadge = ({ earned, icon, label, color, delay }: AchievementBadgeProps) => {
    const theme = useTheme();
    const activeColor = color || theme.colors.primary;

    return (
        <Animated.View entering={SlideInRight.delay(delay).springify()} style={styles.badgeWrapper}>
            <Surface style={[styles.badge, !earned && styles.badgeUnearned]} elevation={earned ? 2 : 0}>
                <MaterialCommunityIcons
                    name={icon}
                    size={32}
                    color={earned ? activeColor : 'rgba(255, 255, 255, 0.2)'}
                />
                <Text variant="labelSmall" style={[styles.badgeLabel, !earned && { opacity: 0.4 }]}>{label}</Text>
            </Surface>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        padding: 24,
        paddingTop: Platform.OS === 'ios' ? 20 : 60,
    },
    title: {
        fontWeight: '900',
        color: '#FFFFFF',
    },
    subtitle: {
        opacity: 0.6,
        color: '#FFFFFF',
        marginTop: 4,
    },
    scrollContent: {
        padding: 24,
        paddingTop: 0,
    },
    chartCardWrapper: {
        marginBottom: 32,
    },
    chartCard: {
        borderRadius: 28,
        padding: 24,
        backgroundColor: '#1E293B',
    },
    chartHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    chart: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        height: 180,
    },
    barColumn: {
        alignItems: 'center',
        flex: 1,
    },
    barTouchable: {
        width: '100%',
        alignItems: 'center',
        justifyContent: 'flex-end',
    },
    bar: {
        width: 12,
        borderRadius: 6,
    },
    barLabel: {
        fontSize: 10,
        marginTop: 12,
        opacity: 0.5,
        color: '#FFFFFF',
    },
    tooltip: {
        position: 'absolute',
        top: -30,
        backgroundColor: '#2DD4BF',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        zIndex: 10,
    },
    tooltipText: {
        color: '#0F172A',
        fontSize: 10,
        fontWeight: 'bold',
    },
    statsSection: {
        marginTop: 8,
    },
    sectionTitle: {
        fontWeight: 'bold',
        marginBottom: 20,
        color: '#FFFFFF',
    },
    badgeRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    badgeWrapper: {
        width: '31%',
    },
    badge: {
        borderRadius: 20,
        padding: 16,
        alignItems: 'center',
        backgroundColor: '#1E293B',
        height: 100,
        justifyContent: 'center',
    },
    badgeUnearned: {
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.05)',
    },
    badgeLabel: {
        marginTop: 8,
        textAlign: 'center',
        fontWeight: 'bold',
        color: '#FFFFFF',
    },
});

export default ProgressScreen;
