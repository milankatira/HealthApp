import React, {useState, useEffect, useCallback} from 'react';
import {
  StyleSheet,
  View,
  SafeAreaView,
  ScrollView,
  RefreshControl,
  Platform,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import {Text, useTheme, Surface, ProgressBar} from 'react-native-paper';
import Animated, {
  FadeInDown,
  FadeInUp,
  SlideInRight,
  withSpring,
  withTiming,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import _MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
const MaterialCommunityIcons = _MaterialCommunityIcons as any;
import {getUserGoals} from '../utils/storage';
import stepCounter from '../services/stepCounter';
import {useAppTheme} from '../context/ThemeContext';
import {COLORS, SPACING, BORDER_RADIUS} from '../theme';

const {width} = Dimensions.get('window');

const ProgressScreen = () => {
  const theme = useTheme();
  const {isDarkMode} = useAppTheme();
  const [weeklyData, setWeeklyData] = useState<any[]>([]);
  const [selectedDayIndex, setSelectedDayIndex] = useState<number | null>(null);
  const [goals, setGoals] = useState({steps: 10000, calories: 500});
  const [refreshing, setRefreshing] = useState(false);

  const fetchWeeklyData = useCallback(async () => {
    const userGoals = await getUserGoals();
    setGoals(userGoals);
    try {
      const weeklyStepData = await stepCounter.getWeeklySteps();
      setWeeklyData(weeklyStepData);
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

  const processDays = () => {
    const days: any[] = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);
      const stepEntry = weeklyData.find((item: any) => {
        const itemDate = new Date(item.date);
        return (
          itemDate.getDate() === date.getDate() &&
          itemDate.getMonth() === date.getMonth()
        );
      });
      const value = stepEntry ? stepEntry.steps || 0 : 0;
      days.push({
        date,
        dayName: date.toLocaleDateString('en-US', {weekday: 'long'}),
        shortName: date.toLocaleDateString('en-US', {weekday: 'short'}),
        value,
        achieved: value >= goals.steps,
        distance: value * 0.00078,
        calories: value * 0.04,
      });
    }
    return days;
  };

  const dailyStats = processDays();
  const today = dailyStats[6];
  const totalSteps = dailyStats.reduce(
    (acc: number, d: any) => acc + d.value,
    0,
  );
  const totalCalories = dailyStats.reduce(
    (acc: number, d: any) => acc + d.calories,
    0,
  );
  const totalDistance = dailyStats.reduce(
    (acc: number, d: any) => acc + d.distance,
    0,
  );
  const avgSteps = Math.round(totalSteps / 7);
  const activeDays = dailyStats.filter((d: any) => d.achieved).length;
  const weeklyProgress = Math.min(totalSteps / (goals.steps * 7), 1);

  const renderStatsCards = () => (
    <View style={styles.statsGrid}>
      <Animated.View entering={FadeInDown.delay(100).duration(600)}>
        <StatCard
          icon="foot-print"
          value={totalSteps.toLocaleString()}
          label="Total Steps"
          color={COLORS.primary}
          subValue={`${activeDays}/7 days`}
          isDarkMode={isDarkMode}
          theme={theme}
        />
      </Animated.View>
      <Animated.View entering={FadeInDown.delay(150).duration(600)}>
        <StatCard
          icon="fire"
          value={`${Math.round(totalCalories)}`}
          label="Calories"
          color={COLORS.accent}
          subValue={`${totalDistance.toFixed(2)} km`}
          isDarkMode={isDarkMode}
          theme={theme}
        />
      </Animated.View>
      <Animated.View entering={FadeInDown.delay(200).duration(600)}>
        <StatCard
          icon="chart-line"
          value={avgSteps.toLocaleString()}
          label="Daily Avg"
          color={COLORS.secondary}
          subValue="This week"
          isDarkMode={isDarkMode}
          theme={theme}
        />
      </Animated.View>
      <Animated.View entering={FadeInDown.delay(250).duration(600)}>
        <StatCard
          icon="trophy-outline"
          value={activeDays.toString()}
          label="Goals Met"
          color={COLORS.success}
          subValue="This week"
          isDarkMode={isDarkMode}
          theme={theme}
        />
      </Animated.View>
    </View>
  );

  const renderChart = () => {
    const peakSteps = Math.max(
      ...dailyStats.map((d: any) => d.value),
      goals.steps,
    );
    const chartMax = peakSteps * 1.1;

    return (
      <View style={styles.chartContent}>
        <View style={styles.chartHeader}>
          <View>
            <Text
              variant="titleMedium"
              style={[styles.chartTitle, {color: theme.colors.onSurface}]}>
              Weekly Activity
            </Text>
            <Text
              variant="bodySmall"
              style={[
                styles.chartSubtitle,
                {color: theme.colors.onSurfaceVariant},
              ]}>
              {totalSteps.toLocaleString()} total steps
            </Text>
          </View>
          <View style={styles.weeklyProgressContainer}>
            <Text
              variant="labelSmall"
              style={[
                styles.weeklyProgressLabel,
                {color: theme.colors.onSurfaceVariant},
              ]}>
              Weekly Goal
            </Text>
            <ProgressBar
              progress={weeklyProgress}
              color={theme.colors.primary}
              style={styles.weeklyProgressBar}
            />
          </View>
        </View>

        <View style={styles.chart}>
          {dailyStats.map((day: any, index: number) => {
            const barHeight = Math.max((day.value / chartMax) * 140, 4);
            const isToday = index === 6;
            const isSelected = selectedDayIndex === index;
            const isAchieved = day.achieved;

            return (
              <TouchableOpacity
                key={index}
                style={styles.barColumn}
                onPress={() => setSelectedDayIndex(isSelected ? null : index)}
                activeOpacity={0.7}>
                {isSelected && (
                  <Animated.View
                    entering={FadeInUp}
                    style={[
                      styles.tooltip,
                      {
                        backgroundColor: isAchieved
                          ? theme.colors.primary
                          : theme.colors.surfaceVariant,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.tooltipValue,
                        {color: isDarkMode ? '#000' : '#fff'},
                      ]}>
                      {day.value.toLocaleString()}
                    </Text>
                    <Text
                      style={[
                        styles.tooltipLabel,
                        {
                          color: isDarkMode
                            ? 'rgba(0,0,0,0.6)'
                            : 'rgba(255,255,255,0.6)',
                        },
                      ]}>
                      steps
                    </Text>
                  </Animated.View>
                )}
                <View style={styles.barWrapper}>
                  <Animated.View
                    entering={FadeInUp.delay(index * 80).duration(600)}
                    style={[
                      styles.bar,
                      {
                        height: barHeight,
                        backgroundColor: isToday
                          ? theme.colors.primary
                          : isAchieved
                          ? COLORS.primaryLight
                          : isDarkMode
                          ? 'rgba(255,255,255,0.1)'
                          : 'rgba(0,0,0,0.08)',
                        borderRadius: isToday
                          ? BORDER_RADIUS.sm
                          : BORDER_RADIUS.full,
                      },
                    ]}
                  />
                  {isAchieved && !isToday && (
                    <Animated.View
                      entering={FadeInUp.delay(index * 80 + 300)}
                      style={styles.checkmark}>
                      <MaterialCommunityIcons
                        name="check"
                        size={10}
                        color={COLORS.success}
                      />
                    </Animated.View>
                  )}
                </View>
                <Text
                  style={[
                    styles.barLabel,
                    isToday && {color: theme.colors.primary, fontWeight: '700'},
                    {color: theme.colors.onSurfaceVariant},
                  ]}>
                  {day.shortName}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    );
  };

  const renderSelectedDayDetails = () => {
    if (selectedDayIndex === null || !dailyStats[selectedDayIndex]) return null;
    const day = dailyStats[selectedDayIndex];
    const dateStr = day.date.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    });

    return (
      <Animated.View
        entering={FadeInDown.duration(400)}
        style={styles.dayDetails}>
        <View style={styles.dayDetailsHeader}>
          <Text
            variant="titleMedium"
            style={[styles.dayDetailsTitle, {color: theme.colors.onSurface}]}>
            {dateStr}
          </Text>
          <Text
            variant="headlineSmall"
            style={[styles.dayDetailsValue, {color: theme.colors.primary}]}>
            {day.value.toLocaleString()} steps
          </Text>
        </View>
        <View style={styles.dayDetailsRow}>
          <View style={styles.dayDetailItem}>
            <MaterialCommunityIcons
              name="map-marker-distance"
              size={20}
              color={COLORS.secondary}
            />
            <Text
              style={[styles.dayDetailValue, {color: theme.colors.onSurface}]}>
              {day.distance.toFixed(2)} km
            </Text>
            <Text
              style={[
                styles.dayDetailLabel,
                {color: theme.colors.onSurfaceVariant},
              ]}>
              Distance
            </Text>
          </View>
          <View
            style={[
              styles.dayDetailDivider,
              {backgroundColor: theme.colors.outlineVariant},
            ]}
          />
          <View style={styles.dayDetailItem}>
            <MaterialCommunityIcons
              name="fire"
              size={20}
              color={COLORS.accent}
            />
            <Text
              style={[styles.dayDetailValue, {color: theme.colors.onSurface}]}>
              {Math.round(day.calories)} kcal
            </Text>
            <Text
              style={[
                styles.dayDetailLabel,
                {color: theme.colors.onSurfaceVariant},
              ]}>
              Calories
            </Text>
          </View>
          <View
            style={[
              styles.dayDetailDivider,
              {backgroundColor: theme.colors.outlineVariant},
            ]}
          />
          <View style={styles.dayDetailItem}>
            <MaterialCommunityIcons
              name={day.achieved ? 'check-circle' : 'circle-outline'}
              size={20}
              color={day.achieved ? COLORS.success : theme.colors.outline}
            />
            <Text
              style={[styles.dayDetailValue, {color: theme.colors.onSurface}]}>
              {day.achieved ? 'Yes' : 'No'}
            </Text>
            <Text
              style={[
                styles.dayDetailLabel,
                {color: theme.colors.onSurfaceVariant},
              ]}>
              Goal Met
            </Text>
          </View>
        </View>
      </Animated.View>
    );
  };

  return (
    <SafeAreaView
      style={[styles.container, {backgroundColor: theme.colors.background}]}>
      <View style={styles.header}>
        <Text
          variant="headlineMedium"
          style={[styles.title, {color: theme.colors.onBackground}]}>
          Progress
        </Text>
        <Text
          variant="bodyMedium"
          style={[styles.subtitle, {color: theme.colors.onSurfaceVariant}]}>
          Track your weekly achievements
        </Text>
      </View>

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
        {renderStatsCards()}

        <Animated.View entering={FadeInDown.delay(300).duration(600)}>
          <Surface
            style={[
              styles.chartCard,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.outlineVariant,
              },
            ]}
            elevation={0}>
            {renderChart()}
          </Surface>
        </Animated.View>

        {renderSelectedDayDetails()}

        <Animated.View
          entering={FadeInDown.delay(400).duration(600)}
          style={styles.achievementsSection}>
          <Text
            variant="titleMedium"
            style={[styles.sectionTitle, {color: theme.colors.onBackground}]}>
            Achievements
          </Text>
          <View style={styles.badgeRow}>
            <AchievementBadge
              earned={today.achieved}
              icon="target"
              label="Today's Goal"
              color={COLORS.primary}
              delay={500}
              theme={theme}
            />
            <AchievementBadge
              earned={dailyStats.slice(4, 7).every((d: any) => d.achieved)}
              icon="fire"
              label="3 Day Streak"
              color={COLORS.accent}
              delay={600}
              theme={theme}
            />
            <AchievementBadge
              earned={today.value >= goals.steps * 1.5}
              icon="rocket-launch"
              label="Apex Walker"
              color={COLORS.secondary}
              delay={700}
              theme={theme}
            />
            <AchievementBadge
              earned={activeDays >= 5}
              icon="star"
              label="5+ Days Active"
              color={COLORS.success}
              delay={800}
              theme={theme}
            />
          </View>
        </Animated.View>

        <View style={styles.bottomSpacing} />
      </ScrollView>
    </SafeAreaView>
  );
};

interface StatCardProps {
  icon: string;
  value: string;
  label: string;
  color: string;
  subValue: string;
  isDarkMode: boolean;
  theme: any;
}

const StatCard: React.FC<StatCardProps> = ({
  icon,
  value,
  label,
  color,
  subValue,
  isDarkMode,
  theme,
}) => (
  <Surface
    style={[styles.statCard, {backgroundColor: theme.colors.surface}]}
    elevation={0}>
    <View
      style={[
        styles.statIconBg,
        {backgroundColor: isDarkMode ? `${color}20` : `${color}15`},
      ]}>
      <MaterialCommunityIcons name={icon} size={20} color={color} />
    </View>
    <Text variant="headlineSmall" style={[styles.statValue, {color}]}>
      {value}
    </Text>
    <Text
      variant="labelSmall"
      style={[styles.statLabel, {color: theme.colors.onSurfaceVariant}]}>
      {label}
    </Text>
    <Text
      variant="labelSmall"
      style={[styles.statSubLabel, {color: theme.colors.onSurfaceVariant}]}>
      {subValue}
    </Text>
  </Surface>
);

interface AchievementBadgeProps {
  earned: boolean;
  icon: string;
  label: string;
  color?: string;
  delay: number;
  theme: any;
}

const AchievementBadge = ({
  earned,
  icon,
  label,
  color,
  delay,
  theme,
}: AchievementBadgeProps) => {
  const activeColor = color || theme.colors.primary;
  const scale = useSharedValue(earned ? 1 : 0.9);
  const opacity = useSharedValue(earned ? 1 : 0.5);

  useEffect(() => {
    scale.value = withSpring(earned ? 1 : 0.9);
    opacity.value = withTiming(earned ? 1 : 0.5, {duration: 300});
  }, [earned]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{scale: scale.value}],
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      entering={SlideInRight.delay(delay).springify()}
      style={[styles.badgeWrapper, animatedStyle]}>
      <Surface
        style={[
          styles.badge,
          {
            backgroundColor: theme.colors.surface,
            borderColor: earned ? activeColor : theme.colors.outlineVariant,
          },
        ]}
        elevation={earned ? 2 : 0}>
        <View
          style={[
            styles.badgeIconBg,
            {backgroundColor: earned ? `${activeColor}20` : 'transparent'},
          ]}>
          <MaterialCommunityIcons
            name={icon}
            size={24}
            color={earned ? activeColor : theme.colors.onSurfaceVariant}
          />
        </View>
        <Text
          variant="labelSmall"
          style={[
            styles.badgeLabel,
            {color: earned ? activeColor : theme.colors.onSurfaceVariant},
          ]}>
          {label}
        </Text>
        {earned && (
          <View style={styles.badgeCheck}>
            <MaterialCommunityIcons
              name="check-circle"
              size={12}
              color={COLORS.success}
            />
          </View>
        )}
      </Surface>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1},
  header: {
    padding: SPACING.lg,
    paddingTop: Platform.OS === 'ios' ? SPACING.md : SPACING.xl,
  },
  title: {fontWeight: '800'},
  subtitle: {marginTop: SPACING.xs},
  scrollContent: {padding: SPACING.lg, paddingTop: 0},
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  statCard: {
    width: (width - SPACING.lg * 2 - SPACING.sm) / 2,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  statIconBg: {
    width: 36,
    height: 36,
    borderRadius: BORDER_RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  statValue: {fontWeight: '800', fontSize: 20, marginBottom: 2},
  statLabel: {fontWeight: '600', marginBottom: 2},
  statSubLabel: {fontSize: 11, opacity: 0.7},
  chartCard: {
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    borderWidth: 1,
    marginBottom: SPACING.lg,
  },
  chartContent: {},
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.lg,
  },
  chartTitle: {fontWeight: '700', marginBottom: 2},
  chartSubtitle: {fontSize: 12},
  weeklyProgressContainer: {alignItems: 'flex-end', width: 100},
  weeklyProgressLabel: {fontSize: 10, marginBottom: 4},
  weeklyProgressBar: {
    height: 4,
    borderRadius: BORDER_RADIUS.full,
    width: '100%',
  },
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 180,
    paddingTop: SPACING.lg,
  },
  barColumn: {alignItems: 'center', flex: 1},
  barWrapper: {alignItems: 'center', justifyContent: 'flex-end', height: 140},
  bar: {width: 24},
  barLabel: {fontSize: 11, marginTop: SPACING.sm, fontWeight: '500'},
  tooltip: {
    position: 'absolute',
    top: -50,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
    zIndex: 10,
  },
  tooltipValue: {fontSize: 14, fontWeight: '800'},
  tooltipLabel: {fontSize: 10},
  checkmark: {
    position: 'absolute',
    top: -8,
    backgroundColor: '#fff',
    borderRadius: BORDER_RADIUS.full,
    padding: 2,
  },
  dayDetails: {marginBottom: SPACING.lg},
  dayDetailsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  dayDetailsTitle: {fontWeight: '600'},
  dayDetailsValue: {fontWeight: '800'},
  dayDetailsRow: {
    flexDirection: 'row',
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
  },
  dayDetailItem: {flex: 1, alignItems: 'center'},
  dayDetailDivider: {width: 1, height: '100%'},
  dayDetailValue: {fontWeight: '700', marginTop: SPACING.xs},
  dayDetailLabel: {fontSize: 11, marginTop: 2},
  achievementsSection: {marginBottom: SPACING.lg},
  sectionTitle: {fontWeight: '700', marginBottom: SPACING.md},
  badgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  badgeWrapper: {flex: 1},
  badge: {
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    alignItems: 'center',
    borderWidth: 1,
    height: 100,
    justifyContent: 'center',
  },
  badgeIconBg: {
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  badgeLabel: {fontWeight: '600', textAlign: 'center', fontSize: 10},
  badgeCheck: {position: 'absolute', top: 8, right: 8},
  bottomSpacing: {height: SPACING.xxl},
});

export default ProgressScreen;
