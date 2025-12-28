import React, { useState } from 'react';
import { StyleSheet, ScrollView, View, SafeAreaView, Platform } from 'react-native';
import { Text, useTheme, Surface, Chip, IconButton } from 'react-native-paper';
import Animated, { FadeInDown, FadeInUp, Layout, FadeInRight } from 'react-native-reanimated';
import WorkoutCard from '../components/WorkoutCard';
import { exercises, Exercise } from '../data/exercises';

const categories = ['All', 'Cardio', 'Strength', 'HIIT', 'Flexibility'];

const WorkoutScreen = () => {
    const theme = useTheme();
    const [selectedCategory, setSelectedCategory] = useState('All');

    const filteredExercises = selectedCategory === 'All'
        ? exercises
        : exercises.filter(ex => ex.category === selectedCategory);

    const handlePress = (exercise: Exercise) => {
        console.log('Starting workout:', exercise.title);
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <Animated.View entering={FadeInDown.duration(800)} style={styles.header}>
                <Text variant="headlineMedium" style={styles.title}>Workouts</Text>
                <Text variant="bodyMedium" style={styles.subtitle}>Choose your activity for today</Text>
            </Animated.View>

            <View style={styles.categoryContainer}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryList}>
                    {categories.map((cat, index) => (
                        <Animated.View key={cat} entering={FadeInRight.delay(index * 100)}>
                            <Chip
                                selected={selectedCategory === cat}
                                onPress={() => setSelectedCategory(cat)}
                                style={styles.chip}
                                showSelectedOverlay
                                mode="flat"
                                selectedColor={theme.colors.onPrimary}
                            >
                                {cat}
                            </Chip>
                        </Animated.View>
                    ))}
                </ScrollView>
            </View>

            <ScrollView contentContainerStyle={styles.workoutList} showsVerticalScrollIndicator={false}>
                {filteredExercises.map((ex, index) => (
                    <Animated.View
                        key={ex.id}
                        entering={FadeInUp.delay(index * 100).springify()}
                        layout={Layout.springify()}
                    >
                        <WorkoutCard exercise={ex} onPress={() => handlePress(ex)} />
                    </Animated.View>
                ))}
            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        padding: 24,
        paddingTop: Platform.OS === 'ios' ? 20 : 60,
    },
    title: {
        fontWeight: '900',
        color: '#FFFFFF',
    },
    subtitle: {
        opacity: 0.6,
        color: '#FFFFFF',
        marginTop: 4,
    },
    categoryContainer: {
        marginBottom: 24,
    },
    categoryList: {
        paddingHorizontal: 20,
    },
    chip: {
        marginRight: 8,
        borderRadius: 16,
        paddingHorizontal: 4,
    },
    workoutList: {
        padding: 20,
        paddingTop: 0,
        paddingBottom: 40,
    },
});

export default WorkoutScreen;
