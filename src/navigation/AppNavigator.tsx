import React from 'react';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {View, StyleSheet, Platform, Dimensions} from 'react-native';
import _MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
const MaterialCommunityIcons = _MaterialCommunityIcons as any;
import {createStackNavigator} from '@react-navigation/stack';
import HomeScreen from '../screens/HomeScreen';
import WorkoutScreen from '../screens/WorkoutScreen';
import ProgressScreen from '../screens/ProgressScreen';
import ProfileScreen from '../screens/ProfileScreen';
import ExerciseScreen from '../screens/ExerciseScreen';
import ExerciseDetailScreen from '../screens/ExerciseDetailScreen';
import {COLORS, SPACING, BORDER_RADIUS} from '../theme';
import {useAppTheme} from '../context/ThemeContext';

const Tab = createBottomTabNavigator();
const LearnStack = createStackNavigator();

const LearnStackNavigator = () => {
  const {isDarkMode} = useAppTheme();
  const headerBackground = isDarkMode
    ? COLORS.surfaceDark
    : COLORS.surfaceLight;
  const headerTintColor = isDarkMode ? '#fff' : '#0F172A';

  return (
    <LearnStack.Navigator>
      <LearnStack.Screen
        name="LearnMain"
        component={ExerciseScreen}
        options={{headerShown: false}}
      />
      <LearnStack.Screen
        name="ExerciseDetail"
        component={ExerciseDetailScreen}
        options={{
          title: 'Exercise Details',
          headerBackTitle: 'Back',
          headerStyle: {backgroundColor: headerBackground},
          headerTintColor: headerTintColor,
          headerTitleStyle: {fontWeight: '600'},
        }}
      />
    </LearnStack.Navigator>
  );
};

const AppNavigator = () => {
  const {isDarkMode} = useAppTheme();
  const backgroundColor = isDarkMode ? COLORS.surfaceDark : COLORS.surfaceLight;
  const borderColor = isDarkMode ? COLORS.borderDark : COLORS.borderLight;

  return (
    <Tab.Navigator
      screenOptions={({route}) => ({
        headerShown: false,
        tabBarIcon: ({color, size, focused}) => {
          let iconName = 'home';
          if (route.name === 'Home')
            iconName = focused ? 'home' : 'home-outline';
          else if (route.name === 'Workouts')
            iconName = focused ? 'run' : 'run-fast';
          else if (route.name === 'Learn')
            iconName = focused
              ? 'book-open-variant'
              : 'book-open-blank-variant';
          else if (route.name === 'Progress')
            iconName = focused ? 'chart-box' : 'chart-box-outline';
          else if (route.name === 'Profile')
            iconName = focused ? 'account' : 'account-outline';

          return (
            <View style={styles.iconContainer}>
              <MaterialCommunityIcons
                name={iconName}
                size={size}
                color={color}
              />
              {focused && (
                <View
                  style={[
                    styles.activeIndicator,
                    {backgroundColor: COLORS.primary},
                  ]}
                />
              )}
            </View>
          );
        },
        tabBarStyle: {
          backgroundColor: backgroundColor,
          borderTopWidth: 1,
          borderTopColor: borderColor,
          elevation: 20,
          height: Platform.OS === 'ios' ? 88 : 72,
          paddingBottom: Platform.OS === 'ios' ? 28 : 8,
          paddingTop: 8,
          shadowColor: '#000',
          shadowOffset: {width: 0, height: -4},
          shadowOpacity: isDarkMode ? 0.3 : 0.08,
          shadowRadius: 12,
        },
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: isDarkMode
          ? 'rgba(255, 255, 255, 0.4)'
          : 'rgba(0, 0, 0, 0.4)',
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: 4,
        },
      })}>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Workouts" component={WorkoutScreen} />
      <Tab.Screen name="Learn" component={LearnStackNavigator} />
      <Tab.Screen name="Progress" component={ProgressScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  activeIndicator: {
    position: 'absolute',
    bottom: -6,
    width: 4,
    height: 4,
    borderRadius: 2,
  },
});

export default AppNavigator;
