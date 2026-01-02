import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { Text, Surface, useTheme } from 'react-native-paper';

interface StatCardProps {
    title: string;
    value: string | number;
    unit: string;
    colors: string[];
    emoji: string;
    style?: ViewStyle;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, unit, colors, emoji, style }) => {
    const theme = useTheme();
    const primaryColor = colors[0];

    return (
        <Surface style={[styles.card, { backgroundColor: theme.colors.surface }, style]} elevation={2}>
            <View style={styles.header}>
                <View style={[styles.emojiContainer, { backgroundColor: primaryColor + '15' }]}>
                    <Text style={styles.emoji}>{emoji}</Text>
                </View>
                <Text style={[styles.title, { color: theme.colors.onSurfaceVariant }]}>{title}</Text>
            </View>
            <View style={styles.valueContainer}>
                <Text style={[styles.value, { color: theme.colors.onSurface }]}>{value}</Text>
                <Text style={[styles.unit, { color: theme.colors.onSurfaceVariant }]}>{unit}</Text>
            </View>
        </Surface>
    );
};

const styles = StyleSheet.create({
    card: {
        padding: 16,
        borderRadius: 24,
        width: '48%',
        marginBottom: 16,
    },
    header: {
        flexDirection: 'column',
        alignItems: 'flex-start',
        marginBottom: 12,
    },
    emojiContainer: {
        width: 36,
        height: 36,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
    },
    emoji: {
        fontSize: 18,
    },
    title: {
        fontSize: 13,
        fontWeight: '600',
        marginBottom: 4,
    },
    valueContainer: {
        flexDirection: 'row',
        alignItems: 'baseline',
    },
    value: {
        fontSize: 22,
        fontWeight: '800',
        letterSpacing: -0.5,
    },
    unit: {
        fontSize: 11,
        marginLeft: 4,
        fontWeight: '600',
    },
});

export default StatCard;
