import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, SafeAreaView, ScrollView } from 'react-native';
import GoogleFit, { BucketUnit } from 'react-native-google-fit';

const ProgressScreen = () => {
    const [weeklyData, setWeeklyData] = useState<any[]>([]);

    useEffect(() => {
        const fetchWeeklyData = async () => {
            const now = new Date();
            // Start of day 6 days ago (total 7 days including today)
            const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6, 0, 0, 0, 0);

            const options = {
                startDate: start.toISOString(),
                endDate: now.toISOString(),
                bucketUnit: BucketUnit.DAY,
                bucketInterval: 1,
            };

            console.log('--- FETCH WEEKLY DATA ---');
            console.log('Range:', options.startDate, 'to', options.endDate);

            try {
                const results = await GoogleFit.getDailyStepCountSamples(options);
                if (results && results.length > 0) {
                    // Similar priority logic as HomeScreen
                    const mergedSource = results.find(s => s.source === 'com.google.android.gms:merge_step_deltas');
                    const estimatedSource = results.find(s => s.source === 'com.google.android.gms:estimated_steps');
                    const dataSource = mergedSource || estimatedSource || results[0];

                    const steps = dataSource.steps || [];
                    console.log('Processed Weekly Steps:', JSON.stringify(steps, null, 2));
                    setWeeklyData(steps);
                }
            } catch (err) {
                console.error('Error fetching weekly data:', err);
            }
        };

        fetchWeeklyData();
    }, []);

    const getDayName = (date: Date) => {
        return date.toLocaleDateString('en-US', { weekday: 'short' });
    };

    const renderChart = () => {
        // Create a map of the last 7 days
        const last7Days: { date: Date; dayName: string; value: number; }[] = [];
        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            date.setHours(0, 0, 0, 0);
            last7Days.push({
                date: date,
                dayName: getDayName(date),
                value: 0
            });
        }

        // Map data to the correct days
        weeklyData.forEach(item => {
            const itemDate = new Date(item.date || item.startDate);
            const dayEntry = last7Days.find(d =>
                d.date.getDate() === itemDate.getDate() &&
                d.date.getMonth() === itemDate.getMonth()
            );
            if (dayEntry) {
                dayEntry.value = item.value || 0;
            }
        });

        return (
            <View style={styles.chart}>
                {last7Days.map((day, index) => {
                    // Simple calculation: 10,000 steps = 150px height
                    // Ensure at least 10px height if there are any steps so it's visible
                    const barHeight = day.value > 0
                        ? Math.max(10, (day.value / 10000) * 150)
                        : 5;

                    const isToday = index === 6;
                    return (
                        <View key={index} style={styles.barColumn}>
                            <View style={[
                                styles.bar,
                                {
                                    height: Math.min(150, barHeight),
                                    backgroundColor: isToday ? '#A855F7' : 'rgba(168, 85, 247, 0.5)'
                                }
                            ]} />
                            <Text style={styles.barLabel}>{day.dayName}</Text>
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
                        <View style={styles.badge}>
                            <Text style={styles.badgeEmoji}>🏅</Text>
                            <Text style={styles.badgeLabel}>Early Bird</Text>
                        </View>
                        <View style={styles.badge}>
                            <Text style={styles.badgeEmoji}>🔥</Text>
                            <Text style={styles.badgeLabel}>3 Day Streak</Text>
                        </View>
                        <View style={styles.badge}>
                            <Text style={styles.badgeEmoji}>💎</Text>
                            <Text style={styles.badgeLabel}>Goal Getter</Text>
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
        paddingTop: 10,
    },
    barColumn: {
        alignItems: 'center',
        flex: 1,
    },
    bar: {
        width: 12,
        backgroundColor: '#A855F7',
        borderRadius: 6,
    },
    barLabel: {
        color: 'rgba(255, 255, 255, 0.5)',
        fontSize: 10,
        marginTop: 8,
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
});

export default ProgressScreen;
