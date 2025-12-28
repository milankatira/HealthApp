import React, { useState, useEffect } from 'react';
import {
    StyleSheet,
    View,
    Text,
    SafeAreaView,
    TextInput,
    TouchableOpacity,
    ScrollView,
    Alert,
} from 'react-native';
import { getUserProfile, getUserGoals, saveUserProfile, saveUserGoals } from '../utils/storage';
import GoogleFit from 'react-native-google-fit';

const ProfileScreen = () => {
    const [profile, setProfile] = useState({ name: '', age: '', weight: '' });
    const [goals, setGoals] = useState({ steps: '', calories: '' });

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
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                <View style={styles.header}>
                    <Text style={styles.title}>Profile & Goals</Text>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Personal Info</Text>
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Name</Text>
                        <TextInput
                            style={styles.input}
                            value={profile.name}
                            onChangeText={text => setProfile({ ...profile, name: text })}
                            placeholder="Your Name"
                            placeholderTextColor="rgba(255, 255, 255, 0.3)"
                        />
                    </View>
                    <View style={styles.row}>
                        <View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}>
                            <Text style={styles.label}>Age</Text>
                            <TextInput
                                style={styles.input}
                                value={profile.age}
                                onChangeText={text => setProfile({ ...profile, age: text })}
                                keyboardType="numeric"
                                placeholder="Age"
                                placeholderTextColor="rgba(255, 255, 255, 0.3)"
                            />
                        </View>
                        <View style={[styles.inputGroup, { flex: 1 }]}>
                            <Text style={styles.label}>Weight (kg)</Text>
                            <TextInput
                                style={styles.input}
                                value={profile.weight}
                                onChangeText={text => setProfile({ ...profile, weight: text })}
                                keyboardType="numeric"
                                placeholder="Weight"
                                placeholderTextColor="rgba(255, 255, 255, 0.3)"
                            />
                        </View>
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Daily Goals</Text>
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Step Goal</Text>
                        <TextInput
                            style={styles.input}
                            value={goals.steps}
                            onChangeText={text => setGoals({ ...goals, steps: text })}
                            keyboardType="numeric"
                            placeholder="10000"
                            placeholderTextColor="rgba(255, 255, 255, 0.3)"
                        />
                    </View>
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Calorie Goal (kcal)</Text>
                        <TextInput
                            style={styles.input}
                            value={goals.calories}
                            onChangeText={text => setGoals({ ...goals, calories: text })}
                            keyboardType="numeric"
                            placeholder="500"
                            placeholderTextColor="rgba(255, 255, 255, 0.3)"
                        />
                    </View>
                </View>

                <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                    <Text style={styles.saveBtnText}>Save Changes</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.disconnectBtn} onPress={handleDisconnect}>
                    <Text style={styles.disconnectBtnText}>Disconnect Google Fit</Text>
                </TouchableOpacity>
            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0F172A',
    },
    scrollContent: {
        padding: 20,
    },
    header: {
        marginBottom: 30,
        marginTop: 10,
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#FFFFFF',
    },
    section: {
        marginBottom: 24,
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        borderRadius: 20,
        padding: 20,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#A855F7',
        marginBottom: 16,
    },
    inputGroup: {
        marginBottom: 16,
    },
    label: {
        fontSize: 14,
        color: 'rgba(255, 255, 255, 0.6)',
        marginBottom: 8,
    },
    input: {
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: 12,
        padding: 12,
        color: '#FFFFFF',
        fontSize: 16,
    },
    row: {
        flexDirection: 'row',
    },
    saveBtn: {
        backgroundColor: '#A855F7',
        borderRadius: 16,
        padding: 16,
        alignItems: 'center',
        marginBottom: 16,
    },
    saveBtnText: {
        color: '#FFFFFF',
        fontSize: 18,
        fontWeight: 'bold',
    },
    disconnectBtn: {
        padding: 16,
        alignItems: 'center',
        marginBottom: 40,
    },
    disconnectBtnText: {
        color: '#EF4444',
        fontSize: 14,
        fontWeight: '600',
    },
});

export default ProfileScreen;
