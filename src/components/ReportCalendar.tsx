import React from 'react';
import { View, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import _MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Svg, { Circle } from 'react-native-svg';

const MaterialCommunityIcons = _MaterialCommunityIcons as any;

interface ReportCalendarProps {
  currentMonth: Date;
  onMonthChange: (date: Date) => void;
  dailyData: { [date: string]: { steps: number; goal: number } };
  onSelectDate?: (date: string) => void;
}

const DayProgress = ({
  size = 36,
  strokeWidth = 3,
  progress = 0,
  color,
  unfilledColor,
  fillColor = 'transparent',
  children
}: any) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const strokeDashoffset = circumference - Math.min(progress, 1) * circumference;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        {/* Background Fill Circle */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill={fillColor}
        />
        {/* Unfilled Track */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={unfilledColor}
          strokeWidth={strokeWidth}
          fill="transparent"
        />
        {/* Progress Arc */}
        {progress > 0 && (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={color}
            strokeWidth={strokeWidth}
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            rotation="-90"
            origin={`${size / 2}, ${size / 2}`}
          />
        )}
      </Svg>
      {children}
    </View>
  );
};

const ReportCalendar: React.FC<ReportCalendarProps> = ({ currentMonth, onMonthChange, dailyData, onSelectDate }) => {
  const theme = useTheme();
  const screenWidth = Dimensions.get('window').width;
  const dayWidth = (screenWidth - 48) / 7;

  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1).getDay();

    const res = [];
    for (let i = 0; i < firstDay; i++) {
      res.push('');
    }
    for (let i = 1; i <= daysInMonth; i++) {
      res.push(i.toString());
    }
    return res;
  };

  const dates = getDaysInMonth(currentMonth);

  const getDayData = (day: string) => {
    if (day === '') return null;
    const dateStr = `${currentMonth.getFullYear()}-${(currentMonth.getMonth() + 1).toString().padStart(2, '0')}-${day.padStart(2, '0')}`;
    return dailyData[dateStr];
  };

  const isSelected = (day: string) => {
    if (day === '') return false;
    const today = new Date();
    return Number(day) === today.getDate() &&
      currentMonth.getMonth() === today.getMonth() &&
      currentMonth.getFullYear() === today.getFullYear();
  };

  const changeMonth = (delta: number) => {
    const newDate = new Date(currentMonth);
    newDate.setMonth(newDate.getMonth() + delta);
    onMonthChange(newDate);
  };

  const isFutureMonth = () => {
    const today = new Date();
    return (
      currentMonth.getFullYear() > today.getFullYear() ||
      (currentMonth.getFullYear() === today.getFullYear() &&
        currentMonth.getMonth() >= today.getMonth())
    );
  };

  const isFutureDate = (day: string) => {
    if (day === '') return false;
    const today = new Date();
    const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), Number(day));
    return date > today;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => changeMonth(-1)}>
          <MaterialCommunityIcons name="chevron-left" size={24} color={theme.colors.onSurfaceVariant} />
        </TouchableOpacity>
        <Text style={[styles.monthTitle, { color: theme.colors.onSurface }]}>
          {currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
        </Text>
        <TouchableOpacity
          onPress={() => !isFutureMonth() && changeMonth(1)}
          disabled={isFutureMonth()}
        >
          <MaterialCommunityIcons
            name="chevron-right"
            size={24}
            color={isFutureMonth() ? theme.colors.outline : theme.colors.onSurfaceVariant}
          />
        </TouchableOpacity>
      </View>

      <View style={styles.grid}>
        <View style={styles.row}>
          {days.map((day) => (
            <View key={day} style={[styles.cell, { width: dayWidth }]}>
              <Text style={[styles.dayLabel, { color: theme.colors.onSurfaceVariant }]}>{day}</Text>
            </View>
          ))}
        </View>

        <View style={styles.datesContainer}>
          {dates.map((date, index) => {
            const dayData = getDayData(date);
            const selected = isSelected(date);
            const steps = dayData?.steps || 0;
            const goal = dayData?.goal || 10000;
            const progress = steps / goal;
            const future = isFutureDate(date);

            return (
              <View key={index} style={[styles.cell, { width: dayWidth, height: dayWidth }]}>
                {date !== '' && (
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => {
                      if (future || !onSelectDate) return;
                      const dateStr = `${currentMonth.getFullYear()}-${(currentMonth.getMonth() + 1).toString().padStart(2, '0')}-${date.padStart(2, '0')}`;
                      onSelectDate(dateStr);
                    }}
                    disabled={future}
                  >
                    <DayProgress
                      progress={progress}
                      color={selected ? theme.colors.onPrimary : theme.colors.primary}
                      unfilledColor={selected ? 'rgba(255,255,255,0.3)' : theme.colors.surfaceVariant}
                      fillColor={selected ? theme.colors.primary : 'transparent'}
                      size={36}
                    >
                      <Text style={[
                        styles.dateText,
                        { color: future ? theme.colors.outline : (selected ? theme.colors.onPrimary : theme.colors.onSurface) },
                      ]}>{date}</Text>
                    </DayProgress>
                  </TouchableOpacity>
                )}
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingHorizontal: 8,
  },
  monthTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  grid: {
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  datesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayLabel: {
    fontSize: 12,
  },
  dateBubble: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateText: {
    fontSize: 12,
  },
});

export default ReportCalendar;
