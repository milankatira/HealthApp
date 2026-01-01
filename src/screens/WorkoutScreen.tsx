import React, { useState } from 'react';
import {
  StyleSheet,
  ScrollView,
  View,
  SafeAreaView,
  Platform,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { Text, useTheme, Surface } from 'react-native-paper';
import Animated, {
  FadeInDown,
  FadeInRight,
  Layout,
  FadeInUp,
} from 'react-native-reanimated';
import WorkoutCard from '../components/WorkoutCard';
import { exercises } from '../data/exercises';
import { useAppTheme } from '../context/ThemeContext';
import { COLORS, SPACING, BORDER_RADIUS } from '../theme';

const categories = ['All', 'Cardio', 'Strength', 'HIIT', 'Flexibility'];

const WorkoutScreen = () => {
  const theme = useTheme();
  const { isDarkMode } = useAppTheme();
  const [selectedCategory, setSelectedCategory] = useState('All');

  const filteredExercises =
    selectedCategory === 'All'
      ? exercises
      : exercises.filter(ex => ex.category === selectedCategory);

  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case 'Cardio':
        return COLORS.accent;
      case 'Strength':
        return COLORS.secondary;
      case 'HIIT':
        return COLORS.primary;
      case 'Flexibility':
        return COLORS.success;
      default:
        return COLORS.primary;
    }
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Animated.View entering={FadeInDown.duration(600)} style={styles.header}>
        <Text
          variant="headlineMedium"
          style={[styles.title, { color: theme.colors.onBackground }]}>
          Workouts
        </Text>
        <Text
          variant="bodyMedium"
          style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}>
          Choose your activity for today
        </Text>
      </Animated.View>

      <Animated.View
        entering={FadeInDown.delay(100).duration(600)}
        style={styles.categoryContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryList}>
          {categories.map((cat, index) => {
            const isSelected = selectedCategory === cat;
            const catColor = getCategoryColor(cat);
            return (
              <Animated.View key={cat} entering={FadeInRight.delay(index * 60)}>
                <TouchableOpacity
                  onPress={() => setSelectedCategory(cat)}
                  activeOpacity={0.7}>
                  {isSelected ? (
                    <Surface
                      style={[
                        styles.chipSelected,
                        { backgroundColor: catColor },
                      ]}
                      elevation={2}>
                      <Text style={[styles.chipText, { color: '#fff' }]}>
                        {cat}
                      </Text>
                    </Surface>
                  ) : (
                    <Surface
                      style={[
                        styles.chipSurface,
                        {
                          borderColor: theme.colors.outlineVariant,
                          backgroundColor: theme.colors.surface,
                        },
                      ]}
                      elevation={0}>
                      <Text
                        style={[
                          styles.chipText,
                          { color: theme.colors.onSurfaceVariant },
                        ]}>
                        {cat}
                      </Text>
                    </Surface>
                  )}
                </TouchableOpacity>
              </Animated.View>
            );
          })}
        </ScrollView>
      </Animated.View>

      <ScrollView
        contentContainerStyle={styles.workoutList}
        showsVerticalScrollIndicator={false}>
        <View style={styles.workoutHeader}>
          <Text
            variant="titleSmall"
            style={[
              styles.workoutCount,
              { color: theme.colors.onSurfaceVariant },
            ]}>
            {filteredExercises.length} workouts available
          </Text>
        </View>
        {filteredExercises.map((ex, index) => (
          <Animated.View
            key={ex.id}
            entering={FadeInUp.delay(index * 80).springify()}
            layout={Layout.springify()}>
            <WorkoutCard
              exercise={ex}
              onPress={() => { }}
              isDarkMode={isDarkMode}
              theme={theme}
            />
          </Animated.View>
        ))}
        <View style={styles.bottomSpacing} />
      </ScrollView>
    </SafeAreaView>
  );
};

export default WorkoutScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    padding: SPACING.lg,
    paddingTop: Platform.OS === 'ios' ? SPACING.md : SPACING.xl,
  },
  title: { fontWeight: '800' },
  subtitle: { marginTop: SPACING.xs },
  categoryContainer: { marginBottom: SPACING.lg },
  categoryList: { paddingHorizontal: SPACING.lg, paddingRight: SPACING.xl },
  chipSelected: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.sm,
    height: 40,
  },
  chipSurface: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
    marginRight: SPACING.sm,
    height: 40,
  },
  chipText: { fontWeight: '600', fontSize: 13 },
  workoutList: { padding: SPACING.lg, paddingTop: 0 },
  workoutHeader: { marginBottom: SPACING.md },
  workoutCount: { fontWeight: '500' },
  bottomSpacing: { height: SPACING.xxl * 2 },
});
