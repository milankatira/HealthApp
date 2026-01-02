import React, {useRef, useEffect} from 'react';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {View, StyleSheet, Platform, Dimensions, Animated} from 'react-native';
import {BottomNavigation} from 'react-native-paper';
import _MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
const MaterialCommunityIcons = _MaterialCommunityIcons as any;
import HomeScreen from '../screens/HomeScreen';
import WorkoutScreen from '../screens/WorkoutScreen';
import ProgressScreen from '../screens/ProgressScreen';
import ProfileScreen from '../screens/ProfileScreen';
import {COLORS, SPACING, BORDER_RADIUS} from '../theme';
import {useAppTheme} from '../context/ThemeContext';

const Tab = createBottomTabNavigator();

const AppNavigator = () => {
  const {isDarkMode} = useAppTheme();
  const backgroundColor = isDarkMode ? COLORS.surfaceDark : COLORS.surfaceLight;
  const borderColor = isDarkMode ? COLORS.borderDark : COLORS.borderLight;

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
      }}
      tabBar={props => {
        const routes = props.state.routes.map(route => {
          let focusedIcon = 'home',
            unfocusedIcon = 'home-outline';
          if (route.name === 'Home') {
            focusedIcon = 'home';
            unfocusedIcon = 'home-outline';
          } else if (route.name === 'Workouts') {
            focusedIcon = 'run';
            unfocusedIcon = 'run-fast';
          } else if (route.name === 'Progress') {
            focusedIcon = 'chart-box';
            unfocusedIcon = 'chart-box-outline';
          } else if (route.name === 'Profile') {
            focusedIcon = 'account';
            unfocusedIcon = 'account-outline';
          }
          return {
            key: route.key,
            title: route.name,
            focusedIcon,
            unfocusedIcon,
          };
        });
        return (
          <BottomNavigation.Bar
            navigationState={{index: props.state.index, routes}}
            onTabPress={({route}) => {
              const event = props.navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!event.defaultPrevented) {
                props.navigation.navigate(route.title);
              }
            }}
            renderIcon={({route, focused, color}) => (
              <MaterialCommunityIcons
                name={focused ? route.focusedIcon : route.unfocusedIcon}
                size={24}
                color={color}
              />
            )}
            style={{
              backgroundColor: isDarkMode ? 'rgba(26, 26, 46, 0.95)' : 'rgba(255, 255, 255, 0.95)',
              position: 'absolute',
              bottom: 25,
              left: 20,
              right: 20,
              borderRadius: 35,
              height: 80,
              elevation: 0,
              shadowColor: '#000',
              shadowOffset: {width: 0, height: 10},
              shadowOpacity: isDarkMode ? 0.4 : 0.15,
              shadowRadius: 20,
              borderTopWidth: 0,
              paddingBottom: 0,
              overflow: 'hidden',
            }}
            activeColor={COLORS.primary}
            inactiveColor={
              isDarkMode ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.4)'
            }
            getAccessibilityLabel={({route}) => route.title}
            getTestID={({route}) => route.title}
            shifting={true}
            labeled={true}
          />
        );
      }}>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Workouts" component={WorkoutScreen} />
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
