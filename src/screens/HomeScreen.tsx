import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  ScrollView,
  View,
  RefreshControl,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  Dimensions,
  AppState,
  AppStateStatus,
} from 'react-native';
import { Text, useTheme, Surface } from 'react-native-paper';
import Animated, { FadeInDown } from 'react-native-reanimated';
import _MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
const MaterialCommunityIcons = _MaterialCommunityIcons as any;
import ProgressRing from '../components/ProgressRing';
import WeeklyProgressChart from '../components/WeeklyProgressChart';
import { getUserGoals, getUserProfile } from '../utils/storage';
import { useAppTheme } from '../context/ThemeContext';
import { COLORS, SPACING, BORDER_RADIUS } from '../theme';
import enhancedStepCounter from '../services/enhancedStepCounter';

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

  const fetchData = useCallback(async () => {
    try {
      const userGoals = await getUserGoals();
      setGoals(userGoals);

      const stats = await enhancedStepCounter.getTodayStats();
      setDailySteps(stats.steps);
      setDailyDistance(parseFloat(stats.distance) * 1000);
      setDailyCalories(stats.calories);
      setActiveMinutes(stats.activeMinutes);
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    let hasInitialized = false;

    const initialize = async () => {
      if (hasInitialized) {
        console.log('[HomeScreen] Already initialized, skipping...');
        return;
      }

      try {
        console.log('[HomeScreen] Starting app initialization...');

        // REQUEST PERMISSIONS IMMEDIATELY ON APP LOAD - BEFORE ANYTHING ELSE
        console.log('[HomeScreen] Requesting permissions immediately...');
        const hasPermission = await enhancedStepCounter.requestPermissions();
        console.log('[HomeScreen] Initial permission result:', hasPermission);

        if (!hasPermission) {
          console.log('[HomeScreen] Permissions denied on initial load');
          // Don't proceed with initialization if permissions denied
          return;
        }

        // Load profile and goals after permissions granted
        const p = await getUserProfile();
        const g = await getUserGoals();

        if (isMounted) {
          setProfile({
            name: p.name,
            age: p.age.toString(),
            weight: p.weight.toString(),
          });
          setGoals({ steps: g.steps, calories: g.calories });
        }

        // Now initialize step counter (permissions already granted)
        await enhancedStepCounter.initialize();
        hasInitialized = true;

        if (isMounted) {
          // Set up real-time step update listener
          enhancedStepCounter.onStepCountUpdate((data: any) => {
            console.log('[HomeScreen] Received step update:', data);
            if (isMounted) {
              setDailySteps(data.steps || 0);
              // Distance is in meters from calculateDistance (steps * 0.78)
              // dailyDistance state expects meters (getTodayStats converts km string: parseFloat(stats.distance) * 1000)
              // data.distance is already in meters, so use it directly
              setDailyDistance(data.distance || 0);
              setDailyCalories(data.calories || 0);
              setActiveMinutes(data.activeMinutes || 0);
            }
          });

          await fetchData();
        }

        console.log('[HomeScreen] App initialization completed!');
      } catch (error) {
        console.error('[HomeScreen] Initialization error:', error);
      }
    };

    // CALL INITIALIZE IMMEDIATELY WHEN COMPONENT MOUNTS
    initialize();

    const appStateSubscription = AppState.addEventListener(
      'change',
      async (state: AppStateStatus) => {
        if (state === 'active' && hasInitialized) {
          await fetchData();
        }
      },
    );

    return () => {
      isMounted = false;
      enhancedStepCounter.removeStepCountListener();
      appStateSubscription.remove();
    };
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

  const getMotivationMessage = () => {
    const progress = dailySteps / goals.steps;
    if (progress >= 1) return 'Amazing! You crushed your goal!';
    if (progress >= 0.75) return 'Almost there! Keep pushing!';
    if (progress >= 0.5) return "Halfway done! You're doing great!";
    if (progress >= 0.25) return 'Great start! Keep the momentum!';
    return "Let's get moving! Every step counts!";
  };

  const stepProgress = Math.min(dailySteps / goals.steps, 1);
  const calorieProgress = Math.min(dailyCalories / goals.calories, 1);

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <StatusBar
        barStyle={isDarkMode ? 'light-content' : 'dark-content'}
        backgroundColor={theme.colors.background}
      />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
          />
        }>
        <Animated.View
          entering={FadeInDown.duration(600)}
          style={styles.header}>
          <View>
            <Text
              variant="headlineMedium"
              style={[styles.greeting, { color: theme.colors.onBackground }]}>
              {getTimeGreeting()}, {profile.name || 'Friend'}
            </Text>
            <Text
              variant="bodyMedium"
              style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}>
              {getMotivationMessage()}
            </Text>
          </View>
          <Surface
            style={[
              styles.avatarContainer,
              { backgroundColor: theme.colors.primaryContainer },
            ]}
            elevation={0}>
            <Text
              variant="titleMedium"
              style={{
                color: theme.colors.onPrimaryContainer,
                fontWeight: '700',
              }}>
              {(profile.name || 'MK').substring(0, 2).toUpperCase()}
            </Text>
          </Surface>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(100).duration(600)}
          style={styles.mainCard}>
          <Surface
            style={[
              styles.progressCard,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.outlineVariant,
                borderWidth: 1,
              },
            ]}
            elevation={0}>
            <View style={styles.progressCardInner}>
              <View style={styles.progressHeader}>
                <View style={styles.progressTitleRow}>
                  <MaterialCommunityIcons
                    name="foot-print"
                    size={20}
                    color={theme.colors.primary}
                  />
                  <Text
                    variant="titleSmall"
                    style={[
                      styles.progressTitle,
                      { color: theme.colors.onSurface },
                    ]}>
                    Today's Progress
                  </Text>
                </View>
                <Text
                  variant="bodySmall"
                  style={[
                    styles.goalText,
                    { color: theme.colors.onSurfaceVariant },
                  ]}>
                  Goal: {goals.steps.toLocaleString()} steps
                </Text>
              </View>

              <View style={styles.ringContainer}>
                <ProgressRing
                  progress={stepProgress}
                  size={180}
                  strokeWidth={14}
                  color={theme.colors.primary}
                  backgroundColor={
                    isDarkMode
                      ? 'rgba(20, 184, 166, 0.15)'
                      : 'rgba(20, 184, 166, 0.1)'
                  }
                  label="Steps"
                  value={dailySteps.toLocaleString()}
                />
              </View>

              <View style={styles.statsRow}>
                <View style={styles.statItem}>
                  <View
                    style={[
                      styles.statIconBg,
                      {
                        backgroundColor: isDarkMode
                          ? 'rgba(244, 63, 94, 0.15)'
                          : '#FFE4E6',
                      },
                    ]}>
                    <MaterialCommunityIcons
                      name="fire"
                      size={18}
                      color="#F43F5E"
                    />
                  </View>
                  <View style={styles.statContent}>
                    <Text
                      style={[
                        styles.statValue,
                        { color: theme.colors.onSurface },
                      ]}>
                      {dailyCalories.toFixed(0)}
                    </Text>
                    <Text
                      style={[
                        styles.statLabel,
                        { color: theme.colors.onSurfaceVariant },
                      ]}>
                      kcal
                    </Text>
                  </View>
                </View>

                <View
                  style={[
                    styles.statDivider,
                    { backgroundColor: theme.colors.outlineVariant },
                  ]}
                />

                <View style={styles.statItem}>
                  <View
                    style={[
                      styles.statIconBg,
                      {
                        backgroundColor: isDarkMode
                          ? 'rgba(139, 92, 246, 0.15)'
                          : '#EDE9FE',
                      },
                    ]}>
                    <MaterialCommunityIcons
                      name="map-marker-distance"
                      size={18}
                      color={COLORS.secondary}
                    />
                  </View>
                  <View style={styles.statContent}>
                    <Text
                      style={[
                        styles.statValue,
                        { color: theme.colors.onSurface },
                      ]}>
                      {(dailyDistance / 1000).toFixed(2)}
                    </Text>
                    <Text
                      style={[
                        styles.statLabel,
                        { color: theme.colors.onSurfaceVariant },
                      ]}>
                      km
                    </Text>
                  </View>
                </View>

                <View
                  style={[
                    styles.statDivider,
                    { backgroundColor: theme.colors.outlineVariant },
                  ]}
                />

                <View style={styles.statItem}>
                  <View
                    style={[
                      styles.statIconBg,
                      {
                        backgroundColor: isDarkMode
                          ? 'rgba(34, 197, 94, 0.15)'
                          : '#DCFCE7',
                      },
                    ]}>
                    <MaterialCommunityIcons
                      name="clock-outline"
                      size={18}
                      color={COLORS.success}
                    />
                  </View>
                  <View style={styles.statContent}>
                    <Text
                      style={[
                        styles.statValue,
                        { color: theme.colors.onSurface },
                      ]}>
                      {activeMinutes}
                    </Text>
                    <Text
                      style={[
                        styles.statLabel,
                        { color: theme.colors.onSurfaceVariant },
                      ]}>
                      min
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          </Surface>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200).duration(600)}>
          <WeeklyProgressChart />
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(300).duration(600)}
          style={styles.goalsSection}>
          <Text
            variant="titleMedium"
            style={[styles.sectionTitle, { color: theme.colors.onBackground }]}>
            Today's Goals
          </Text>

          <View style={styles.goalsGrid}>
            <TouchableOpacity
              activeOpacity={0.7}
              style={[
                styles.goalCard,
                { backgroundColor: theme.colors.surface },
              ]}>
              <View
                style={[
                  styles.goalIconContainer,
                  {
                    backgroundColor: isDarkMode
                      ? 'rgba(20, 184, 166, 0.15)'
                      : '#CCFBF1',
                  },
                ]}>
                <MaterialCommunityIcons
                  name="shoe-print"
                  size={24}
                  color={theme.colors.primary}
                />
              </View>
              <Text
                variant="titleSmall"
                style={[styles.goalTitle, { color: theme.colors.onSurface }]}>
                Steps
              </Text>
              <Text
                variant="headlineSmall"
                style={[styles.goalValue, { color: theme.colors.primary }]}>
                {dailySteps.toLocaleString()}
              </Text>
              <View
                style={[
                  styles.progressTrack,
                  { backgroundColor: theme.colors.outlineVariant },
                ]}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${stepProgress * 100}%`,
                      backgroundColor: theme.colors.primary,
                    },
                  ]}
                />
              </View>
              <Text
                variant="bodySmall"
                style={[
                  styles.goalTarget,
                  { color: theme.colors.onSurfaceVariant },
                ]}>
                of {goals.steps.toLocaleString()}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.7}
              style={[
                styles.goalCard,
                { backgroundColor: theme.colors.surface },
              ]}>
              <View
                style={[
                  styles.goalIconContainer,
                  {
                    backgroundColor: isDarkMode
                      ? 'rgba(244, 63, 94, 0.15)'
                      : '#FFE4E6',
                  },
                ]}>
                <MaterialCommunityIcons name="fire" size={24} color="#F43F5E" />
              </View>
              <Text
                variant="titleSmall"
                style={[styles.goalTitle, { color: theme.colors.onSurface }]}>
                Calories
              </Text>
              <Text
                variant="headlineSmall"
                style={[styles.goalValue, { color: '#F43F5E' }]}>
                {dailyCalories.toFixed(0)}
              </Text>
              <View
                style={[
                  styles.progressTrack,
                  { backgroundColor: theme.colors.outlineVariant },
                ]}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${calorieProgress * 100}%`,
                      backgroundColor: '#F43F5E',
                    },
                  ]}
                />
              </View>
              <Text
                variant="bodySmall"
                style={[
                  styles.goalTarget,
                  { color: theme.colors.onSurfaceVariant },
                ]}>
                of {goals.calories} kcal
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>

        <View style={styles.bottomSpacing} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingTop: SPACING.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  greeting: {
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    marginTop: SPACING.xs,
  },
  avatarContainer: {
    width: 48,
    height: 48,
    borderRadius: BORDER_RADIUS.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mainCard: {
    marginBottom: SPACING.lg,
  },
  progressCard: {
    borderRadius: BORDER_RADIUS.xl,
    padding: 1,
  },
  progressCardInner: {
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    borderWidth: 1,
  },
  progressHeader: {
    marginBottom: SPACING.md,
  },
  progressTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  progressTitle: {
    fontWeight: '700',
  },
  goalText: {
    fontWeight: '500',
  },
  ringContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: SPACING.md,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
  },
  statItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  statIconBg: {
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statContent: {
    flex: 1,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  statDivider: {
    width: 1,
    height: 40,
    marginHorizontal: SPACING.sm,
  },
  goalsSection: {
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    fontWeight: '700',
    marginBottom: SPACING.md,
  },
  goalsGrid: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  goalCard: {
    flex: 1,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  goalIconContainer: {
    width: 44,
    height: 44,
    borderRadius: BORDER_RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  goalTitle: {
    fontWeight: '600',
    marginBottom: SPACING.xs,
  },
  goalValue: {
    fontWeight: '800',
    marginBottom: SPACING.sm,
  },
  progressTrack: {
    height: 6,
    borderRadius: BORDER_RADIUS.full,
    overflow: 'hidden',
    marginBottom: SPACING.xs,
  },
  progressFill: {
    height: '100%',
    borderRadius: BORDER_RADIUS.full,
  },
  goalTarget: {
    fontWeight: '500',
  },
  bottomSpacing: {
    height: SPACING.xxl,
  },
  walkingSessionContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
    marginTop: SPACING.md,
  },
  walkingSessionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  walkingSessionText: {
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  walkingSessionTimer: {
    fontWeight: '700',
  },
});

export default HomeScreen;
