import React, { useState, useEffect } from 'react';
import { StyleSheet, View, SafeAreaView, ScrollView, Alert, Platform } from 'react-native';
import { Text, TextInput, Button, useTheme, Card, Avatar, Divider, SegmentedButtons, IconButton } from 'react-native-paper';
import { getUserProfile, getUserGoals, saveUserProfile, saveUserGoals } from '../utils/storage';
import GoogleFit from 'react-native-google-fit';
import { useAppTheme } from '../context/ThemeContext';

const ProfileScreen = () => {
    const theme = useTheme();
    const { themeMode, setThemeMode } = useAppTheme();
    const [profile, setProfile] = useState({ name: '', age: '', weight: '' });
    const [goals, setGoals] = useState({ steps: '', calories: '' });
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        const loadData = async () => {
            const p = await getUserProfile();
            const g = await getUserGoals();
            setProfile({ name: p.name, age: p.age.toString(), weight: p.weight.toString() });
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

    const handleDisconnect = () => {
        Alert.alert('Disconnect', 'Are you sure you want to disconnect Google Fit?', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Disconnect',
                style: 'destructive',
                onPress: async () => {
                    await GoogleFit.disconnect();
                    Alert.alert('Disconnected', 'Google Fit has been disconnected.');
                },
            },
        ]);
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                <View style={styles.header}>
                    <Avatar.Text size={80} label={profile.name.substring(0, 2).toUpperCase() || 'MK'} style={styles.avatar} />
                    <Text variant="headlineSmall" style={styles.name}>{profile.name || 'Milan Katia'}</Text>
                    <Text variant="bodyMedium" style={styles.email}>Health Enthusiast</Text>
                </View>

                <Card style={styles.card}>
                    <Card.Content>
                        <Text variant="titleMedium" style={styles.sectionTitle}>Appearance</Text>
                        <SegmentedButtons
                            value={themeMode}
                            onValueChange={(val) => setThemeMode(val as any)}
                            buttons={[
                                { value: 'light', label: 'Light', icon: 'brightness-7' },
                                { value: 'system', label: 'System', icon: 'theme-light-dark' },
                                { value: 'dark', label: 'Dark', icon: 'brightness-4' },
                            ]}
                            style={styles.segmented}
                        />

                        <Divider style={styles.divider} />

                        <Text variant="titleMedium" style={styles.sectionTitle}>Daily Goals</Text>
                        <View style={styles.inputRow}>
                            <TextInput
                                label="Steps"
                                mode="outlined"
                                value={goals.steps}
                                onChangeText={text => setGoals({ ...goals, steps: text })}
                                keyboardType="numeric"
                                style={[styles.input, { flex: 1, marginRight: 8 }]}
                            />
                            <TextInput
                                label="Calories (kcal)"
                                mode="outlined"
                                value={goals.calories}
                                onChangeText={text => setGoals({ ...goals, calories: text })}
                                keyboardType="numeric"
                                style={[styles.input, { flex: 1 }]}
                            />
                        </View>

                        <Divider style={styles.divider} />

                        <Text variant="titleMedium" style={styles.sectionTitle}>Personal Info</Text>
                        <TextInput
                            label="Name"
                            mode="outlined"
                            value={profile.name}
                            onChangeText={text => setProfile({ ...profile, name: text })}
                            style={styles.input}
                        />
                        <View style={styles.inputRow}>
                            <TextInput
                                label="Age"
                                mode="outlined"
                                value={profile.age}
                                onChangeText={text => setProfile({ ...profile, age: text })}
                                keyboardType="numeric"
                                style={[styles.input, { flex: 1, marginRight: 8 }]}
                            />
                            <TextInput
                                label="Weight (kg)"
                                mode="outlined"
                                value={profile.weight}
                                onChangeText={text => setProfile({ ...profile, weight: text })}
                                keyboardType="numeric"
                                style={[styles.input, { flex: 1 }]}
                            />
                        </View>
                    </Card.Content>
                    <Card.Actions style={styles.cardActions}>
                        <Button mode="contained" onPress={handleSave} loading={saving} style={styles.saveBtn}>
                            Save Preferences
                        </Button>
                    </Card.Actions>
                </Card>

                <Button
                    mode="text"
                    onPress={handleDisconnect}
                    textColor={theme.colors.error}
                    style={styles.disconnectBtn}
                    icon="link-off"
                >
                    Disconnect Google Fit
                </Button>
            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollContent: {
        padding: 20,
        paddingBottom: 40,
    },
    header: {
        alignItems: 'center',
        marginVertical: 32,
    },
    avatar: {
        marginBottom: 16,
        backgroundColor: '#2DD4BF',
    },
    name: {
        fontWeight: 'bold',
    },
    email: {
        opacity: 0.6,
    },
    card: {
        borderRadius: 24,
        paddingVertical: 8,
        backgroundColor: '#1E293B',
    },
    sectionTitle: {
        fontWeight: 'bold',
        marginBottom: 16,
    },
    segmented: {
        marginBottom: 8,
    },
    divider: {
        marginVertical: 24,
        height: 1,
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
    },
    inputRow: {
        flexDirection: 'row',
        marginBottom: 8,
    },
    input: {
        marginBottom: 12,
        backgroundColor: 'transparent',
    },
    cardActions: {
        padding: 16,
        paddingTop: 8,
    },
    saveBtn: {
        flex: 1,
        borderRadius: 12,
        paddingVertical: 4,
    },
    disconnectBtn: {
        marginTop: 24,
    },
});

export default ProfileScreen;
