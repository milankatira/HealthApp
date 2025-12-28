import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, StyleSheet, Platform } from 'react-native';
import _MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
const MaterialCommunityIcons = _MaterialCommunityIcons as any;
import { createStackNavigator } from '@react-navigation/stack';
import HomeScreen from '../screens/HomeScreen';
import WorkoutScreen from '../screens/WorkoutScreen';
import ProgressScreen from '../screens/ProgressScreen';
import ProfileScreen from '../screens/ProfileScreen';
import ExerciseScreen from '../screens/ExerciseScreen';
import ExerciseDetailScreen from '../screens/ExerciseDetailScreen';
import { COLORS } from '../theme';

const Tab = createBottomTabNavigator();
const LearnStack = createStackNavigator();

const LearnStackNavigator = () => (
    <LearnStack.Navigator>
        <LearnStack.Screen
            name="LearnMain"
            component={ExerciseScreen}
            options={{ headerShown: false }}
        />
        <LearnStack.Screen
            name="ExerciseDetail"
            component={ExerciseDetailScreen}
            options={{
                title: 'Exercise Details',
                headerBackTitle: 'Back',
            }}
        />
    </LearnStack.Navigator>
);

const AppNavigator = () => {
    return (
        <Tab.Navigator
            screenOptions={({ route }) => ({
                headerShown: false,
                tabBarIcon: ({ color, size, focused }) => {
                    let iconName = 'home';
                    if (route.name === 'Home') iconName = focused ? 'home' : 'home-outline';
                    else if (route.name === 'Workouts') iconName = focused ? 'run' : 'run-fast';
                    else if (route.name === 'Learn') iconName = focused ? 'book-open-variant' : 'book-open-blank-variant';
                    else if (route.name === 'Progress') iconName = focused ? 'chart-box' : 'chart-box-outline';
                    else if (route.name === 'Profile') iconName = focused ? 'account' : 'account-outline';

                    return <MaterialCommunityIcons name={iconName} size={size} color={color} />;
                },
                tabBarStyle: {
                    backgroundColor: '#0F172A',
                    borderTopWidth: 0,
                    elevation: 10,
                    height: Platform.OS === 'ios' ? 88 : 70,
                    paddingBottom: Platform.OS === 'ios' ? 30 : 10,
                    paddingTop: 10,
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: -4 },
                    shadowOpacity: 0.1,
                    shadowRadius: 10,
                },
                tabBarActiveTintColor: COLORS.primary,
                tabBarInactiveTintColor: 'rgba(255, 255, 255, 0.4)',
                tabBarLabelStyle: {
                    fontSize: 11,
                    fontWeight: '600',
                },
            })}
        >
            <Tab.Screen name="Home" component={HomeScreen} />
            <Tab.Screen name="Workouts" component={WorkoutScreen} />
            <Tab.Screen name="Learn" component={LearnStackNavigator} />
            <Tab.Screen name="Progress" component={ProgressScreen} />
            <Tab.Screen name="Profile" component={ProfileScreen} />
        </Tab.Navigator>
    );
};

export default AppNavigator;
