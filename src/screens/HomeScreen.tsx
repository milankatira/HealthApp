import React, { useState, useEffect, useCallback } from 'react';
import {
    StyleSheet,
    ScrollView,
    View,
    Text,
    RefreshControl,
    SafeAreaView,
    StatusBar,
} from 'react-native';
import GoogleFit, { BucketUnit } from 'react-native-google-fit';
import ProgressRing from '../components/ProgressRing';
import StatCard from '../components/StatCard';
import { getUserGoals } from '../utils/storage';

const HomeScreen = () => {
    const [dailySteps, setDailySteps] = useState(0);
    const [dailyDistance, setDailyDistance] = useState(0);
    const [dailyCalories, setDailyCalories] = useState(0);
    const [goals, setGoals] = useState({ steps: 10000, calories: 500 });
    const [refreshing, setRefreshing] = useState(false);
    const [lastSync, setLastSync] = useState<string | null>(null);

    const fetchData = useCallback(async () => {
        const userGoals = await getUserGoals();
        setGoals(userGoals);

        // Calculate start of today in local time accurately
        const now = new Date();
        const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
        const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

        const options = {
            startDate: startOfDay.toISOString(),
            endDate: now.toISOString(), // Up to now
            bucketUnit: BucketUnit.DAY,
            bucketInterval: 1,
        };

        console.log('--- SYNCING HEALTH DATA ---');
        console.log('Local Time:', now.toString());
        console.log('Fetch Range (UTC):', options.startDate, 'to', options.endDate);

        try {
            // STEPS: Priority Source Logic
            const stepResults = await GoogleFit.getDailyStepCountSamples(options);
            if (stepResults && stepResults.length > 0) {
                // Find all potential sources
                const mergedSource = stepResults.find(s => s.source === 'com.google.android.gms:merge_step_deltas');
                const estimatedSource = stepResults.find(s => s.source === 'com.google.android.gms:estimated_steps');

                // Use merged as primary, then estimated, then any source
                const chosenSource = mergedSource || estimatedSource || stepResults[0];
                console.log('Selected Steps Source:', chosenSource?.source);

                if (chosenSource && chosenSource.steps) {
                    const total = chosenSource.steps.reduce((acc, curr) => acc + (curr.value || 0), 0);
                    console.log('Calculated Steps:', total);
                    setDailySteps(total);
                } else {
                    setDailySteps(0);
                }
            }

            // DISTANCE
            const distanceResults = await GoogleFit.getDailyDistanceSamples(options);
            if (distanceResults && distanceResults.length > 0) {
                // Usually distance is already aggregated by day
                const total = distanceResults.reduce((acc, curr) => acc + (curr.distance || 0), 0);
                console.log('Calculated Distance (m):', total);
                setDailyDistance(total);
            }

            // CALORIES
            const calorieResults = await GoogleFit.getDailyCalorieSamples(options);
            if (calorieResults && calorieResults.length > 0) {
                const total = calorieResults.reduce((acc, curr) => acc + (curr.calorie || 0), 0);
                console.log('Calculated Calories (kcal):', total);
                setDailyCalories(total);
            }

            setLastSync(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        } catch (err) {
            console.error('Error in fetchData:', err);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await fetchData();
        setRefreshing(false);
    }, [fetchData]);

    const getTimeGreeting = () => {
        const hour = new Date().getHours();
        if (hour < 12) return 'Good Morning';
        if (hour < 18) return 'Good Afternoon';
        return 'Good Evening';
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="light-content" />
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FFFFFF" />}
            >
                <View style={styles.header}>
                    <View>
                        <Text style={styles.greeting}>{getTimeGreeting()}, Milan</Text>
                        <Text style={styles.subtitle}>Let's smash your goals today!</Text>
                    </View>
                    {lastSync && (
                        <Text style={styles.syncText}>Last sync: {lastSync}</Text>
                    )}
                </View>

                <View style={styles.progressContainer}>
                    <ProgressRing
                        progress={dailySteps / goals.steps}
                        size={220}
                        strokeWidth={15}
                        color="#A855F7"
                        backgroundColor="rgba(255, 255, 255, 0.1)"
                        label="Steps"
                        value={dailySteps.toLocaleString()}
                    />
                </View>

                <View style={styles.statsGrid}>
                    <StatCard
                        title="Distance"
                        value={(dailyDistance / 1000).toFixed(2)}
                        unit="km"
                        colors={['#3B82F6', '#2DD4BF']}
                        emoji="📍"
                    />
                    <StatCard
                        title="Calories"
                        value={dailyCalories.toFixed(0)}
                        unit="kcal"
                        colors={['#F59E0B', '#EF4444']}
                        emoji="🔥"
                    />
                </View>

                <View style={styles.summaryCard}>
                    <Text style={styles.summaryTitle}>Daily Summary</Text>
                    <View style={styles.summaryRow}>
                        <Text style={styles.summaryLabel}>Step Goal Progress</Text>
                        <Text style={styles.summaryValue}>{Math.min(100, Math.round((dailySteps / goals.steps) * 100))}%</Text>
                    </View>
                    <View style={styles.progressBarBg}>
                        <View style={[styles.progressBarFill, { width: `${Math.min(100, (dailySteps / goals.steps) * 100)}%` }]} />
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
    scrollContent: {
        padding: 20,
        paddingBottom: 40,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 30,
        marginTop: 10,
    },
    greeting: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#FFFFFF',
    },
    subtitle: {
        fontSize: 16,
        color: 'rgba(255, 255, 255, 0.6)',
        marginTop: 4,
    },
    syncText: {
        fontSize: 12,
        color: 'rgba(255, 255, 255, 0.4)',
        marginTop: 8,
    },
    progressContainer: {
        alignItems: 'center',
        marginVertical: 20,
    },
    statsGrid: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        marginTop: 20,
    },
    summaryCard: {
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        borderRadius: 20,
        padding: 20,
        marginTop: 10,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
    },
    summaryTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#FFFFFF',
        marginBottom: 16,
    },
    summaryRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    summaryLabel: {
        fontSize: 14,
        color: 'rgba(255, 255, 255, 0.7)',
    },
    summaryValue: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#A855F7',
    },
    progressBarBg: {
        height: 8,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: 4,
        overflow: 'hidden',
    },
    progressBarFill: {
        height: '100%',
        backgroundColor: '#A855F7',
        borderRadius: 4,
    },
});

export default HomeScreen;
