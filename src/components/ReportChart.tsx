import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { Text, useTheme, Surface } from 'react-native-paper';
import Svg, { Rect, Text as SvgText, G } from 'react-native-svg';

interface ReportChartProps {
  data: { label: string; value: number }[];
  type: 'Steps' | 'Time' | 'Calorie' | 'Distance';
  onTypeChange: (type: 'Steps' | 'Time' | 'Calorie' | 'Distance') => void;
}

const ReportChart: React.FC<ReportChartProps> = ({ data, type, onTypeChange }) => {
  const theme = useTheme();
  const screenWidth = Dimensions.get('window').width;
  const chartWidth = screenWidth - 48; // Padding
  const chartHeight = 220;
  const barWidth = 24;
  const maxValue = Math.max(...data.map(d => d.value), 1) * 1.2;
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  return (
    <View style={styles.container}>
      <View style={styles.chartContainer}>
        <Svg width={chartWidth} height={chartHeight}>
          {/* Y Axis Lines and Labels */}
          {[1, 2, 3, 4, 5, 6, 7].map((i) => {
            const y = chartHeight - (i * (chartHeight / 8)) - 30;
            return (
              <G key={i}>
                <SvgText
                  x="0"
                  y={y + 4}
                  fontSize="10"
                  fill={theme.colors.onSurfaceVariant}
                  textAnchor="start"
                >
                  {`${(i * (maxValue / 8)).toFixed(0)}`}
                </SvgText>
              </G>
            );
          })}

          {data.map((item, index) => {
            const height = (item.value / maxValue) * (chartHeight - 40);
            const x = 30 + (index * (barWidth + ((chartWidth - 30) - (data.length * barWidth)) / data.length));
            const y = chartHeight - height - 30;
            const isSelected = selectedIndex === index || (selectedIndex === null && index === data.length - 1);

            return (
              <G key={index} onPress={() => setSelectedIndex(index)}>
                <Rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={height}
                  fill={isSelected ? theme.colors.primary : theme.colors.primaryContainer}
                  rx={12}
                  ry={12}
                  fillOpacity={isSelected ? 1 : 0.5}
                />
                <SvgText
                  x={x + barWidth / 2}
                  y={chartHeight - 10}
                  fontSize="12"
                  fill={theme.colors.onSurfaceVariant}
                  textAnchor="middle"
                >
                  {item.label}
                </SvgText>

                {/* Invisible Rect for wider touch area */}
                <Rect
                  x={x - 5}
                  y={0}
                  width={barWidth + 10}
                  height={chartHeight}
                  fill="transparent"
                  onPress={() => setSelectedIndex(index)}
                />

                {isSelected && (
                  <G>
                    <Rect
                      x={x + barWidth / 2 - 25}
                      y={y - 35}
                      width={50}
                      height={25}
                      rx={8}
                      fill={theme.colors.surface}
                      stroke={theme.colors.outline}
                      strokeWidth={1}
                    />
                    <SvgText
                      x={x + barWidth / 2}
                      y={y - 18}
                      fontSize="10"
                      fontWeight="bold"
                      fill={theme.colors.onSurface}
                      textAnchor="middle"
                    >
                      {item.value.toLocaleString()}
                    </SvgText>
                  </G>
                )}
              </G>
            );
          })}
        </Svg>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 16,
  },
  chartContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default ReportChart;
