import React, {useEffect, useRef} from 'react';
import {View, Text, StyleSheet, Animated, Easing} from 'react-native';
import Svg, {Circle, Defs, LinearGradient, Stop} from 'react-native-svg';
import {useAppTheme} from '../context/ThemeContext';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface ProgressRingProps {
  progress: number;
  size: number;
  strokeWidth: number;
  color: string;
  backgroundColor: string;
  label: string;
  value: string | number;
  showAnimation?: boolean;
}

const ProgressRing: React.FC<ProgressRingProps> = ({
  progress,
  size,
  strokeWidth,
  color,
  backgroundColor,
  label,
  value,
  showAnimation = true,
}) => {
  const {isDarkMode} = useAppTheme();
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const animatedValue = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (showAnimation) {
      Animated.timing(animatedValue, {
        toValue: Math.min(progress, 1),
        duration: 1500,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else {
      animatedValue.setValue(Math.min(progress, 1));
    }
  }, [progress, showAnimation]);

  useEffect(() => {
    if (progress >= 1) {
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [progress]);

  const strokeDashoffset = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: [circumference, 0],
  });

  const theme = useAppTheme();
  const textColor = isDarkMode
    ? COLORS.textPrimaryDark
    : COLORS.textPrimaryLight;
  const secondaryColor = isDarkMode
    ? COLORS.textTertiaryDark
    : COLORS.textTertiaryLight;

  return (
    <View style={[styles.container, {width: size, height: size}]}>
      <Animated.View style={{transform: [{scale: pulseAnim}]}}>
        <Svg width={size} height={size}>
          <Defs>
            <LinearGradient
              id="progressGradient"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%">
              <Stop offset="0%" stopColor={color} stopOpacity={0.8} />
              <Stop offset="100%" stopColor={color} stopOpacity={1} />
            </LinearGradient>
          </Defs>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={backgroundColor}
            strokeWidth={strokeWidth}
            fill="transparent"
          />
          <AnimatedCircle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="url(#progressGradient)"
            strokeWidth={strokeWidth}
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            rotation="-90"
            origin={`${size / 2}, ${size / 2}`}
          />
        </Svg>
      </Animated.View>
      <View style={styles.content}>
        <Text style={[styles.value, {color: textColor}]}>{value}</Text>
        <Text style={[styles.label, {color: secondaryColor}]}>{label}</Text>
      </View>
    </View>
  );
};

const COLORS = {
  textPrimaryDark: '#FFFFFF',
  textPrimaryLight: '#0F172A',
  textTertiaryDark: 'rgba(255, 255, 255, 0.5)',
  textTertiaryLight: 'rgba(15, 23, 42, 0.5)',
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    position: 'absolute',
    alignItems: 'center',
  },
  value: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -1,
  },
  label: {
    fontSize: 14,
    marginTop: 4,
    fontWeight: '500',
  },
});

export default ProgressRing;
