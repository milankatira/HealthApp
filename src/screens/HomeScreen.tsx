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
import {
    Text,
    Card,
    Avatar,
    useTheme,
    ProgressBar,
    Surface,
} from 'react-native-paper';
import Animated, { FadeInDown, FadeInRight } from 'react-native-reanimated';
import _MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
const MaterialCommunityIcons = _MaterialCommunityIcons as any;
import ProgressRing from '../components/ProgressRing';
import StatCard from '../components/StatCard';
import WeeklyProgressChart from '../components/WeeklyProgressChart';
import { getUserGoals, getUserProfile } from '../utils/storage';
import { useAppTheme } from '../context/ThemeContext';
import stepCounter from '../services/stepCounter';
import notificationService from '../services/notificationService';

const HomeScreen = () => {
    const theme = useTheme();
    const { isDarkMode } = useAppTheme();
    const [profile, setProfile] = useState({ name: '', age: '', weight: '' });
    const [dailySteps, setDailySteps] = useState(0);
    const [dailyDistance, setDailyDistance] = useState(0);
    const [dailyCalories, setDailyCalories] = useState(0);
    const [activeMinutes, setActiveMinutes] = useState(0);
    const [goals, setGoals] = useState({ steps: 10000, calories: 500 });
    const [refreshing, setRefreshing] = useState(false);

    useEffect(() => {
        const loadData = async () => {
            const p = await getUserProfile();
            const g = await getUserGoals();
            setProfile({
                name: p.name,
                age: p.age.toString(),
                weight: p.weight.toString(),
            });
            setGoals({ steps: g.steps.toString(), calories: g.calories.toString() });

            // Initialize step counter
            await stepCounter.initialize();

            // Schedule Smart Notifications (6 PM Daily)
            await notificationService.scheduleDailyProgress();

            // Set up listener for real-time updates
            stepCounter.onStepCountUpdate(data => {
                setDailySteps(data.steps);
                setDailyDistance(data.distance);
                setDailyCalories(data.calories);
                setActiveMinutes(data.activeMinutes);
                setActiveMinutes(data.activeMinutes);
            });
        };

        loadData();

        // Cleanup on unmount
        return () => {
            stepCounter.removeStepCountListener();
        };
    }, []);

    const fetchData = useCallback(async () => {
        const userGoals = await getUserGoals();
        setGoals(userGoals);

        // Get today's stats from our step counter
        const todayStats = await stepCounter.getTodayStats();

        console.log("Today's step data:", todayStats);

        setDailySteps(todayStats.steps);
        setDailyDistance(parseFloat(todayStats.distance) * 1000); // Convert km to meters for internal use
        setDailyCalories(todayStats.calories);
        setActiveMinutes(todayStats.activeMinutes);
        setActiveMinutes(todayStats.activeMinutes);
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
        <SafeAreaView
            style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <StatusBar barStyle={theme.dark ? 'light-content' : 'dark-content'} />
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor={theme.colors.primary}
                    />
                }>
                <Animated.View
                    entering={FadeInDown.duration(800)}
                    style={styles.header}>
                    <View>
                        <Text
                            variant="headlineMedium"
                            style={[
                                styles.greeting,
                                { color: isDarkMode ? '#FFFFFF' : '#1E293B' },
                            ]}>
                            {getTimeGreeting()}, Milan
                        </Text>
                        <Text
                            variant="bodyLarge"
                            style={[
                                styles.subtitle,
                                {
                                    color: isDarkMode
                                        ? 'rgba(255, 255, 255, 0.7)'
                                        : 'rgba(0, 0, 0, 0.7)',
                                },
                            ]}>
                            Let's smash your goals today!
                        </Text>
                    </View>
                    <Avatar.Text
                        size={40}
                        label={profile.name.substring(0, 1).toUpperCase() || 'MK'}
                        style={styles.avatar}
                    />
                </Animated.View>

                {/* WHO Active Minutes Card - Compact Fitbit Style */}
                <Animated.View entering={FadeInDown.delay(100).duration(800)} style={{ marginBottom: 16 }}>
                    <Surface
                        style={[
                            styles.mainCard,
                            {
                                backgroundColor: isDarkMode ? '#0F172A' : '#FFFFFF',
                                paddingHorizontal: 20,
                                paddingVertical: 16, // Reduced padding for compactness
                                flexDirection: 'row',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                borderLeftWidth: 4,
                                borderLeftColor: theme.colors.primary, // Changed to Primary color
                            },
                        ]}
                        elevation={2}>
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <View style={{
                                width: 40, height: 40, borderRadius: 20,
                                backgroundColor: isDarkMode ? 'rgba(45, 212, 191, 0.1)' : '#F0FDFA',
                                justifyContent: 'center', alignItems: 'center', marginRight: 12
                            }}>
                                <MaterialCommunityIcons name="lightning-bolt" size={24} color={theme.colors.primary} />
                            </View>
                            <View>
                                <Text variant="titleSmall" style={{ fontWeight: 'bold' }}>Active Minutes</Text>
                                <Text variant="bodySmall" style={{ opacity: 0.6 }}>WHO Goal: 150/wk</Text>
                            </View>
                        </View>

                        <View style={{ alignItems: 'flex-end' }}>
                            <Text variant="titleMedium" style={{ fontWeight: 'bold', color: theme.colors.primary }}>
                                {activeMinutes} <Text variant="bodySmall" style={{ opacity: 0.6 }}>min</Text>
                            </Text>
                            <ProgressBar
                                progress={Math.min(1, activeMinutes / 150)}
                                color={theme.colors.primary}
                                style={{ width: 60, height: 4, borderRadius: 2, marginTop: 4 }}
                            />
                        </View>
                    </Surface>
                </Animated.View>

                <Animated.View
                    entering={FadeInDown.delay(200).duration(800)}
                    style={styles.mainCardContainer}>
                    <Surface
                        style={[styles.mainCard, { backgroundColor: theme.colors.surface }]}
                        elevation={2}>
                        <View style={styles.progressRingWrapper}>
                            <ProgressRing
                                progress={dailySteps / goals.steps}
                                size={200}
                                strokeWidth={16}
                                color={theme.colors.primary}
                                backgroundColor={
                                    isDarkMode
                                        ? 'rgba(255, 255, 255, 0.05)'
                                        : 'rgba(0, 0, 0, 0.05)'
                                }
                                label="Steps"
                                value={dailySteps.toLocaleString()}
                            />
                        </View>
                        <View
                            style={[
                                styles.mainStatsRow,
                                {
                                    borderTopColor: isDarkMode
                                        ? 'rgba(255, 255, 255, 0.05)'
                                        : 'rgba(0, 0, 0, 0.05)',
                                },
                            ]}>
                            <View style={styles.mainStatItem}>
                                <MaterialCommunityIcons name="fire" size={24} color="#F43F5E" />
                                <Text
                                    style={[
                                        styles.mainStatValue,
                                        { color: isDarkMode ? '#FFFFFF' : '#1E293B' },
                                    ]}>
                                    {dailyCalories.toFixed(0)}
                                </Text>
                                <Text
                                    style={[
                                        styles.mainStatLabel,
                                        {
                                            color: isDarkMode
                                                ? 'rgba(255, 255, 255, 0.5)'
                                                : 'rgba(0, 0, 0, 0.5)',
                                        },
                                    ]}>
                                    kcal
                                </Text>
                            </View>
                            <View
                                style={[
                                    styles.divider,
                                    {
                                        backgroundColor: isDarkMode
                                            ? 'rgba(255, 255, 255, 0.1)'
                                            : 'rgba(0, 0, 0, 0.1)',
                                    },
                                ]}
                            />
                            <View style={styles.mainStatItem}>
                                <MaterialCommunityIcons
                                    name="map-marker-distance"
                                    size={24}
                                    color={theme.colors.secondary}
                                />
                                <Text
                                    style={[
                                        styles.mainStatValue,
                                        { color: isDarkMode ? '#FFFFFF' : '#1E293B' },
                                    ]}>
                                    {(dailyDistance / 1000).toFixed(2)}
                                </Text>
                                <Text
                                    style={[
                                        styles.mainStatLabel,
                                        {
                                            color: isDarkMode
                                                ? 'rgba(255, 255, 255, 0.5)'
                                                : 'rgba(0, 0, 0, 0.5)',
                                        },
                                    ]}>
                                    km
                                </Text>
                            </View>
                        </View>
                    </Surface>
                </Animated.View>

                {/* Weekly Graph Section */}
                <Animated.View entering={FadeInDown.delay(300).duration(800)} style={{ marginBottom: 24 }}>
                    <WeeklyProgressChart />
                </Animated.View>

                <Text style={styles.sectionTitle}>Daily Progress</Text>

                <Animated.View entering={FadeInRight.delay(400).duration(800)}>
                    <Card style={styles.detailCard}>
                        <Card.Content>
                            <View style={styles.detailHeader}>
                                <View style={styles.detailIconBg}>
                                    <MaterialCommunityIcons
                                        name="walk"
                                        size={24}
                                        color={theme.colors.primary}
                                    />
                                </View>
                                <View style={styles.detailTextContainer}>
                                    <Text variant="titleMedium">Step Goal</Text>
                                    <Text variant="bodySmall">
                                        {dailySteps.toLocaleString()} /{' '}
                                        {goals.steps.toLocaleString()} steps
                                    </Text>
                                </View>
                                <Text
                                    variant="titleLarge"
                                    style={{ color: theme.colors.primary }}>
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
                                <View
                                    style={[
                                        styles.detailIconBg,
                                        { backgroundColor: 'rgba(244, 63, 94, 0.1)' },
                                    ]}>
                                    <MaterialCommunityIcons
                                        name="fire"
                                        size={24}
                                        color="#F43F5E"
                                    />
                                </View>
                                <View style={styles.detailTextContainer}>
                                    <Text variant="titleMedium">Calorie Burn</Text>
                                    <Text variant="bodySmall">
                                        {dailyCalories.toFixed(0)} / {goals.calories} kcal
                                    </Text>
                                </View>
                                <Text variant="titleLarge" style={{ color: '#F43F5E' }}>
                                    {Math.min(
                                        100,
                                        Math.round((dailyCalories / goals.calories) * 100),
                                    )}
                                    %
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
        </SafeAreaView >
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
    avatar: {
        marginBottom: 16,
        backgroundColor: '#2DD4BF',
    },
});

export default HomeScreen;
