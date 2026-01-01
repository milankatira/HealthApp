import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEYS = {
  USER_GOALS: '@user_goals',
  USER_PROFILE: '@user_profile',
  WORKOUT_HISTORY: '@workout_history',
};

export const saveUserGoals = async (goals: {
  steps: number;
  calories: number;
}) => {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.USER_GOALS, JSON.stringify(goals));
  } catch (e) {
    console.error('Error saving goals', e);
  }
};

export const getUserGoals = async () => {
  try {
    const goals = await AsyncStorage.getItem(STORAGE_KEYS.USER_GOALS);
    return goals ? JSON.parse(goals) : {steps: 10000, calories: 500};
  } catch (e) {
    console.error('Error getting goals', e);
    return {steps: 10000, calories: 500};
  }
};

export const saveUserProfile = async (profile: {
  name: string;
  age: number;
  weight: number;
  height?: number;
}) => {
  try {
    await AsyncStorage.setItem(
      STORAGE_KEYS.USER_PROFILE,
      JSON.stringify(profile),
    );
  } catch (e) {
    console.error('Error saving profile', e);
  }
};

export const getUserProfile = async () => {
  try {
    const profile = await AsyncStorage.getItem(STORAGE_KEYS.USER_PROFILE);
    return profile
      ? JSON.parse(profile)
      : {name: 'User', age: 25, weight: 70, height: 170};
  } catch (e) {
    console.error('Error getting profile', e);
    return {name: 'User', age: 25, weight: 70, height: 170};
  }
};
