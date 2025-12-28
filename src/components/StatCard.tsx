import React from 'react';
import { Text, StyleSheet, View, ViewStyle } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

interface StatCardProps {
    title: string;
    value: string | number;
    unit: string;
    colors: string[];
    emoji: string;
    style?: ViewStyle;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, unit, colors, emoji, style }) => {
    return (
        <LinearGradient colors={colors} style={[styles.card, style]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
            <View style={styles.header}>
                <Text style={styles.emoji}>{emoji}</Text>
                <Text style={styles.title}>{title}</Text>
            </View>
            <View style={styles.valueContainer}>
                <Text style={styles.value}>{value}</Text>
                <Text style={styles.unit}>{unit}</Text>
            </View>
        </LinearGradient>
    );
};

const styles = StyleSheet.create({
    card: {
        padding: 20,
        borderRadius: 20,
        width: '48%',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
        marginBottom: 16,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    emoji: {
        fontSize: 20,
        marginRight: 8,
    },
    title: {
        fontSize: 14,
        fontWeight: '600',
        color: 'rgba(255, 255, 255, 0.8)',
    },
    valueContainer: {
        flexDirection: 'row',
        alignItems: 'baseline',
    },
    value: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#FFFFFF',
    },
    unit: {
        fontSize: 12,
        color: 'rgba(255, 255, 255, 0.7)',
        marginLeft: 4,
    },
});

export default StatCard;
