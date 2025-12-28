import React, { useEffect, useState } from 'react';
import { View, Dimensions, StyleSheet } from 'react-native';
import { Text, useTheme, Surface } from 'react-native-paper';
import Svg, { Rect, Text as SvgText } from 'react-native-svg';
import Animated, { useSharedValue, useAnimatedProps, withTiming, withDelay } from 'react-native-reanimated';
import { useAppTheme } from '../context/ThemeContext';
import stepCounter, { DailyStepData } from '../services/stepCounter';

const { width } = Dimensions.get('window');
const CHART_HEIGHT = 180;
const CHART_WIDTH = width - 64; // Padding

const AnimatedRect = Animated.createAnimatedComponent(Rect);

const WeeklyProgressChart = () => {
    const theme = useTheme();
    const { isDarkMode } = useAppTheme();
    const [weeklyData, setWeeklyData] = useState<DailyStepData[]>([]);
    const [maxSteps, setMaxSteps] = useState(1);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        const data = await stepCounter.getWeeklySteps();
        // Ensure we have 7 days
        // Reverse to show Mon -> Sun or similar order if needed,
        // but getWeeklySteps usually returns most recent last.
        // Let's assume standard order [Day-6 ... Today]
        setWeeklyData(data);
        const max = Math.max(...data.map(d => d.steps), 10000); // Minimum scale 10k
        setMaxSteps(max);
    };

    const Bar = ({ steps, index, date }: { steps: number; index: number; date: string }) => {
        const height = (steps / maxSteps) * (CHART_HEIGHT - 40);
        const barWidth = (CHART_WIDTH / 7) - 12;
        const x = index * (CHART_WIDTH / 7);
        const y = CHART_HEIGHT - height - 30; // 30 for label space

        // Animation
        const animatedHeight = useSharedValue(0);

        useEffect(() => {
            animatedHeight.value = withDelay(index * 100, withTiming(height, { duration: 1000 }));
        }, [height]);

        const animatedProps = useAnimatedProps(() => ({
            height: animatedHeight.value,
            y: CHART_HEIGHT - animatedHeight.value - 30
        }));

        const dayLabel = new Date(date).toLocaleDateString('en-US', { weekday: 'narrow' });
        const isToday = new Date().toISOString().split('T')[0] === date;

        return (
            <>
                <AnimatedRect
                    animatedProps={animatedProps}
                    x={x + 6}
                    width={barWidth}
                    fill={isToday ? theme.colors.primary : theme.colors.elevation.level5}
                    rx={barWidth / 2}
                />
                <SvgText
                    x={x + barWidth / 2 + 6}
                    y={CHART_HEIGHT - 10}
                    fontSize="12"
                    fill={isToday ? theme.colors.primary : theme.colors.onSurfaceDisabled}
                    textAnchor="middle"
                >
                    {dayLabel}
                </SvgText>
            </>
        );
    };

    return (
        <Surface style={[styles.container, { backgroundColor: theme.colors.elevation.level1 }]} elevation={0}>
            <View style={styles.header}>
                <Text variant="titleMedium" style={{ fontWeight: 'bold' }}>Weekly Activity</Text>
                <Text variant="bodySmall" style={{ opacity: 0.6 }}>Last 7 Days</Text>
            </View>

            <View style={styles.chartContainer}>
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
            </View>
        </Surface>
    );
};

const styles = StyleSheet.create({
    container: {
        padding: 20,
        borderRadius: 24,
        marginBottom: 20,
    },
    header: {
        marginBottom: 16,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center'
    },
    chartContainer: {
        alignItems: 'center',
        justifyContent: 'center'
    }
});

export default WeeklyProgressChart;
