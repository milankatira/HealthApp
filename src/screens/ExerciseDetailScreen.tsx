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
  SafeAreaView,
  StatusBar,
  Platform,
} from 'react-native';
import {Text, useTheme, Chip, Surface} from 'react-native-paper';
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
const IMAGE_HEIGHT = width * 1.1;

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
    <View style={styles.imageWrapper}>
      {imageLoading ? (
        <Shimmer width="100%" height={IMAGE_HEIGHT} />
      ) : (
        <Image
          source={getExerciseImageSource(exerciseId)}
          style={styles.headerImage}
          resizeMode="cover"
        />
      )}
      <View
        style={[
          styles.gradientOverlay,
          isDarkMode && {backgroundColor: 'rgba(0,0,0,0.7)'},
        ]}>
        <TouchableOpacity
          style={[
            styles.backButton,
            {
              backgroundColor: isDarkMode
                ? 'rgba(255,255,255,0.15)'
                : 'rgba(0,0,0,0.3)',
            },
          ]}
          onPress={() => navigation.goBack()}>
          <MaterialCommunityIcons
            name="arrow-left"
            size={24}
            color={isDarkMode ? '#fff' : '#fff'}
          />
        </TouchableOpacity>
        <View style={styles.titleContainer}>
          <View style={styles.chipRow}>
            <Chip
              style={[styles.bodyPartChip, {backgroundColor: COLORS.primary}]}
              textStyle={styles.bodyPartChipText}>
              {detail?.bodyPart?.toUpperCase() || 'EXERCISE'}
            </Chip>
            <Chip
              style={[
                styles.targetChip,
                {
                  backgroundColor: isDarkMode
                    ? 'rgba(255,255,255,0.15)'
                    : 'rgba(0,0,0,0.3)',
                },
              ]}
              textStyle={[
                styles.targetChipText,
                {color: isDarkMode ? '#fff' : '#fff'},
              ]}>
              {detail?.target?.toUpperCase() || 'TARGET'}
            </Chip>
          </View>
          <Text
            variant="headlineMedium"
            style={[
              styles.exerciseName,
              {color: isDarkMode ? '#fff' : '#fff'},
            ]}>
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
    <View style={styles.statsContainer}>
      <View style={[styles.statCard, {backgroundColor: theme.colors.surface}]}>
        <View
          style={[
            styles.statIconBg,
            {
              backgroundColor: isDarkMode
                ? `${COLORS.primary}25`
                : `${COLORS.primary}15`,
            },
          ]}>
          <MaterialCommunityIcons
            name="target"
            size={22}
            color={COLORS.primary}
          />
        </View>
        <Text
          variant="labelSmall"
          style={[styles.statLabel, {color: theme.colors.onSurfaceVariant}]}>
          Target
        </Text>
        <Text
          variant="titleSmall"
          style={[styles.statValue, {color: theme.colors.onSurface}]}>
          {detail?.target || 'N/A'}
        </Text>
      </View>
      <View style={[styles.statCard, {backgroundColor: theme.colors.surface}]}>
        <View
          style={[
            styles.statIconBg,
            {
              backgroundColor: isDarkMode
                ? `${COLORS.secondary}25`
                : `${COLORS.secondary}15`,
            },
          ]}>
          <MaterialCommunityIcons
            name="dumbbell"
            size={22}
            color={COLORS.secondary}
          />
        </View>
        <Text
          variant="labelSmall"
          style={[styles.statLabel, {color: theme.colors.onSurfaceVariant}]}>
          Equipment
        </Text>
        <Text
          variant="titleSmall"
          style={[styles.statValue, {color: theme.colors.onSurface}]}>
          {detail?.equipment || 'N/A'}
        </Text>
      </View>
      <View style={[styles.statCard, {backgroundColor: theme.colors.surface}]}>
        <View
          style={[
            styles.statIconBg,
            {
              backgroundColor: isDarkMode
                ? `${COLORS.accent}25`
                : `${COLORS.accent}15`,
            },
          ]}>
          <MaterialCommunityIcons
            name="lightning-bolt"
            size={22}
            color={COLORS.accent}
          />
        </View>
        <Text
          variant="labelSmall"
          style={[styles.statLabel, {color: theme.colors.onSurfaceVariant}]}>
          Secondary
        </Text>
        <Text
          variant="titleSmall"
          style={[styles.statValue, {color: theme.colors.onSurface}]}>
          {detail?.secondaryMuscles?.[0] || 'None'}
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
            style={[styles.videoCard, {backgroundColor: theme.colors.surface}]}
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
              <Text
                variant="labelSmall"
                style={[
                  styles.videoChannel,
                  {color: theme.colors.onSurfaceVariant},
                ]}>
                {item.video?.channelName || 'Channel'}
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
          Loading exercise...
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, {backgroundColor: theme.colors.background}]}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.scrollContent}>
      {renderHeader()}
      <View
        style={[styles.content, {backgroundColor: theme.colors.background}]}>
        {renderStats()}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialCommunityIcons
              name="format-list-numbered"
              size={20}
              color={COLORS.primary}
            />
            <Text
              variant="headlineMedium"
              style={[
                styles.exerciseName,
                {color: isDarkMode ? '#fff' : COLORS.textPrimaryLight},
              ]}>
              {detail?.name
                ?.split(' ')
                .map(
                  (word: string) =>
                    word.charAt(0).toUpperCase() + word.slice(1),
                )
                .join(' ') || 'Exercise'}
            </Text>
          </View>
          {renderInstructions()}
        </View>
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialCommunityIcons
              name="youtube"
              size={20}
              color={COLORS.accent}
            />
            <Text
              variant="titleMedium"
              style={[styles.sectionTitle, {color: theme.colors.onBackground}]}>
              Video Tutorials
            </Text>
          </View>
          {renderVideos()}
        </View>
        <View style={styles.bottomSpacing} />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1},
  scrollContent: {flexGrow: 1},
  center: {justifyContent: 'center', alignItems: 'center'},
  loadingText: {marginTop: SPACING.md},
  imageWrapper: {position: 'relative', width: '100%', height: IMAGE_HEIGHT},
  headerImage: {width: '100%', height: '100%'},
  gradientOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: SPACING.lg,
    paddingTop: SPACING.xxl + 40,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  backButton: {
    position: 'absolute',
    top: SPACING.xl + (StatusBar.currentHeight || 0) + 8,
    left: SPACING.md,
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    zIndex: 10,
  },
  titleContainer: {gap: SPACING.sm},
  chipRow: {flexDirection: 'row', gap: SPACING.sm},
  bodyPartChip: {
    alignSelf: 'flex-start',
    borderRadius: BORDER_RADIUS.sm,
    height: 28,
  },
  bodyPartChipText: {fontSize: 10, fontWeight: '700', color: '#fff'},
  targetChip: {
    alignSelf: 'flex-start',
    borderRadius: BORDER_RADIUS.sm,
    height: 28,
  },
  targetChipText: {fontSize: 10, fontWeight: '700'},
  exerciseName: {
    fontWeight: '800',
    textShadowColor: 'rgba(0,0,0,0.4)',
    textShadowOffset: {width: 0, height: 2},
    textShadowRadius: 4,
  },
  content: {
    padding: SPACING.lg,
    marginTop: -BORDER_RADIUS.xl,
    borderTopLeftRadius: BORDER_RADIUS.xl,
    borderTopRightRadius: BORDER_RADIUS.xl,
    minHeight: 400,
  },
  statsContainer: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  statCard: {
    flex: 1,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  statIconBg: {
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  statLabel: {fontWeight: '600', marginBottom: 2},
  statValue: {fontWeight: '700', textTransform: 'capitalize'},
  section: {marginBottom: SPACING.lg},
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  sectionTitle: {fontWeight: '700'},
  stepRow: {flexDirection: 'row', gap: SPACING.md, marginBottom: SPACING.md},
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: BORDER_RADIUS.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepNumberText: {color: '#fff', fontWeight: '700', fontSize: 12},
  stepText: {flex: 1, lineHeight: 22},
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
    width: 200,
    marginRight: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  videoThumbnail: {width: '100%', height: 112, backgroundColor: '#f0f0f0'},
  playIconContainer: {
    position: 'absolute',
    top: 40,
    left: 80,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  videoInfo: {padding: SPACING.sm},
  videoTitle: {fontWeight: '600'},
  videoChannel: {marginTop: 2},
  bottomSpacing: {height: SPACING.xxl},
});

export default ExerciseDetailScreen;
