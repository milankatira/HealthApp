import React, { useState, useEffect, useCallback } from 'react';
import { StyleSheet, View, Text, SafeAreaView, ScrollView, TouchableOpacity } from 'react-native';
import GoogleFit, { BucketUnit } from 'react-native-google-fit';
import { getUserGoals } from '../utils/storage';

const ProgressScreen = () => {
    const [weeklyData, setWeeklyData] = useState<any[]>([]);
    const [selectedDayIndex, setSelectedDayIndex] = useState<number | null>(null);
    const [goals, setGoals] = useState({ steps: 10000, calories: 500 });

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
    const isStreakAchieved = dailyStats.slice(4, 7).every(day => day.achieved); // Last 3 days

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
                                <View style={styles.tooltip}>
                                    <Text style={styles.tooltipText}>{day.value.toLocaleString()}</Text>
                                </View>
                            )}
                            <TouchableOpacity
                                activeOpacity={0.7}
                                onPressIn={() => setSelectedDayIndex(index)}
                                onPressOut={() => setSelectedDayIndex(null)}
                                style={[styles.barTouchable, { height: 150 }]}
                            >
                                <View style={[
                                    styles.bar,
                                    {
                                        height: Math.max(6, barHeight),
                                        backgroundColor: isToday || isSelected ? '#A855F7' : 'rgba(168, 85, 247, 0.4)',
                                        shadowOpacity: isSelected ? 0.5 : 0,
                                        shadowRadius: 5,
                                        elevation: isSelected ? 3 : 0,
                                    }
                                ]} />
                            </TouchableOpacity>
                            <Text style={[styles.barLabel, isToday && styles.todayLabel]}>{day.dayName}</Text>
                        </View>
                    );
                })}
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>Weekly Progress</Text>
                <Text style={styles.subtitle}>Your activity over the last 7 days</Text>
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent}>
                <View style={styles.chartContainer}>
                    {renderChart()}
                </View>

                <View style={styles.statsSection}>
                    <Text style={styles.sectionTitle}>Achievements</Text>
                    <View style={styles.badgeRow}>
                        <View style={[styles.badge, !isGoalGetter && styles.badgeUnearned]}>
                            <Text style={[styles.badgeEmoji, !isGoalGetter && styles.emojiUnearned]}>💎</Text>
                            <Text style={styles.badgeLabel}>Goal Getter</Text>
                        </View>
                        <View style={[styles.badge, !isStreakAchieved && styles.badgeUnearned]}>
                            <Text style={[styles.badgeEmoji, !isStreakAchieved && styles.emojiUnearned]}>🔥</Text>
                            <Text style={styles.badgeLabel}>3 Day Streak</Text>
                        </View>
                        <View style={[styles.badge, !isApexWalker && styles.badgeUnearned]}>
                            <Text style={[styles.badgeEmoji, !isApexWalker && styles.emojiUnearned]}>�</Text>
                            <Text style={styles.badgeLabel}>Apex Walker</Text>
                        </View>
                    </View>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0F172A',
    },
    header: {
        padding: 20,
        marginTop: 10,
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#FFFFFF',
    },
    subtitle: {
        fontSize: 16,
        color: 'rgba(255, 255, 255, 0.6)',
        marginTop: 4,
    },
    scrollContent: {
        padding: 20,
    },
    chartContainer: {
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        borderRadius: 24,
        padding: 20,
        marginBottom: 24,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
    },
    chart: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        height: 180,
        paddingTop: 30, // Space for tooltips
    },
    barColumn: {
        alignItems: 'center',
        flex: 1,
        position: 'relative',
    },
    barTouchable: {
        width: '100%',
        alignItems: 'center',
        justifyContent: 'flex-end',
    },
    bar: {
        width: 14,
        backgroundColor: '#A855F7',
        borderRadius: 7,
    },
    barLabel: {
        color: 'rgba(255, 255, 255, 0.5)',
        fontSize: 10,
        marginTop: 8,
    },
    todayLabel: {
        color: '#A855F7',
        fontWeight: 'bold',
    },
    tooltip: {
        position: 'absolute',
        top: -25,
        backgroundColor: '#A855F7',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        zIndex: 10,
    },
    tooltipText: {
        color: '#FFFFFF',
        fontSize: 10,
        fontWeight: 'bold',
    },
    noDataContainer: {
        height: 180,
        justifyContent: 'center',
        alignItems: 'center',
    },
    noDataText: {
        color: 'rgba(255, 255, 255, 0.4)',
        textAlign: 'center',
    },
    statsSection: {
        marginTop: 10,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#FFFFFF',
        marginBottom: 16,
    },
    badgeRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    badge: {
        width: '30%',
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        borderRadius: 16,
        padding: 16,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
    },
    badgeEmoji: {
        fontSize: 32,
        marginBottom: 8,
    },
    badgeLabel: {
        fontSize: 11,
        color: '#FFFFFF',
        textAlign: 'center',
        fontWeight: '600',
    },
    badgeUnearned: {
        opacity: 0.3,
        borderColor: 'rgba(255, 255, 255, 0.05)',
    },
    emojiUnearned: {
        opacity: 0.5,
    },
});

export default ProgressScreen;
