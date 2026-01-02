import React, {useEffect, useRef} from 'react';
import {
  View,
  StyleSheet,
  Animated,
  DimensionValue,
  ViewStyle,
} from 'react-native';
import {useAppTheme} from '../context/ThemeContext';

interface ShimmerProps {
  width?: DimensionValue;
  height?: DimensionValue;
  style?: ViewStyle;
}

const Shimmer: React.FC<ShimmerProps> = ({
  width = '100%',
  height = '100%',
  style,
}) => {
  const {isDarkMode} = useAppTheme();
  const opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.7,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();

    return () => animation.stop();
  }, [opacity]);

  const backgroundColor = isDarkMode ? '#1E293B' : '#E2E8F0';

  return (
    <Animated.View
      style={[
        styles.container,
        {
          width,
          height,
          backgroundColor,
          opacity,
        },
        style,
      ]}
    />
  );
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
});

export default Shimmer;
