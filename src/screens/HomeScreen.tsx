import React, { useState, useEffect, useCallback } from 'react';
import {
    StyleSheet,
    ScrollView,
    View,
    RefreshControl,
    SafeAreaView,
    StatusBar,
    Platform,
} from 'react-native';
import { Text, Card, Avatar, useTheme, ProgressBar, Surface } from 'react-native-paper';
import Animated, { FadeInDown, FadeInRight } from 'react-native-reanimated';
import _MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
const MaterialCommunityIcons = _MaterialCommunityIcons as any;
import GoogleFit, { BucketUnit } from 'react-native-google-fit';
import ProgressRing from '../components/ProgressRing';
import StatCard from '../components/StatCard';
import { getUserGoals } from '../utils/storage';

const HomeScreen = () => {
    const theme = useTheme();
    const [dailySteps, setDailySteps] = useState(0);
    const [dailyDistance, setDailyDistance] = useState(0);
    const [dailyCalories, setDailyCalories] = useState(0);
    const [goals, setGoals] = useState({ steps: 10000, calories: 500 });
    const [refreshing, setRefreshing] = useState(false);

    const fetchData = useCallback(async () => {
        const userGoals = await getUserGoals();
        setGoals(userGoals);

        const now = new Date();
        const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);

        const options = {
            startDate: startOfDay.toISOString(),
            endDate: now.toISOString(),
            bucketUnit: BucketUnit.DAY,
            bucketInterval: 1,
        };

        if (!GoogleFit.isAuthorized) return;

        try {
            const stepResults = await GoogleFit.getDailyStepCountSamples(options);
            if (stepResults && stepResults.length > 0) {
                const mergedSource = stepResults.find(s => s.source === 'com.google.android.gms:merge_step_deltas');
                const estimatedSource = stepResults.find(s => s.source === 'com.google.android.gms:estimated_steps');
                const chosenSource = mergedSource || estimatedSource || stepResults[0];
                const total = (chosenSource && chosenSource.steps)
                    ? chosenSource.steps.reduce((acc, curr) => acc + (curr.value || 0), 0)
                    : 0;
                setDailySteps(total);
            }

            const distanceResults = await GoogleFit.getDailyDistanceSamples(options);
            if (distanceResults && distanceResults.length > 0) {
                setDailyDistance(distanceResults.reduce((acc, curr) => acc + (curr.distance || 0), 0));
            }

            const calorieResults = await GoogleFit.getDailyCalorieSamples(options);
            if (calorieResults && calorieResults.length > 0) {
                setDailyCalories(calorieResults.reduce((acc, curr) => acc + (curr.calorie || 0), 0));
            }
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
        <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <StatusBar barStyle={theme.dark ? 'light-content' : 'dark-content'} />
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.primary} />}
            >
                <Animated.View entering={FadeInDown.duration(800)} style={styles.header}>
                    <View>
                        <Text variant="headlineMedium" style={styles.greeting}>{getTimeGreeting()}, Milan</Text>
                        <Text variant="bodyLarge" style={styles.subtitle}>Let's smash your goals today!</Text>
                    </View>
                    <Avatar.Image size={50} source={{ uri: 'https://i.pravatar.cc/150?u=milan' }} />
                </Animated.View>

                <Animated.View entering={FadeInDown.delay(200).duration(800)} style={styles.mainCardContainer}>
                    <Surface style={styles.mainCard} elevation={2}>
                        <View style={styles.progressRingWrapper}>
                            <ProgressRing
                                progress={dailySteps / goals.steps}
                                size={200}
                                strokeWidth={16}
                                color={theme.colors.primary}
                                backgroundColor={theme.dark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)'}
                                label="Steps"
                                value={dailySteps.toLocaleString()}
                            />
                        </View>
                        <View style={styles.mainStatsRow}>
                            <View style={styles.mainStatItem}>
                                <MaterialCommunityIcons name="fire" size={24} color="#F43F5E" />
                                <Text style={styles.mainStatValue}>{dailyCalories.toFixed(0)}</Text>
                                <Text style={styles.mainStatLabel}>kcal</Text>
                            </View>
                            <View style={styles.divider} />
                            <View style={styles.mainStatItem}>
                                <MaterialCommunityIcons name="map-marker-distance" size={24} color="#3B82F6" />
                                <Text style={styles.mainStatValue}>{(dailyDistance / 1000).toFixed(2)}</Text>
                                <Text style={styles.mainStatLabel}>km</Text>
                            </View>
                        </View>
                    </Surface>
                </Animated.View>

                <Text style={styles.sectionTitle}>Daily Progress</Text>

                <Animated.View entering={FadeInRight.delay(400).duration(800)}>
                    <Card style={styles.detailCard}>
                        <Card.Content>
                            <View style={styles.detailHeader}>
                                <View style={styles.detailIconBg}>
                                    <MaterialCommunityIcons name="walk" size={24} color={theme.colors.primary} />
                                </View>
                                <View style={styles.detailTextContainer}>
                                    <Text variant="titleMedium">Step Goal</Text>
                                    <Text variant="bodySmall">{dailySteps.toLocaleString()} / {goals.steps.toLocaleString()} steps</Text>
                                </View>
                                <Text variant="titleLarge" style={{ color: theme.colors.primary }}>
                                    {Math.min(100, Math.round((dailySteps / goals.steps) * 100))}%
                                </Text>
                            </View>
                            <ProgressBar
                                progress={Math.min(1, dailySteps / goals.steps)}
                                color={theme.colors.primary}
                                style={styles.progressBar}
                            />
                        </Card.Content>
                    </Card>
                </Animated.View>

                <Animated.View entering={FadeInRight.delay(600).duration(800)}>
                    <Card style={styles.detailCard}>
                        <Card.Content>
                            <View style={styles.detailHeader}>
                                <View style={[styles.detailIconBg, { backgroundColor: 'rgba(244, 63, 94, 0.1)' }]}>
                                    <MaterialCommunityIcons name="fire" size={24} color="#F43F5E" />
                                </View>
                                <View style={styles.detailTextContainer}>
                                    <Text variant="titleMedium">Calorie Burn</Text>
                                    <Text variant="bodySmall">{dailyCalories.toFixed(0)} / {goals.calories} kcal</Text>
                                </View>
                                <Text variant="titleLarge" style={{ color: '#F43F5E' }}>
                                    {Math.min(100, Math.round((dailyCalories / goals.calories) * 100))}%
                                </Text>
                            </View>
                            <ProgressBar
                                progress={Math.min(1, dailyCalories / goals.calories)}
                                color="#F43F5E"
                                style={styles.progressBar}
                            />
                        </Card.Content>
                    </Card>
                </Animated.View>
            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollContent: {
        padding: 20,
        paddingBottom: 40,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
        marginTop: 10,
    },
    greeting: {
        fontWeight: '900',
    },
    subtitle: {
        opacity: 0.6,
        marginTop: 2,
    },
    mainCardContainer: {
        marginBottom: 24,
    },
    mainCard: {
        borderRadius: 32,
        padding: 24,
        alignItems: 'center',
        backgroundColor: '#1E293B',
    },
    progressRingWrapper: {
        marginBottom: 20,
    },
    mainStatsRow: {
        flexDirection: 'row',
        width: '100%',
        justifyContent: 'space-around',
        alignItems: 'center',
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: 'rgba(255, 255, 255, 0.05)',
    },
    mainStatItem: {
        alignItems: 'center',
    },
    mainStatValue: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#FFFFFF',
        marginTop: 4,
    },
    mainStatLabel: {
        fontSize: 12,
        color: 'rgba(255, 255, 255, 0.5)',
    },
    divider: {
        width: 1,
        height: 30,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#FFFFFF',
        marginBottom: 16,
        marginLeft: 4,
    },
    detailCard: {
        marginBottom: 16,
        borderRadius: 20,
        backgroundColor: '#1E293B',
    },
    detailHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    detailIconBg: {
        width: 44,
        height: 44,
        borderRadius: 14,
        backgroundColor: 'rgba(45, 212, 191, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    detailTextContainer: {
        flex: 1,
    },
    progressBar: {
        height: 8,
        borderRadius: 4,
    },
});

export default HomeScreen;
