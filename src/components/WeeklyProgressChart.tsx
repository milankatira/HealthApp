import React, {useEffect, useState} from 'react';
import {View, Dimensions, StyleSheet} from 'react-native';
import Shimmer from './Shimmer';
import {Text, useTheme} from 'react-native-paper';
import Svg, {Rect, Text as SvgText} from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withTiming,
  withDelay,
  Easing,
} from 'react-native-reanimated';
import {useAppTheme} from '../context/ThemeContext';
import stepCounter, {DailyStepData} from '../services/stepCounter';
import {BORDER_RADIUS, SPACING} from '../theme';

const {width} = Dimensions.get('window');
const CHART_HEIGHT = 200;
const CHART_WIDTH = width - SPACING.lg * 2;
const BAR_WIDTH = CHART_WIDTH / 7 - 12;

const AnimatedRect = Animated.createAnimatedComponent(Rect);

const WeeklyProgressChart = () => {
  const theme = useTheme();
  const {isDarkMode} = useAppTheme();
  const [weeklyData, setWeeklyData] = useState<DailyStepData[]>([]);
  const [maxSteps, setMaxSteps] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const data = await stepCounter.getWeeklySteps();
    setWeeklyData(data);
    const max = Math.max(...data.map(d => d.steps), 10000);
    setMaxSteps(max);
    setLoading(false);
  };

  const getBarColor = (steps: number, isToday: boolean) => {
    if (isToday) {
      return theme.colors.primary;
    }
    const progress = steps / maxSteps;
    if (progress >= 0.8) return theme.colors.primary;
    if (progress >= 0.5) return theme.colors.tertiary;
    return theme.colors.outline;
  };

  const Bar = ({
    steps,
    index,
    date,
  }: {
    steps: number;
    index: number;
    date: string;
  }) => {
    const height = Math.max((steps / maxSteps) * (CHART_HEIGHT - 50), 4);
    const x = index * (CHART_WIDTH / 7);
    const y = CHART_HEIGHT - height - 35;

    const animatedHeight = useSharedValue(0);
    const animatedY = useSharedValue(CHART_HEIGHT - 35);

    useEffect(() => {
      animatedHeight.value = withDelay(
        index * 80,
        withTiming(height, {
          duration: 800,
          easing: Easing.out(Easing.cubic),
        }),
      );
      animatedY.value = withDelay(
        index * 80,
        withTiming(y, {
          duration: 800,
          easing: Easing.out(Easing.cubic),
        }),
      );
    }, [height, y, index]);

    const animatedProps = useAnimatedProps(() => ({
      height: animatedHeight.value,
      y: animatedY.value,
    }));

    const dayLabel = new Date(date).toLocaleDateString('en-US', {
      weekday: 'short',
    });
    const isToday = new Date().toISOString().split('T')[0] === date;

    return (
      <View>
        <AnimatedRect
          animatedProps={animatedProps}
          x={x + 6}
          width={BAR_WIDTH}
          fill={getBarColor(steps, isToday)}
          rx={BAR_WIDTH / 2}
        />
        <SvgText
          x={x + BAR_WIDTH / 2 + 6}
          y={CHART_HEIGHT - 12}
          fontSize={11}
          fontWeight="600"
          fill={isToday ? theme.colors.primary : theme.colors.onSurfaceVariant}
          textAnchor="middle">
          {dayLabel}
        </SvgText>
      </View>
    );
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.outlineVariant,
        },
      ]}>
      <View style={styles.header}>
        <Text
          variant="titleMedium"
          style={[styles.title, {color: theme.colors.onSurface}]}>
          Weekly Activity
        </Text>
        <View style={styles.legendContainer}>
          <View
            style={[styles.legendItem, {backgroundColor: theme.colors.primary}]}
          />
          <Text
            variant="bodySmall"
            style={[styles.legendText, {color: theme.colors.onSurfaceVariant}]}>
            Today
          </Text>
          <View
            style={[styles.legendItem, {backgroundColor: theme.colors.outline}]}
          />
          <Text
            variant="bodySmall"
            style={[styles.legendText, {color: theme.colors.onSurfaceVariant}]}>
            Previous
          </Text>
        </View>
      </View>

      <View style={styles.chartContainer}>
        {loading ? (
          <View style={styles.shimmerContainer}>
            {Array.from({length: 7}).map((_, index) => (
              <Shimmer
                key={index}
                width={BAR_WIDTH}
                height={CHART_HEIGHT - 50}
                style={{marginHorizontal: 6, borderRadius: BAR_WIDTH / 2}}
              />
            ))}
          </View>
        ) : (
          <Svg width={CHART_WIDTH} height={CHART_HEIGHT}>
            {weeklyData.map((data, index) => (
              <Bar
                key={index}
                steps={data.steps}
                index={index}
                date={data.date}
              />
            ))}
          </Svg>
        )}
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <Text
            variant="titleLarge"
            style={[styles.statValue, {color: theme.colors.primary}]}>
            {weeklyData.length > 0
              ? Math.max(...weeklyData.map(d => d.steps)).toLocaleString()
              : '0'}
          </Text>
          <Text
            variant="bodySmall"
            style={[styles.statLabel, {color: theme.colors.onSurfaceVariant}]}>
            Best Day
          </Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text
            variant="titleLarge"
            style={[styles.statValue, {color: theme.colors.onSurface}]}>
            {weeklyData.length > 0
              ? Math.round(
                  weeklyData.reduce((acc, d) => acc + d.steps, 0) /
                    weeklyData.length,
                ).toLocaleString()
              : '0'}
          </Text>
          <Text
            variant="bodySmall"
            style={[styles.statLabel, {color: theme.colors.onSurfaceVariant}]}>
            Daily Avg
          </Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text
            variant="titleLarge"
            style={[styles.statValue, {color: theme.colors.tertiary}]}>
            {weeklyData.length > 0
              ? (
                  weeklyData.reduce((acc, d) => acc + d.steps, 0) / 1000
                ).toFixed(1) + 'k'
              : '0'}
          </Text>
          <Text
            variant="bodySmall"
            style={[styles.statLabel, {color: theme.colors.onSurfaceVariant}]}>
            Total
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    borderWidth: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  title: {
    fontWeight: '700',
  },
  legendContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendItem: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    marginRight: SPACING.md,
  },
  chartContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  shimmerContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: CHART_HEIGHT,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.05)',
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    fontWeight: '700',
    fontSize: 18,
  },
  statLabel: {
    marginTop: 2,
    fontWeight: '500',
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: 'rgba(0,0,0,0.1)',
  },
});

export default WeeklyProgressChart;
