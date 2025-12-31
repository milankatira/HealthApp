import React, {useState, useEffect} from 'react';
import {StyleSheet, View, SafeAreaView, ScrollView, Alert} from 'react-native';
import {
  Text,
  TextInput,
  Button,
  useTheme,
  Card,
  Avatar,
  Divider,
  SegmentedButtons,
  Surface,
} from 'react-native-paper';
import Animated, {FadeInDown} from 'react-native-reanimated';
import {
  getUserProfile,
  getUserGoals,
  saveUserProfile,
  saveUserGoals,
} from '../utils/storage';
import {useAppTheme} from '../context/ThemeContext';
import {SPACING, BORDER_RADIUS} from '../theme';

const ProfileScreen = () => {
  const theme = useTheme();
  const {themeMode, setThemeMode, isDarkMode} = useAppTheme();
  const [profile, setProfile] = useState({name: '', age: '', weight: ''});
  const [goals, setGoals] = useState({steps: '', calories: ''});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      const p = await getUserProfile();
      const g = await getUserGoals();
      setProfile({
        name: p.name,
        age: p.age.toString(),
        weight: p.weight.toString(),
      });
      setGoals({steps: g.steps.toString(), calories: g.calories.toString()});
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
        {text: 'Cancel', style: 'cancel'},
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

  return (
    <SafeAreaView
      style={[styles.container, {backgroundColor: theme.colors.background}]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <Animated.View
          entering={FadeInDown.duration(600)}
          style={styles.header}>
          <Surface
            style={[
              styles.avatarContainer,
              {backgroundColor: theme.colors.primaryContainer},
            ]}
            elevation={0}>
            <Avatar.Text
              size={72}
              label={(profile.name || 'MK').substring(0, 2).toUpperCase()}
              style={styles.avatar}
              labelStyle={{color: theme.colors.onPrimaryContainer}}
            />
          </Surface>
          <Text
            variant="headlineSmall"
            style={[styles.name, {color: theme.colors.onBackground}]}>
            {profile.name || 'Your Profile'}
          </Text>
          <Text
            variant="bodyMedium"
            style={[styles.email, {color: theme.colors.onSurfaceVariant}]}>
            Health Enthusiast
          </Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(100).duration(600)}>
          <Card
            style={[
              styles.card,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.outlineVariant,
              },
            ]}
            mode="elevated"
            elevation={0}>
            <Card.Content>
              <Text
                variant="titleMedium"
                style={[styles.sectionTitle, {color: theme.colors.onSurface}]}>
                Appearance
              </Text>
              <SegmentedButtons
                value={themeMode}
                onValueChange={val => setThemeMode(val as any)}
                buttons={[
                  {
                    value: 'light',
                    label: 'Light',
                    icon: 'brightness-7',
                    style: {backgroundColor: theme.colors.surface},
                  },
                  {
                    value: 'system',
                    label: 'System',
                    icon: 'theme-light-dark',
                    style: {backgroundColor: theme.colors.surface},
                  },
                  {
                    value: 'dark',
                    label: 'Dark',
                    icon: 'brightness-4',
                    style: {backgroundColor: theme.colors.surface},
                  },
                ]}
                style={styles.segmented}
                theme={{
                  colors: {
                    secondaryContainer: theme.colors.primaryContainer,
                    onSecondaryContainer: theme.colors.onPrimaryContainer,
                  },
                }}
              />

              <Divider
                style={[
                  styles.divider,
                  {backgroundColor: theme.colors.outlineVariant},
                ]}
              />

              <Text
                variant="titleMedium"
                style={[styles.sectionTitle, {color: theme.colors.onSurface}]}>
                Daily Goals
              </Text>
              <View style={styles.inputRow}>
                <TextInput
                  label="Steps"
                  mode="outlined"
                  value={goals.steps}
                  onChangeText={text => setGoals({...goals, steps: text})}
                  keyboardType="numeric"
                  style={[styles.input, {flex: 1, marginRight: SPACING.sm}]}
                  theme={{
                    colors: {
                      background: theme.colors.surface,
                      outline: theme.colors.outline,
                    },
                  }}
                />
                <TextInput
                  label="Calories (kcal)"
                  mode="outlined"
                  value={goals.calories}
                  onChangeText={text => setGoals({...goals, calories: text})}
                  keyboardType="numeric"
                  style={[styles.input, {flex: 1}]}
                  theme={{
                    colors: {
                      background: theme.colors.surface,
                      outline: theme.colors.outline,
                    },
                  }}
                />
              </View>

              <Divider
                style={[
                  styles.divider,
                  {backgroundColor: theme.colors.outlineVariant},
                ]}
              />

              <Text
                variant="titleMedium"
                style={[styles.sectionTitle, {color: theme.colors.onSurface}]}>
                Personal Info
              </Text>
              <TextInput
                label="Name"
                mode="outlined"
                value={profile.name}
                onChangeText={text => setProfile({...profile, name: text})}
                style={styles.input}
                theme={{
                  colors: {
                    background: theme.colors.surface,
                    outline: theme.colors.outline,
                  },
                }}
              />
              <View style={styles.inputRow}>
                <TextInput
                  label="Age"
                  mode="outlined"
                  value={profile.age}
                  onChangeText={text => setProfile({...profile, age: text})}
                  keyboardType="numeric"
                  style={[styles.input, {flex: 1, marginRight: SPACING.sm}]}
                  theme={{
                    colors: {
                      background: theme.colors.surface,
                      outline: theme.colors.outline,
                    },
                  }}
                />
                <TextInput
                  label="Weight (kg)"
                  mode="outlined"
                  value={profile.weight}
                  onChangeText={text => setProfile({...profile, weight: text})}
                  keyboardType="numeric"
                  style={[styles.input, {flex: 1}]}
                  theme={{
                    colors: {
                      background: theme.colors.surface,
                      outline: theme.colors.outline,
                    },
                  }}
                />
              </View>
            </Card.Content>
            <Card.Actions style={styles.cardActions}>
              <Button
                mode="contained"
                onPress={handleSave}
                loading={saving}
                style={styles.saveBtn}
                buttonColor={theme.colors.primary}
                labelStyle={{color: theme.colors.onPrimary}}
                contentStyle={{paddingVertical: 4}}>
                Save Preferences
              </Button>
            </Card.Actions>
          </Card>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200).duration(600)}>
          <Button
            mode="text"
            onPress={handleResetData}
            textColor={theme.colors.error}
            style={styles.disconnectBtn}
            icon="delete-forever">
            Reset All Data
          </Button>
        </Animated.View>

        <View style={styles.bottomSpacing} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingTop: SPACING.md,
  },
  header: {
    alignItems: 'center',
    marginVertical: SPACING.xl,
  },
  avatarContainer: {
    width: 88,
    height: 88,
    borderRadius: BORDER_RADIUS.full,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  avatar: {
    backgroundColor: 'transparent',
  },
  name: {
    fontWeight: '800',
    marginBottom: SPACING.xs,
  },
  email: {
    fontWeight: '500',
  },
  card: {
    borderRadius: BORDER_RADIUS.xl,
    borderWidth: 1,
    paddingVertical: SPACING.sm,
  },
  sectionTitle: {
    fontWeight: '700',
    marginBottom: SPACING.md,
    marginTop: SPACING.sm,
  },
  segmented: {
    marginBottom: SPACING.xs,
  },
  divider: {
    marginVertical: SPACING.lg,
    height: 1,
  },
  inputRow: {
    flexDirection: 'row',
    marginBottom: SPACING.sm,
  },
  input: {
    marginBottom: SPACING.sm,
    backgroundColor: 'transparent',
  },
  cardActions: {
    padding: SPACING.md,
    paddingTop: SPACING.sm,
  },
  saveBtn: {
    flex: 1,
    borderRadius: BORDER_RADIUS.md,
  },
  disconnectBtn: {
    marginTop: SPACING.lg,
    alignSelf: 'center',
  },
  bottomSpacing: {
    height: SPACING.xxl,
  },
});

export default ProfileScreen;
