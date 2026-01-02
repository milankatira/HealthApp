import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  View,
  SafeAreaView,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  LayoutAnimation,
} from 'react-native';
import { Text, useTheme, Menu } from 'react-native-paper';
import _MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
const MaterialCommunityIcons = _MaterialCommunityIcons as any;
import { useAppTheme } from '../context/ThemeContext';
import ReportStatsCard from '../components/ReportStatsCard';
import ReportChart from '../components/ReportChart';
import ReportCalendar from '../components/ReportCalendar';
import stepCounterService, { DailyStepData } from '../services/enhancedStepCounter';

const ProgressScreen = () => {
  const theme = useTheme();
  const { isDarkMode } = useAppTheme();
  const [chartType, setChartType] = useState<'Steps' | 'Time' | 'Calorie' | 'Distance'>('Steps');
  const [rangeMenuVisible, setRangeMenuVisible] = useState(false);
  const [selectedRange, setSelectedRange] = useState('This Week');
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  // Dynamic Data States
  const [stats, setStats] = useState({
    totalSteps: 0,
    time: '0h 0m',
    calories: '0',
    distance: '0.00'
  });
  const [chartData, setChartData] = useState<{ label: string; value: number }[]>([]);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [calendarData, setCalendarData] = useState<{ [date: string]: { steps: number; goal: number } }>({});
  const [sourceData, setSourceData] = useState<DailyStepData[]>([]);

  const ranges = ['Today', 'This Week'];

  const formatTime = (minutes: number) => {
    const h = Math.floor(minutes / 60);
    const m = Math.floor(minutes % 60);
    return `${h}h ${m}m`;
  };

  // Fetch data for the selected range (Chart & Stats)
  const loadRangeData = useCallback(async () => {
    const now = new Date();
    let startDate = new Date();
    let endDate = new Date();
    if (selectedDate) {
      const d = new Date(selectedDate);
      startDate = d;
      endDate = d;
    } else if (selectedRange === 'Today') {
      startDate = now;
      endDate = now;
    } else if (selectedRange === 'This Week') {
      // Get Monday of current week
      const day = now.getDay();
      const diff = now.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
      startDate = new Date(now.setDate(diff));
      endDate = new Date(now.setDate(startDate.getDate() + 6));
    } else if (selectedRange === 'This Month') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    }

    let totalSteps = 0;
    let totalTime = 0;
    let totalCalories = 0;
    let totalDistance = 0;

    // OPTIMIZED: Use batch fetch instead of loop
    const data = await stepCounterService.getStepsForDateRange(startDate, endDate);

    for (const daily of data) {
      if (daily) {
        totalSteps += daily.steps;
        totalTime += daily.activeMinutes || 0;
        totalCalories += daily.calories || 0;
        totalDistance += daily.distance || 0;
      }
    }

    setSourceData(data);

    // Update Stats
    setStats({
      totalSteps,
      time: formatTime(totalTime),
      calories: Math.round(totalCalories).toLocaleString(),
      distance: (totalDistance / 1000).toFixed(2) // convert m to km
    });

  }, [selectedRange, selectedDate]);

  useEffect(() => {
    loadRangeData();
  }, [loadRangeData]);

  // Update Chart Data when sourceData or chartType changes
  useEffect(() => {
    if (sourceData.length === 0) {
      setChartData([]);
      return;
    }

    let mappedData: { label: string; value: number }[] = [];

    // If data is too long (e.g. Month), take last 7 days for the chart to fit UI
    // (User can select "This Week" for better view, or we implement scrolling later)
    const chartSource =
      selectedDate ? sourceData : (sourceData.length > 7 ? sourceData.slice(-7) : sourceData);

    mappedData = chartSource.map(d => {
      const date = new Date(d.date);
      let val = 0;
      switch (chartType) {
        case 'Steps': val = d.steps; break;
        case 'Time': val = d.activeMinutes || 0; break;
        case 'Calorie': val = d.calories || 0; break;
        case 'Distance': val = (d.distance || 0) / 1000; break; // km
      }
      return {
        label: date.getDate().toString(),
        value: val
      };
    });

    setChartData(mappedData);
  }, [sourceData, chartType, selectedDate, selectedRange]);

  // Load Calendar Data
  const loadCalendarData = useCallback(async (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const startDate = new Date(year, month, 1);
    const endDate = new Date(year, month, daysInMonth);

    // OPTIMIZED: Use batch fetch
    const monthData = await stepCounterService.getStepsForDateRange(startDate, endDate);

    const data: { [date: string]: { steps: number; goal: number } } = {};

    monthData.forEach(daily => {
      data[daily.date] = { steps: daily.steps, goal: 10000 };
    });

    setCalendarData(data);
  }, []);

  useEffect(() => {
    loadCalendarData(currentMonth);
  }, [currentMonth, loadCalendarData]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <StatusBar
        barStyle={isDarkMode ? "light-content" : "dark-content"}
        backgroundColor={theme.colors.background}
      />

      {/* Header */}
      <View style={styles.header}>
        <View style={{ width: 24 }} />
        <Text style={[styles.headerTitle, { color: theme.colors.onBackground }]}>Report</Text>
        <TouchableOpacity>
          <MaterialCommunityIcons name="dots-vertical" size={24} color={theme.colors.onBackground} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Total Stats Card */}
        <ReportStatsCard
          totalSteps={stats.totalSteps}
          time={stats.time}
          calories={stats.calories}
          distance={stats.distance}
          selectedType={chartType}
          onTypeChange={setChartType}
        />

        {/* Statistics Section */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.colors.onBackground }]}>Statistics</Text>
          <Menu
            visible={rangeMenuVisible}
            onDismiss={() => setRangeMenuVisible(false)}
            anchor={
              <TouchableOpacity
                style={[styles.dropdownButton, { backgroundColor: theme.colors.surfaceVariant }]}
                onPress={() => setRangeMenuVisible(true)}
              >
                <Text style={[styles.dropdownText, { color: theme.colors.onSurfaceVariant }]}>{selectedRange}</Text>
                <MaterialCommunityIcons name="chevron-down" size={16} color={theme.colors.onSurfaceVariant} />
              </TouchableOpacity>
            }
            contentStyle={{ backgroundColor: theme.colors.surface }}
          >
            {ranges.map((range) => (
              <Menu.Item
                key={range}
                onPress={() => {
                  setSelectedDate(null);
                  setSelectedRange(range);
                  setRangeMenuVisible(false);
                }}
                title={range}
                titleStyle={{ color: selectedRange === range ? theme.colors.primary : theme.colors.onSurface }}
              />
            ))}
          </Menu>
        </View>

        <ReportChart
          data={chartData}
          type={chartType}
          onTypeChange={setChartType}
        />

        {/* Your Progress Section */}
        <View style={[styles.sectionHeader, { marginTop: 24 }]}>
          <Text style={[styles.sectionTitle, { color: theme.colors.onBackground }]}>Your Progress</Text>
        </View>

        <ReportCalendar
          currentMonth={currentMonth}
          onMonthChange={setCurrentMonth}
          dailyData={calendarData}
          onSelectDate={(dateStr) => {
            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
            setSelectedDate(dateStr);
            setSelectedRange('Today');
          }}
        />

        {/* Bottom padding for tab bar */}
        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  dropdownButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 4,
  },
  dropdownText: {
    fontSize: 12,
  },
});

export default ProgressScreen;
