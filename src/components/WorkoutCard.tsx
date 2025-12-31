import React from 'react';
import {View, StyleSheet, TouchableOpacity} from 'react-native';
import {Text, Card, useTheme, Surface} from 'react-native-paper';
import {Exercise} from '../data/exercises';
import {COLORS, SPACING, BORDER_RADIUS} from '../theme';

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
  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty.toLowerCase()) {
      case 'beginner':
        return COLORS.success;
      case 'intermediate':
        return COLORS.warning;
      case 'advanced':
        return COLORS.accent;
      default:
        return theme?.colors?.primary || COLORS.primary;
    }
  };

  const difficultyColor = getDifficultyColor(exercise.difficulty);

  return (
    <TouchableOpacity
      onPress={() => onPress(exercise)}
      activeOpacity={0.7}
      style={styles.touchable}>
      <Card
        style={[
          styles.card,
          {backgroundColor: theme?.colors?.surface || '#fff'},
        ]}
        mode="elevated"
        elevation={1}>
        <Card.Content style={styles.content}>
          <Surface
            style={[
              styles.emojiContainer,
              {
                backgroundColor: isDarkMode
                  ? 'rgba(255,255,255,0.08)'
                  : 'rgba(0,0,0,0.04)',
              },
            ]}
            elevation={0}>
            <Text style={styles.emoji}>{exercise.emoji}</Text>
          </Surface>
          <View style={styles.textContainer}>
            <Text
              variant="titleMedium"
              style={[
                styles.title,
                {color: theme?.colors?.onSurface || '#000'},
              ]}>
              {exercise.title}
            </Text>
            <View style={styles.infoRow}>
              <Text
                variant="bodySmall"
                style={[
                  styles.infoText,
                  {color: theme?.colors?.onSurfaceVariant || 'rgba(0,0,0,0.6)'},
                ]}>
                {exercise.duration}
              </Text>
              <Text
                style={[
                  styles.dot,
                  {color: theme?.colors?.onSurfaceVariant || 'rgba(0,0,0,0.3)'},
                ]}>
                •
              </Text>
              <Text
                variant="bodySmall"
                style={[
                  styles.infoText,
                  {color: theme?.colors?.onSurfaceVariant || 'rgba(0,0,0,0.6)'},
                ]}>
                {exercise.calories} kcal
              </Text>
            </View>
          </View>
          <View style={[styles.badge, {backgroundColor: difficultyColor}]}>
            <Text variant="labelSmall" style={styles.badgeText}>
              {exercise.difficulty}
            </Text>
          </View>
        </Card.Content>
      </Card>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  touchable: {marginBottom: SPACING.md},
  card: {
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  content: {flexDirection: 'row', alignItems: 'center', padding: SPACING.md},
  emojiContainer: {
    width: 52,
    height: 52,
    borderRadius: BORDER_RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  emoji: {fontSize: 24},
  textContainer: {flex: 1},
  title: {fontWeight: '700', marginBottom: 4},
  infoRow: {flexDirection: 'row', alignItems: 'center'},
  infoText: {fontWeight: '500'},
  dot: {marginHorizontal: SPACING.sm, fontSize: 12},
  badge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.sm,
  },
  badgeText: {fontWeight: '700', color: '#fff', fontSize: 10},
});

export default WorkoutCard;
