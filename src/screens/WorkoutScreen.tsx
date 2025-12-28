import React, { useState } from 'react';
import { StyleSheet, ScrollView, View, Text, SafeAreaView, TouchableOpacity } from 'react-native';
import WorkoutCard from '../components/WorkoutCard';
import { exercises, Exercise } from '../data/exercises';

const categories = ['All', 'Cardio', 'Strength', 'HIIT', 'Flexibility'];

const WorkoutScreen = () => {
    const [selectedCategory, setSelectedCategory] = useState('All');

    const filteredExercises = selectedCategory === 'All'
        ? exercises
        : exercises.filter(ex => ex.category === selectedCategory);

    const handlePress = (exercise: Exercise) => {
        // Implement workout start logic here
        console.log('Starting workout:', exercise.title);
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>Workouts</Text>
                <Text style={styles.subtitle}>Choose your activity for today</Text>
            </View>

            <View style={styles.categoryScrollContainer}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryList}>
                    {categories.map(cat => (
                        <TouchableOpacity
                            key={cat}
                            style={[styles.categoryBtn, selectedCategory === cat && styles.categoryBtnActive]}
                            onPress={() => setSelectedCategory(cat)}
                        >
                            <Text style={[styles.categoryText, selectedCategory === cat && styles.categoryTextActive]}>{cat}</Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            <ScrollView contentContainerStyle={styles.workoutList}>
                {filteredExercises.map(ex => (
                    <WorkoutCard key={ex.id} exercise={ex} onPress={handlePress} />
                ))}
            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0F172A',
    },
    header: {
        padding: 20,
        marginTop: 10,
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#FFFFFF',
    },
    subtitle: {
        fontSize: 16,
        color: 'rgba(255, 255, 255, 0.6)',
        marginTop: 4,
    },
    categoryScrollContainer: {
        height: 50,
        marginBottom: 20,
    },
    categoryList: {
        paddingHorizontal: 15,
    },
    categoryBtn: {
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        marginHorizontal: 5,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
    },
    categoryBtnActive: {
        backgroundColor: '#A855F7',
        borderColor: '#A855F7',
    },
    categoryText: {
        color: 'rgba(255, 255, 255, 0.7)',
        fontWeight: '600',
    },
    categoryTextActive: {
        color: '#FFFFFF',
    },
    workoutList: {
        padding: 20,
        paddingTop: 0,
    },
});

export default WorkoutScreen;
