import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text, Card, useTheme, Surface } from 'react-native-paper';
import { Exercise } from '../data/exercises';

interface WorkoutCardProps {
    exercise: Exercise;
    onPress: (exercise: Exercise) => void;
}

const WorkoutCard: React.FC<WorkoutCardProps> = ({ exercise, onPress }) => {
    const theme = useTheme();

    const getDifficultyColor = (difficulty: string) => {
        switch (difficulty.toLowerCase()) {
            case 'beginner': return '#4CAF50';
            case 'intermediate': return '#FF9800';
            case 'advanced': return '#F44336';
            default: return theme.colors.primary;
        }
    };

    return (
        <Card style={styles.card} onPress={() => onPress(exercise)}>
            <Card.Content style={styles.content}>
                <Surface style={styles.emojiContainer} elevation={1}>
                    <Text style={styles.emoji}>{exercise.emoji}</Text>
                </Surface>
                <View style={styles.textContainer}>
                    <Text variant="titleMedium" style={styles.title}>{exercise.title}</Text>
                    <View style={styles.infoRow}>
                        <Text variant="bodySmall" style={styles.infoText}>{exercise.duration}</Text>
                        <Text style={styles.dot}>•</Text>
                        <Text variant="bodySmall" style={styles.infoText}>{exercise.calories} kcal</Text>
                    </View>
                </View>
                <View style={[styles.badge, { backgroundColor: getDifficultyColor(exercise.difficulty) }]}>
                    <Text variant="labelSmall" style={styles.badgeText}>{exercise.difficulty}</Text>
                </View>
            </Card.Content>
        </Card>
    );
};

const styles = StyleSheet.create({
    card: {
        marginBottom: 16,
        borderRadius: 20,
        backgroundColor: '#1E293B',
    },
    content: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
    },
    emojiContainer: {
        width: 48,
        height: 48,
        borderRadius: 12,
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    emoji: {
        fontSize: 24,
    },
    textContainer: {
        flex: 1,
    },
    title: {
        fontWeight: 'bold',
        color: '#FFFFFF',
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 4,
    },
    infoText: {
        color: 'rgba(255, 255, 255, 0.6)',
    },
    dot: {
        marginHorizontal: 8,
        color: 'rgba(255, 255, 255, 0.3)',
    },
    badge: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
    },
    badgeText: {
        fontWeight: 'bold',
        color: '#FFFFFF',
        fontSize: 10,
    },
});

export default WorkoutCard;
