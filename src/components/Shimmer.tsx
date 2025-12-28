import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, DimensionValue, ViewStyle } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useAppTheme } from '../context/ThemeContext';

interface ShimmerProps {
    width?: DimensionValue;
    height?: DimensionValue;
    style?: ViewStyle;
}

const AnimatedLinearGradient = Animated.createAnimatedComponent(LinearGradient);

const Shimmer: React.FC<ShimmerProps> = ({ width = '100%', height = '100%', style }) => {
    const { isDarkMode } = useAppTheme();
    const translateX = useRef(new Animated.Value(-100)).current;

    useEffect(() => {
        const animation = Animated.loop(
            Animated.timing(translateX, {
                toValue: 100,
                duration: 1000,
                useNativeDriver: true,
            })
        );
        animation.start();

        return () => animation.stop();
    }, [translateX]);

    const backgroundColor = isDarkMode ? '#1E293B' : '#E2E8F0';
    const highlightColor = isDarkMode ? '#334155' : '#F8FAFC';

    return (
        <View style={[styles.container, { width, height, backgroundColor }, style]}>
            <AnimatedLinearGradient
                colors={[backgroundColor, highlightColor, backgroundColor]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[
                    StyleSheet.absoluteFill,
                    {
                        transform: [
                            {
                                translateX: translateX.interpolate({
                                    inputRange: [-100, 100],
                                    outputRange: ['-100%', '100%'],
                                }),
                            },
                        ],
                    },
                ]}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        overflow: 'hidden',
    },
});

export default Shimmer;
