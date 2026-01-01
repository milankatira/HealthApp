import React from 'react';
import { View, StyleSheet, TouchableOpacity, LayoutAnimation } from 'react-native';
import { Text, Surface, useTheme, ProgressBar } from 'react-native-paper';
import _MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
const MaterialCommunityIcons = _MaterialCommunityIcons as any;

interface ReportStatsCardProps {
  totalSteps: number;
  time: string;
  calories: string;
  distance: string;
  selectedType?: 'Steps' | 'Time' | 'Calorie' | 'Distance';
  onTypeChange?: (type: 'Steps' | 'Time' | 'Calorie' | 'Distance') => void;
}

const ReportStatsCard: React.FC<ReportStatsCardProps> = ({
  totalSteps,
  time,
  calories,
  distance,
  selectedType = 'Steps',
  onTypeChange,
}) => {
  const theme = useTheme();

  const handlePress = (type: 'Steps' | 'Time' | 'Calorie' | 'Distance') => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    onTypeChange?.(type);
  };

  const renderStatItem = (
    type: 'Time' | 'Calorie' | 'Distance',
    value: string,
    label: string,
    icon: string,
    color: string
  ) => {
    const isSelected = selectedType === type;
    return (
      <TouchableOpacity
        style={[
          styles.statItem,
          isSelected && { backgroundColor: theme.colors.primaryContainer, borderRadius: 12, paddingVertical: 4, paddingHorizontal: 8 }
        ]}
        onPress={() => handlePress(type)}
        activeOpacity={0.7}
      >
        <MaterialCommunityIcons name={icon} size={20} color={color} />
        <Text style={[styles.statValue, { color: theme.colors.onSurface }]}>{value}</Text>
        <Text style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>{label}</Text>
      </TouchableOpacity>
    );
  };

  const getHeaderData = () => {
    switch (selectedType) {
      case 'Time':
        return { value: time, label: 'Total time', icon: 'clock-outline' };
      case 'Calorie':
        return { value: calories, label: 'Total calories', icon: 'fire' };
      case 'Distance':
        return { value: distance, label: 'Total distance', icon: 'map-marker-outline' };
      case 'Steps':
      default:
        return { value: totalSteps.toLocaleString(), label: 'Total steps', icon: 'shoe-print' };
    }
  };

  const headerData = getHeaderData();

  return (
    <Surface style={[styles.card, { backgroundColor: theme.colors.surface }]} elevation={0}>
      <TouchableOpacity
        style={[
          styles.header,
          selectedType === 'Steps' && { backgroundColor: theme.colors.primaryContainer, borderRadius: 16, paddingVertical: 12, marginHorizontal: -12 }
        ]}
        onPress={() => handlePress('Steps')}
        activeOpacity={0.9}
      >
        <View style={styles.stepsContainer}>
          <MaterialCommunityIcons name={headerData.icon} size={24} color={theme.colors.primary} style={selectedType === 'Steps' ? styles.stepsIcon : {}} />
          <Text style={[styles.totalSteps, { color: theme.colors.onSurface }]}>{headerData.value}</Text>
        </View>
        <Text style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}>{headerData.label}</Text>
      </TouchableOpacity>

      <View style={styles.statsRow}>
        {renderStatItem('Time', time, 'time', 'clock-outline', '#F59E0B')}
        {renderStatItem('Calorie', calories, 'kcal', 'fire', '#F43F5E')}
        {renderStatItem('Distance', distance, 'km', 'map-marker-outline', '#22C55E')}
      </View>
    </Surface>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    padding: 24,
    marginBottom: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  stepsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 12,
  },
  stepsIcon: {
    transform: [{ rotate: '-45deg' }],
  },
  totalSteps: {
    fontSize: 32,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 14,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 0,
  },
  statItem: {
    alignItems: 'center',
    gap: 6,
    minWidth: 80,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 4,
  },
  statLabel: {
    fontSize: 12,
  },
});

export default ReportStatsCard;
