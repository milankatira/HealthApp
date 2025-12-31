import React, {useEffect, useState} from 'react';
import {
  StyleSheet,
  View,
  ScrollView,
  Image,
  Dimensions,
  ActivityIndicator,
  TouchableOpacity,
  Linking,
  StatusBar,
} from 'react-native';
import {Text, useTheme, Surface} from 'react-native-paper';
import _MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
const MaterialCommunityIcons = _MaterialCommunityIcons as any;
import {
  getExerciseById,
  getExerciseImageSource,
  searchYouTubeVideos,
} from '../services/exerciseApi';
import Shimmer from '../components/Shimmer';
import {useAppTheme} from '../context/ThemeContext';
import {COLORS, SPACING, BORDER_RADIUS} from '../theme';

const {width} = Dimensions.get('window');

const ExerciseDetailScreen = ({route, navigation}: any) => {
  const exerciseId = route?.params?.exerciseId;
  const theme = useTheme();
  const {isDarkMode} = useAppTheme();
  const [detail, setDetail] = useState<any>(null);
  const [videos, setVideos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [imageLoading, setImageLoading] = useState(true);

  useEffect(() => {
    if (exerciseId) {
      loadData();
    } else {
      setLoading(false);
    }
  }, [exerciseId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [fullDetail, youtubeResults] = await Promise.all([
        getExerciseById(exerciseId),
        searchYouTubeVideos(`${exerciseId} exercise tutorial`),
      ]);
      setDetail(fullDetail || {});
      setVideos(
        Array.isArray(youtubeResults) ? youtubeResults.slice(0, 5) : [],
      );
    } catch (error) {
      console.error('Failed to load exercise details:', error);
    } finally {
      setLoading(false);
      setImageLoading(false);
    }
  };

  const renderHeader = () => (
    <View style={styles.headerBox}>
      <View style={styles.imageContainer}>
        {imageLoading ? (
          <Shimmer width="100%" height="100%" />
        ) : (
          <Image
            source={getExerciseImageSource(exerciseId)}
            style={styles.exerciseImage}
            resizeMode="cover"
          />
        )}
      </View>
      <View style={styles.infoOverlay}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}>
          <MaterialCommunityIcons name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={styles.infoContent}>
          <Text variant="labelMedium" style={styles.categoryLabel}>
            {detail?.bodyPart?.toUpperCase() || 'EXERCISE'}
          </Text>
          <Text variant="headlineMedium" style={styles.exerciseName}>
            {detail?.name
              ?.split(' ')
              .map(
                (word: string) => word.charAt(0).toUpperCase() + word.slice(1),
              )
              .join(' ') || 'Exercise'}
          </Text>
        </View>
      </View>
    </View>
  );

  const renderStats = () => (
    <View style={styles.statsRow}>
      <View
        style={[
          styles.statBox,
          {backgroundColor: isDarkMode ? '#1A1A24' : '#F8FAFC'},
        ]}>
        <View
          style={[
            styles.statIconBox,
            {backgroundColor: COLORS.primary + '20'},
          ]}>
          <MaterialCommunityIcons
            name="target"
            size={20}
            color={COLORS.primary}
          />
        </View>
        <Text variant="labelSmall" style={styles.statLabel}>
          Target
        </Text>
        <Text variant="titleSmall" style={styles.statValue}>
          {detail?.target || '-'}
        </Text>
      </View>
      <View
        style={[
          styles.statBox,
          {backgroundColor: isDarkMode ? '#1A1A24' : '#F8FAFC'},
        ]}>
        <View
          style={[
            styles.statIconBox,
            {backgroundColor: COLORS.secondary + '20'},
          ]}>
          <MaterialCommunityIcons
            name="dumbbell"
            size={20}
            color={COLORS.secondary}
          />
        </View>
        <Text variant="labelSmall" style={styles.statLabel}>
          Equipment
        </Text>
        <Text variant="titleSmall" style={styles.statValue}>
          {detail?.equipment || '-'}
        </Text>
      </View>
      <View
        style={[
          styles.statBox,
          {backgroundColor: isDarkMode ? '#1A1A24' : '#F8FAFC'},
        ]}>
        <View
          style={[styles.statIconBox, {backgroundColor: COLORS.accent + '20'}]}>
          <MaterialCommunityIcons
            name="lightning-bolt"
            size={20}
            color={COLORS.accent}
          />
        </View>
        <Text variant="labelSmall" style={styles.statLabel}>
          Secondary
        </Text>
        <Text variant="titleSmall" style={styles.statValue}>
          {detail?.secondaryMuscles?.[0] || '-'}
        </Text>
      </View>
    </View>
  );

  const renderInstructions = () => {
    const instructions = detail?.instructions || [];
    if (!instructions || instructions.length === 0) {
      return (
        <View style={styles.emptyState}>
          <MaterialCommunityIcons
            name="information"
            size={24}
            color={theme.colors.onSurfaceVariant}
          />
          <Text
            variant="bodyMedium"
            style={[styles.emptyText, {color: theme.colors.onSurfaceVariant}]}>
            No instructions available
          </Text>
        </View>
      );
    }

    return instructions.map((step: string, index: number) => (
      <View key={index} style={styles.stepRow}>
        <View style={[styles.stepNumber, {backgroundColor: COLORS.primary}]}>
          <Text style={styles.stepNumberText}>{index + 1}</Text>
        </View>
        <Text
          variant="bodyMedium"
          style={[styles.stepText, {color: theme.colors.onSurface}]}>
          {step}
        </Text>
      </View>
    ));
  };

  const renderVideos = () => {
    if (!videos || videos.length === 0) {
      return (
        <View style={styles.emptyState}>
          <MaterialCommunityIcons
            name="video-off"
            size={24}
            color={theme.colors.onSurfaceVariant}
          />
          <Text
            variant="bodyMedium"
            style={[styles.emptyText, {color: theme.colors.onSurfaceVariant}]}>
            No video tutorials found
          </Text>
        </View>
      );
    }

    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.videoScroll}>
        {videos.map((item: any, index: number) => (
          <TouchableOpacity
            key={index}
            onPress={() =>
              Linking.openURL(
                `https://www.youtube.com/watch?v=${item.video?.videoId}`,
              )
            }
            style={[
              styles.videoCard,
              {backgroundColor: isDarkMode ? '#1A1A24' : '#F8FAFC'},
            ]}
            activeOpacity={0.7}>
            <Image
              source={{uri: item.video?.thumbnails?.[0]?.url}}
              style={styles.videoThumbnail}
            />
            <View style={styles.playIconContainer}>
              <MaterialCommunityIcons name="play" size={24} color="#fff" />
            </View>
            <View style={styles.videoInfo}>
              <Text
                numberOfLines={2}
                variant="bodySmall"
                style={[styles.videoTitle, {color: theme.colors.onSurface}]}>
                {item.video?.title || 'Video'}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    );
  };

  if (loading && !detail) {
    return (
      <View
        style={[
          styles.container,
          styles.center,
          {backgroundColor: theme.colors.background},
        ]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text
          variant="bodyMedium"
          style={[styles.loadingText, {color: theme.colors.onSurfaceVariant}]}>
          Loading...
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, {backgroundColor: theme.colors.background}]}
      showsVerticalScrollIndicator={false}>
      {renderHeader()}
      <View
        style={[styles.content, {backgroundColor: theme.colors.background}]}>
        {renderStats()}
        <View style={styles.section}>
          <Text
            variant="titleMedium"
            style={[styles.sectionTitle, {color: theme.colors.onBackground}]}>
            Instructions
          </Text>
          {renderInstructions()}
        </View>
        <View style={styles.section}>
          <Text
            variant="titleMedium"
            style={[styles.sectionTitle, {color: theme.colors.onBackground}]}>
            Videos
          </Text>
          {renderVideos()}
        </View>
        <View style={styles.bottomSpacing} />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1},
  center: {justifyContent: 'center', alignItems: 'center'},
  loadingText: {marginTop: SPACING.md},
  headerBox: {position: 'relative', width: '100%', height: 320},
  imageContainer: {position: 'absolute', top: 0, left: 0, right: 0, bottom: 0},
  exerciseImage: {width: '100%', height: '100%'},
  infoOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: SPACING.md,
    backgroundColor: 'rgba(0,0,0,0.75)',
    paddingTop: 60,
  },
  backButton: {
    position: 'absolute',
    top: SPACING.md,
    left: SPACING.md,
    padding: SPACING.sm,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: BORDER_RADIUS.full,
  },
  infoContent: {},
  categoryLabel: {color: COLORS.primary, fontWeight: '700', marginBottom: 4},
  exerciseName: {color: '#fff', fontWeight: '800'},
  content: {
    padding: SPACING.lg,
    marginTop: -SPACING.md,
    borderTopLeftRadius: BORDER_RADIUS.xl,
    borderTopRightRadius: BORDER_RADIUS.xl,
  },
  statsRow: {flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.lg},
  statBox: {
    flex: 1,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  statIconBox: {
    width: 36,
    height: 36,
    borderRadius: BORDER_RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  statLabel: {
    color: COLORS.textSecondaryDark,
    fontWeight: '600',
    marginBottom: 2,
    fontSize: 10,
  },
  statValue: {
    color: COLORS.textPrimaryDark,
    fontWeight: '700',
    textTransform: 'capitalize',
    fontSize: 12,
  },
  section: {marginBottom: SPACING.lg},
  sectionTitle: {fontWeight: '700', marginBottom: SPACING.md},
  stepRow: {flexDirection: 'row', gap: SPACING.md, marginBottom: SPACING.md},
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: BORDER_RADIUS.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepNumberText: {color: '#fff', fontWeight: '700', fontSize: 11},
  stepText: {flex: 1, lineHeight: 20},
  emptyState: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    padding: SPACING.lg,
  },
  emptyText: {textAlign: 'center'},
  videoScroll: {marginHorizontal: -SPACING.lg, paddingHorizontal: SPACING.lg},
  videoCard: {
    width: 180,
    marginRight: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  videoThumbnail: {width: '100%', height: 100, backgroundColor: '#f0f0f0'},
  playIconContainer: {
    position: 'absolute',
    top: 38,
    left: 70,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  videoInfo: {padding: SPACING.sm},
  videoTitle: {fontWeight: '600'},
  bottomSpacing: {height: SPACING.xxl},
});

export default ExerciseDetailScreen;
