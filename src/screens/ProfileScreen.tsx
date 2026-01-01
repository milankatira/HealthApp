import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  ScrollView,
  View,
  SafeAreaView,
  Alert,
  Dimensions,
  TouchableOpacity,
  Platform,
} from 'react-native';
import {
  Text,
  TextInput,
  Button,
  useTheme,
  Avatar,
  Divider,
  Surface,
  Switch,
} from 'react-native-paper';
import Animated, { FadeInDown } from 'react-native-reanimated';
import _Icon from 'react-native-vector-icons/MaterialCommunityIcons';
const Icon = _Icon as any;
import {
  getUserProfile,
  getUserGoals,
  saveUserProfile,
  saveUserGoals,
} from '../utils/storage';
import { useAppTheme } from '../context/ThemeContext';
import { COLORS, SPACING, BORDER_RADIUS } from '../theme';

const { width } = Dimensions.get('window');

const ProfileScreen = () => {
  const theme = useTheme();
  const { themeMode, setThemeMode, isDarkMode } = useAppTheme();
  const [profile, setProfile] = useState({ name: '', age: '', weight: '', height: '' });
  const [goals, setGoals] = useState({ steps: '', calories: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      const p = await getUserProfile();
      const g = await getUserGoals();
      setProfile({
        name: p.name,
        age: (p.age ?? 0).toString(),
        weight: (p.weight ?? 0).toString(),
        height: (p.height ?? 170).toString(),
      });
      setGoals({ steps: g.steps.toString(), calories: g.calories.toString() });
    };
    loadData();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveUserProfile({
        name: profile.name,
        age: parseInt(profile.age) || 0,
        weight: parseInt(profile.weight) || 0,
        height: parseInt(profile.height) || 0,
      });
      await saveUserGoals({
        steps: parseInt(goals.steps) || 0,
        calories: parseInt(goals.calories) || 0,
      });
      Alert.alert('Success', 'Profile and goals updated successfully!');
    } catch (error) {
      Alert.alert('Error', 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetData = () => {
    Alert.alert(
      'Reset All Data',
      'Are you sure you want to reset all fitness data?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            Alert.alert('Data Reset', 'All fitness data has been reset.');
          },
        },
      ],
    );
  };

  const SettingItem = ({
    icon,
    label,
    value,
    onPress,
    rightElement,
  }: {
    icon: string;
    label: string;
    value?: string;
    onPress?: () => void;
    rightElement?: React.ReactNode;
  }) => (
    <TouchableOpacity
      onPress={onPress}
      disabled={!onPress}
      activeOpacity={0.7}
      style={styles.settingItem}>
      <View
        style={[
          styles.settingIcon,
          { backgroundColor: isDarkMode ? '#333' : '#F0F0F0' },
        ]}>
        <Icon
          name={icon}
          size={22}
          color={isDarkMode ? '#fff' : theme.colors.primary}
        />
      </View>
      <View style={styles.settingContent}>
        <Text style={[styles.settingLabel, { color: theme.colors.onSurface }]}>
          {label}
        </Text>
        {value && (
          <Text
            style={[
              styles.settingValue,
              { color: theme.colors.onSurfaceVariant },
            ]}>
            {value}
          </Text>
        )}
      </View>
      {rightElement || (
        <Icon
          name="chevron-right"
          size={20}
          color={theme.colors.onSurfaceVariant}
        />
      )}
    </TouchableOpacity>
  );

  return (
    <View
      style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <Animated.View entering={FadeInDown.duration(600)}>
          <View
            style={[
              styles.headerContainer,
              { backgroundColor: theme.colors.surface },
            ]}>
            <View style={styles.headerContent}>
              <View style={styles.avatarContainer}>
                <Avatar.Text
                  size={80}
                  label={(profile.name || 'MK').substring(0, 2).toUpperCase()}
                  style={{ backgroundColor: COLORS.primary + '20' }}
                  labelStyle={{ color: COLORS.primary, fontWeight: 'bold' }}
                />
                <View style={[styles.editBadge, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outline }]}>
                  <Icon name="pencil" size={14} color={theme.colors.onSurface} />
                </View>
              </View>
              <Text style={[styles.headerName, { color: theme.colors.onSurface }]}>
                {profile.name || 'Your Profile'}
              </Text>
              <Text style={[styles.headerSubtitle, { color: theme.colors.onSurfaceVariant }]}>Health Enthusiast</Text>
            </View>
          </View>
        </Animated.View>

        <View style={styles.contentContainer}>
          <Animated.View entering={FadeInDown.delay(100).duration(600)}>
            <Text style={[styles.sectionHeader, { color: theme.colors.onSurface }]}>
              Settings
            </Text>
            <Surface
              style={[styles.sectionCard, { backgroundColor: theme.colors.surface }]}
              elevation={1}>
              <View style={styles.themeSelector}>
                <View style={styles.settingIcon}>
                  <Icon
                    name="theme-light-dark"
                    size={22}
                    color={theme.colors.primary}
                  />
                </View>
                <Text style={[styles.settingLabel, { flex: 1, color: theme.colors.onSurface }]}>
                  Dark Mode
                </Text>
                <Switch
                  value={isDarkMode}
                  onValueChange={val => setThemeMode(val ? 'dark' : 'light')}
                  color={theme.colors.primary}
                />
              </View>
            </Surface>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(200).duration(600)}>
            <Text style={[styles.sectionHeader, { color: theme.colors.onSurface }]}>
              Personal Info
            </Text>
            <Surface
              style={[styles.sectionCard, { backgroundColor: theme.colors.surface }]}
              elevation={1}>
              <TextInput
                label="Name"
                value={profile.name}
                onChangeText={text => setProfile({ ...profile, name: text })}
                mode="flat"
                style={styles.input}
                underlineColor="transparent"
                activeUnderlineColor={theme.colors.primary}
              />
              <Divider />
              <TextInput
                label="Age"
                value={profile.age}
                onChangeText={text => setProfile({ ...profile, age: text })}
                keyboardType="numeric"
                mode="flat"
                style={styles.input}
                underlineColor="transparent"
                activeUnderlineColor={theme.colors.primary}
              />
              <Divider />
              <TextInput
                label="Weight (kg)"
                value={profile.weight}
                onChangeText={text => setProfile({ ...profile, weight: text })}
                keyboardType="numeric"
                mode="flat"
                style={styles.input}
                underlineColor="transparent"
                activeUnderlineColor={theme.colors.primary}
              />
              <Divider />
              <TextInput
                label="Height (cm)"
                value={profile.height}
                onChangeText={text => setProfile({ ...profile, height: text })}
                keyboardType="numeric"
                mode="flat"
                style={styles.input}
                underlineColor="transparent"
                activeUnderlineColor={theme.colors.primary}
              />
            </Surface>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(300).duration(600)}>
            <Text style={[styles.sectionHeader, { color: theme.colors.onSurface }]}>
              Daily Goals
            </Text>
            <Surface
              style={[styles.sectionCard, { backgroundColor: theme.colors.surface }]}
              elevation={1}>
              <TextInput
                label="Daily Steps Goal"
                value={goals.steps}
                onChangeText={text => setGoals({ ...goals, steps: text })}
                keyboardType="numeric"
                mode="flat"
                style={styles.input}
                underlineColor="transparent"
                activeUnderlineColor={theme.colors.primary}
                right={<TextInput.Icon icon="shoe-print" />}
              />
              <Divider />
              <TextInput
                label="Daily Calories Goal (kcal)"
                value={goals.calories}
                onChangeText={text => setGoals({ ...goals, calories: text })}
                keyboardType="numeric"
                mode="flat"
                style={styles.input}
                underlineColor="transparent"
                activeUnderlineColor={theme.colors.primary}
                right={<TextInput.Icon icon="fire" />}
              />
            </Surface>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(400).duration(600)}>
            <Button
              mode="contained"
              onPress={handleSave}
              loading={saving}
              style={styles.saveBtn}
              contentStyle={{ height: 50 }}
              labelStyle={{ fontSize: 16, fontWeight: 'bold' }}>
              Save Changes
            </Button>

            <TouchableOpacity
              onPress={handleResetData}
              style={styles.resetBtn}>
              <Text style={{ color: theme.colors.error, fontWeight: '600' }}>
                Reset All Data
              </Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: 0 },
  headerContainer: {
    paddingTop: Platform.OS === 'ios' ? 60 : 80,
    paddingBottom: 20,
    paddingHorizontal: SPACING.lg,
  },
  headerContent: {
    alignItems: 'center',
  },
  avatarContainer: {
    marginBottom: SPACING.md,
    position: 'relative',
  },
  editBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  headerName: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    fontWeight: '500',
  },
  contentContainer: {
    padding: SPACING.lg,
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: SPACING.sm,
    marginTop: SPACING.md,
    marginLeft: 4,
    opacity: 0.7,
    textTransform: 'uppercase',
  },
  sectionCard: {
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
    marginBottom: SPACING.sm,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
    backgroundColor: 'rgba(0,0,0,0.05)',
  },
  settingContent: {
    flex: 1,
  },
  settingLabel: {
    fontSize: 16,
    fontWeight: '500',
  },
  settingValue: {
    fontSize: 12,
    marginTop: 2,
  },
  input: {
    backgroundColor: 'transparent',
    height: 56,
  },
  themeSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
  },
  saveBtn: {
    borderRadius: BORDER_RADIUS.full,
    marginTop: SPACING.lg,
    elevation: 4,
  },
  resetBtn: {
    alignItems: 'center',
    padding: SPACING.md,
    marginTop: SPACING.sm,
  },
});

export default ProfileScreen;
