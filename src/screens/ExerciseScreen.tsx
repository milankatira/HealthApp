import React, { useState, useEffect } from 'react';
import { StyleSheet, View, FlatList, ActivityIndicator, Image } from 'react-native';
import { Text, Searchbar, Card, Chip, useTheme, IconButton, Surface } from 'react-native-paper';
import Animated, { FadeInUp, Layout } from 'react-native-reanimated';
import _MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
const MaterialCommunityIcons = _MaterialCommunityIcons as any;
import { getAllExercises, getBodyPartList, getExercisesByBodyPart, getExerciseImageSource } from '../services/exerciseApi';

const ExerciseScreen = ({ navigation }: any) => {
    const theme = useTheme();
    const [searchQuery, setSearchQuery] = useState('');
    const [exercises, setExercises] = useState<any[]>([]);
    const [bodyPartList, setBodyPartList] = useState<string[]>([]);
    const [selectedBodyPart, setSelectedBodyPart] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    useEffect(() => {
        loadInitialData();
    }, []);

    const loadInitialData = async () => {
        try {
            setLoading(true);
            setError(false);
            const [bpList, allEx] = await Promise.all([
                getBodyPartList(),
                getAllExercises(20)
            ]);

            // Ensure we have arrays before setting state
            const safeBpList = Array.isArray(bpList) ? bpList : [];
            const safeExercises = Array.isArray(allEx) ? allEx : [];

            setBodyPartList(safeBpList);
            setExercises(safeExercises);
        } catch (error) {
            console.error('Failed to load exercise data:', error);
            setError(true);
        } finally {
            setLoading(false);
        }
    };

    const handleBodyPartSelect = async (bodyPart: string) => {
        try {
            setLoading(true);
            const isDeselecting = bodyPart === selectedBodyPart;
            setSelectedBodyPart(isDeselecting ? null : bodyPart);

            if (isDeselecting) {
                const allEx = await getAllExercises(20);
                setExercises(allEx);
            } else {
                const filteredEx = await getExercisesByBodyPart(bodyPart);
                setExercises(filteredEx);
            }
        } catch (error) {
            console.error('Failed to filter exercises:', error);
            setError(true);
        } finally {
            setLoading(false);
        }
    };

    const renderExerciseItem = ({ item, index }: { item: any; index: number }) => (
        <Animated.View
            entering={FadeInUp.delay(index * 100)}
            layout={Layout.springify()}
        >
            <Card
                style={styles.exerciseCard}
                onPress={() => navigation.navigate('ExerciseDetail', { exercise: item })}
            >
                <Surface style={styles.cardImageContainer} elevation={0}>
                    <Image
                        source={getExerciseImageSource(item.id)}
                        style={styles.cardImage}
                        resizeMode="contain"
                        fadeDuration={0} // Prevents GIF stalling on Android
                    />
                </Surface>
                <Card.Title
                    title={item.name.split(' ').map((word: string) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}
                    subtitle={`${item.bodyPart} | ${item.target}`}
                    right={(props) => <IconButton {...props} icon="chevron-right" />}
                />
                <Card.Content>
                    <View style={styles.chipRow}>
                        <Chip compact style={styles.equipmentChip}>{item.equipment}</Chip>
                    </View>
                </Card.Content>
            </Card>
        </Animated.View>
    );

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <View style={styles.header}>
                <Text variant="headlineMedium" style={styles.title}>Learn & Grow</Text>
                <Text variant="bodyMedium" style={styles.subtitle}>Discover new ways to push your limits</Text>
            </View>

            <Searchbar
                placeholder="Search exercises..."
                onChangeText={setSearchQuery}
                value={searchQuery}
                style={styles.searchBar}
            />

            <View style={styles.filterSection}>
                <FlatList
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    data={bodyPartList}
                    keyExtractor={(item) => item}
                    renderItem={({ item }) => (
                        <Chip
                            selected={selectedBodyPart === item}
                            onPress={() => handleBodyPartSelect(item)}
                            style={styles.filterChip}
                            textStyle={styles.filterChipText}
                        >
                            {item.charAt(0).toUpperCase() + item.slice(1)}
                        </Chip>
                    )}
                    contentContainerStyle={styles.filterScroll}
                />
            </View>

            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator animating={true} color={theme.colors.primary} size="large" />
                </View>
            ) : exercises.length === 0 ? (
                <View style={styles.emptyContainer}>
                    <MaterialCommunityIcons name="dumbbell" size={60} color="rgba(255, 255, 255, 0.1)" />
                    <Text variant="titleMedium" style={styles.emptyText}>No exercises found</Text>
                    <Text variant="bodySmall" style={styles.emptySubtitle}>Try adjusting your filters or checking your connection</Text>
                    <IconButton icon="refresh" mode="contained" onPress={loadInitialData} style={{ marginTop: 20 }} />
                </View>
            ) : (
                <FlatList
                    data={exercises.filter(ex => ex.name.toLowerCase().includes(searchQuery.toLowerCase()))}
                    keyExtractor={(item) => item.id}
                    renderItem={renderExerciseItem}
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                />
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        padding: 20,
        paddingTop: 60,
    },
    title: {
        fontWeight: 'bold',
        color: '#FFFFFF',
    },
    subtitle: {
        opacity: 0.6,
        color: '#FFFFFF',
        marginTop: 4,
    },
    searchBar: {
        marginHorizontal: 20,
        marginBottom: 16,
        borderRadius: 12,
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
    },
    filterSection: {
        marginBottom: 8,
    },
    filterScroll: {
        paddingHorizontal: 20,
    },
    filterChip: {
        marginRight: 8,
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
    },
    filterChipText: {
        fontSize: 12,
    },
    listContent: {
        padding: 20,
        paddingTop: 0,
    },
    exerciseCard: {
        marginBottom: 16,
        borderRadius: 16,
        overflow: 'hidden',
        backgroundColor: '#1E293B',
    },
    cardImageContainer: {
        height: 280,
        backgroundColor: '#FFFFFF',
        justifyContent: 'center',
        alignItems: 'center',
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(0, 0, 0, 0.05)',
    },
    cardImage: {
        width: '100%',
        height: '100%',
    },
    chipRow: {
        flexDirection: 'row',
        marginTop: 8,
    },
    equipmentChip: {
        backgroundColor: 'rgba(45, 212, 191, 0.1)',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 40,
    },
    emptyText: {
        color: '#FFFFFF',
        marginTop: 16,
        fontWeight: 'bold',
    },
    emptySubtitle: {
        color: 'rgba(255, 255, 255, 0.4)',
        textAlign: 'center',
        marginTop: 8,
    },
});

export default ExerciseScreen;
