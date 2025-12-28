import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Exercise } from '../data/exercises';

interface WorkoutCardProps {
    exercise: Exercise;
    onPress: (exercise: Exercise) => void;
}

const WorkoutCard: React.FC<WorkoutCardProps> = ({ exercise, onPress }) => {
    return (
        <TouchableOpacity style={styles.card} onPress={() => onPress(exercise)}>
            <View style={styles.emojiContainer}>
                <Text style={styles.emoji}>{exercise.emoji}</Text>
            </View>
            <View style={styles.content}>
                <Text style={styles.title}>{exercise.title}</Text>
                <View style={styles.infoRow}>
                    <Text style={styles.infoText}>{exercise.duration}</Text>
                    <Text style={styles.dot}>•</Text>
                    <Text style={styles.infoText}>{exercise.calories} kcal</Text>
                </View>
            </View>
            <View style={[styles.badge, styles[exercise.difficulty.toLowerCase() as keyof typeof styles] as any]}>
                <Text style={styles.badgeText}>{exercise.difficulty}</Text>
            </View>
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    card: {
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
        borderRadius: 16,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
    },
    emojiContainer: {
        width: 50,
        height: 50,
        borderRadius: 12,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    emoji: {
        fontSize: 28,
    },
    content: {
        flex: 1,
    },
    title: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#FFFFFF',
        marginBottom: 4,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    infoText: {
        fontSize: 13,
        color: 'rgba(255, 255, 255, 0.6)',
    },
    dot: {
        marginHorizontal: 6,
        color: 'rgba(255, 255, 255, 0.4)',
    },
    badge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
    },
    badgeText: {
        fontSize: 10,
        fontWeight: 'bold',
        color: '#FFFFFF',
    },
    beginner: {
        backgroundColor: '#4CAF50',
    },
    intermediate: {
        backgroundColor: '#FF9800',
    },
    advanced: {
        backgroundColor: '#F44336',
    },
});

export default WorkoutCard;
