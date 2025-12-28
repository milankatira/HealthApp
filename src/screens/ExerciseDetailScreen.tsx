import React, { useEffect, useState } from 'react';
// Re-saving to trigger IDE index update
import {
    StyleSheet,
    View,
    ScrollView,
    Image,
    Dimensions,
    ActivityIndicator,
    TouchableOpacity,
    Linking,
} from 'react-native';
import { Text, useTheme, Surface, Chip, IconButton } from 'react-native-paper';
import Animated, { FadeInUp } from 'react-native-reanimated';
import _MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
const MaterialCommunityIcons = _MaterialCommunityIcons as any;
import { getExerciseById, getExerciseImageSource, searchYouTubeVideos } from '../services/exerciseApi';

const { width } = Dimensions.get('window');

const ExerciseDetailScreen = ({ route, navigation }: any) => {
    const exercise = route?.params?.exercise;
    const theme = useTheme();
    const [detail, setDetail] = useState<any>(exercise || {});
    const [videos, setVideos] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [exerciseImageSource, setExerciseImageSource] = useState<any>(null);
    const [imageLoading, setImageLoading] = useState(true);

    const normalizeAndSetImage = async (id: string) => {
        try {
            setImageLoading(true);
            const source = getExerciseImageSource(id, '360');
            const response = await fetch(source.uri, { headers: source.headers });

            // Check if response is successful
            if (!response.ok) throw new Error('Image fetch failed');

            const blob = await response.blob();
            const base64Data = await new Promise<string>((resolve) => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(reader.result as string);
                reader.readAsDataURL(blob);
            });

            // The user hint was right: sometimes it's mislabeled as image/png
            // We force it to image/gif to wake up the Fresco animation engine
            const normalizedData = base64Data.replace('data:image/png', 'data:image/gif');
            setExerciseImageSource({ uri: normalizedData });
        } catch (error) {
            console.error('Animation normalization failed:', error);
            // Fallback to direct URI
            setExerciseImageSource(getExerciseImageSource(id, '360'));
        } finally {
            setImageLoading(false);
        }
    };

    useEffect(() => {
        if (!exercise) {
            setLoading(false);
            return;
        }
        loadData();
    }, [exercise]);

    const loadData = async () => {
        try {
            setLoading(true);
            const [fullDetail, youtubeResults] = await Promise.all([
                getExerciseById(exercise.id),
                searchYouTubeVideos(`${exercise.name} exercise tutorial`)
            ]);

            setDetail(fullDetail);
            setVideos(youtubeResults.slice(0, 5));

            // Start animation normalization
            await normalizeAndSetImage(exercise.id);
        } catch (error) {
            console.error('Failed to load exercise details:', error);
        } finally {
            setLoading(false);
        }
    };

    const renderHeader = () => (
        <Surface style={styles.imageContainer} elevation={0}>
            {imageLoading ? (
                <View style={styles.center}>
                    <ActivityIndicator color={theme.colors.primary} />
                </View>
            ) : (
                <Image
                    source={exerciseImageSource}
                    style={styles.gif}
                    resizeMode="contain"
                    fadeDuration={0} // Critical for avoiding GIF frame stalling
                />
            )}
            <Surface style={styles.headerOverlay} elevation={0}>
                <View style={styles.overlayContent}>
                    <Chip style={styles.bodyPartChip}>{detail.bodyPart.toUpperCase()}</Chip>
                    <Text variant="headlineMedium" style={styles.exerciseName}>
                        {detail.name.split(' ').map((word: string) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}
                    </Text>
                </View>
            </Surface>
        </Surface>
    );

    const renderStats = () => (
        <View style={styles.statsContainer}>
            <Surface style={styles.statBox} elevation={1}>
                <MaterialCommunityIcons name="target" size={24} color={theme.colors.primary} />
                <Text style={styles.statLabel}>Target</Text>
                <Text style={styles.statValue}>{detail.target}</Text>
            </Surface>
            <Surface style={styles.statBox} elevation={1}>
                <MaterialCommunityIcons name="dumbbell" size={24} color={theme.colors.primary} />
                <Text style={styles.statLabel}>Equipment</Text>
                <Text style={styles.statValue}>{detail.equipment}</Text>
            </Surface>
        </View>
    );

    const renderInstructions = () => (
        <Animated.View entering={FadeInUp.delay(200).duration(800)} style={styles.section}>
            <Text variant="titleLarge" style={styles.sectionTitle}>Instructions</Text>
            {detail.instructions && detail.instructions.length > 0 ? (
                detail.instructions.map((step: string, index: number) => (
                    <View key={index} style={styles.stepRow}>
                        <View style={[styles.stepNumber, { backgroundColor: theme.colors.primary }]}>
                            <Text style={styles.stepNumberText}>{index + 1}</Text>
                        </View>
                        <Text style={styles.stepText}>{step}</Text>
                    </View>
                ))
            ) : (
                <Text style={styles.emptyText}>No instructions available</Text>
            )}
        </Animated.View>
    );

    const renderVideos = () => (
        <View style={styles.section}>
            <Text variant="titleLarge" style={styles.sectionTitle}>YouTube Tutorials</Text>
            {videos.length > 0 ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.videoScroll}>
                    {videos.map((item: any, index: number) => (
                        <TouchableOpacity
                            key={index}
                            onPress={() => Linking.openURL(`https://www.youtube.com/watch?v=${item.video.videoId}`)}
                            style={styles.videoCard}
                        >
                            <Image
                                source={{ uri: item.video.thumbnails[0].url }}
                                style={styles.videoThumbnail}
                            />
                            <View style={styles.videoInfo}>
                                <Text numberOfLines={2} style={styles.videoTitle}>{item.video.title}</Text>
                                <Text style={styles.videoChannel}>{item.video.channelName}</Text>
                            </View>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            ) : (
                <Text style={styles.emptyText}>No videos found</Text>
            )}
        </View>
    );

    if (loading && !detail.instructions) {
        return (
            <View style={[styles.container, styles.center, { backgroundColor: theme.colors.background }]}>
                <ActivityIndicator size="large" color={theme.colors.primary} />
                <Text style={{ marginTop: 16, opacity: 0.6 }}>Fetching everything for you...</Text>
            </View>
        );
    }

    return (
        <ScrollView style={[styles.container, { backgroundColor: theme.colors.background }]}>
            {renderHeader()}
            <View style={styles.content}>
                {renderStats()}
                {renderInstructions()}
                {renderVideos()}
            </View>
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    center: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    imageContainer: {
        width: width,
        height: width, // Square "full" aspect
        backgroundColor: '#FFFFFF',
    },
    gif: {
        width: '100%',
        height: '100%',
    },
    headerOverlay: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        padding: 24,
        backgroundColor: 'rgba(15, 23, 42, 0.8)',
    },
    overlayContent: {
        gap: 8,
    },
    bodyPartChip: {
        backgroundColor: '#2DD4BF',
        alignSelf: 'flex-start',
        borderRadius: 8,
    },
    exerciseName: {
        color: '#FFFFFF',
        fontWeight: 'bold',
    },
    content: {
        padding: 24,
        marginTop: -30,
        borderTopLeftRadius: 30,
        borderTopRightRadius: 30,
        backgroundColor: '#0F172A',
        minHeight: 500,
    },
    statsContainer: {
        flexDirection: 'row',
        gap: 16,
        marginBottom: 32,
    },
    statBox: {
        flex: 1,
        padding: 16,
        borderRadius: 20,
        alignItems: 'center',
        backgroundColor: '#1E293B',
        gap: 4,
    },
    statLabel: {
        fontSize: 12,
        color: 'rgba(255, 255, 255, 0.5)',
    },
    statValue: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#FFFFFF',
        textTransform: 'capitalize',
    },
    section: {
        marginBottom: 32,
    },
    sectionTitle: {
        color: '#FFFFFF',
        fontWeight: '900',
        marginBottom: 16,
    },
    stepRow: {
        flexDirection: 'row',
        gap: 16,
        marginBottom: 16,
    },
    stepNumber: {
        width: 28,
        height: 28,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
    },
    stepNumberText: {
        color: '#000',
        fontWeight: 'bold',
    },
    stepText: {
        flex: 1,
        color: 'rgba(255, 255, 255, 0.7)',
        lineHeight: 22,
    },
    videoScroll: {
        marginHorizontal: -24,
        paddingHorizontal: 24,
    },
    videoCard: {
        width: 240,
        marginRight: 16,
        backgroundColor: '#1E293B',
        borderRadius: 16,
        overflow: 'hidden',
    },
    videoThumbnail: {
        width: '100%',
        height: 135,
    },
    videoInfo: {
        padding: 12,
    },
    videoTitle: {
        color: '#FFFFFF',
        fontSize: 13,
        fontWeight: 'bold',
    },
    videoChannel: {
        color: 'rgba(255, 255, 255, 0.5)',
        fontSize: 11,
        marginTop: 4,
    },
    emptyText: {
        color: 'rgba(255, 255, 255, 0.4)',
        textAlign: 'center',
    },
});

export default ExerciseDetailScreen;
