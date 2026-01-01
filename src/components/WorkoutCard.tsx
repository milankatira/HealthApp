import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Text, Card, Surface } from 'react-native-paper';
import { Exercise } from '../data/exercises';
import { COLORS, SPACING, BORDER_RADIUS } from '../theme';

interface WorkoutCardProps {
  exercise: Exercise;
  onPress: (exercise: Exercise) => void;
  isDarkMode?: boolean;
  theme?: any;
}

const WorkoutCard: React.FC<WorkoutCardProps> = ({
  exercise,
  onPress,
  isDarkMode = false,
  theme,
}) => {
  const getDifficultyColors = (difficulty: string) => {
    switch (difficulty.toLowerCase()) {
      case 'beginner':
        return COLORS.success;
      case 'intermediate':
        return COLORS.warning;
      case 'advanced':
        return COLORS.accent;
      default:
        return COLORS.primary;
    }
  };

  const difficultyColor = getDifficultyColors(exercise.difficulty);

  return (
    <TouchableOpacity
      onPress={() => onPress(exercise)}
      activeOpacity={0.9}
      style={styles.touchable}>
      <Surface
        style={[
          styles.card,
          { backgroundColor: theme?.colors?.surface || '#fff' },
        ]}
        elevation={1}>
        <View style={styles.content}>
          <View
            style={[
              styles.emojiContainer,
              { backgroundColor: isDarkMode ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)' },
            ]}>
            <Text style={styles.emoji}>{exercise.emoji}</Text>
          </View>

          <View style={styles.textContainer}>
            <Text
              variant="titleMedium"
              style={[
                styles.title,
                { color: theme?.colors?.onSurface || '#000' },
              ]}>
              {exercise.title}
            </Text>
            <View style={styles.infoRow}>
              <Text
                variant="bodySmall"
                style={[
                  styles.infoText,
                  { color: theme?.colors?.onSurfaceVariant || 'rgba(0,0,0,0.6)' },
                ]}>
                {exercise.duration}
              </Text>
              <Text
                style={[
                  styles.dot,
                  { color: theme?.colors?.onSurfaceVariant || 'rgba(0,0,0,0.3)' },
                ]}>
                •
              </Text>
              <Text
                variant="bodySmall"
                style={[
                  styles.infoText,
                  { color: theme?.colors?.onSurfaceVariant || 'rgba(0,0,0,0.6)' },
                ]}>
                {exercise.calories} kcal
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.badge,
              { backgroundColor: difficultyColor + '15' },
            ]}>
            <Text variant="labelSmall" style={[styles.badgeText, { color: difficultyColor }]}>
              {exercise.difficulty}
            </Text>
          </View>
        </View>
      </Surface>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  touchable: {
    marginBottom: SPACING.md,
    borderRadius: BORDER_RADIUS.xl,
  },
  card: {
    borderRadius: BORDER_RADIUS.xl,
    overflow: 'hidden',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
  },
  emojiContainer: {
    width: 56,
    height: 56,
    borderRadius: BORDER_RADIUS.lg,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  emoji: { fontSize: 26 },
  textContainer: { flex: 1 },
  title: {
    fontWeight: '700',
    marginBottom: 4,
    fontSize: 16,
  },
  infoRow: { flexDirection: 'row', alignItems: 'center' },
  infoText: { fontWeight: '500', opacity: 0.7 },
  dot: { marginHorizontal: SPACING.sm, fontSize: 12 },
  badge: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: BORDER_RADIUS.full,
  },
  badgeText: {
    fontWeight: '700',
    fontSize: 11,
    textTransform: 'capitalize',
  },
});

export default WorkoutCard;
