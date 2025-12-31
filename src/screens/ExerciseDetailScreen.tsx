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
  Animated,
} from 'react-native';
import {Text, useTheme, Surface} from 'react-native-paper';
import LinearGradient from 'react-native-linear-gradient';
import _MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
const MaterialCommunityIcons = _MaterialCommunityIcons as any;
import {
  getExerciseById,
  getExerciseImageSource,
  searchYouTubeVideos,
} from '../services/exerciseApi';
import Shimmer from '../components/Shimmer';
import {useAppTheme} from '../context/ThemeContext';
import {COLORS, SPACING, BORDER_RADIUS, SHADOWS} from '../theme';

const {width, height} = Dimensions.get('window');
const isSmallScreen = width < 375;
const isLargeScreen = width > 414;

const ExerciseDetailScreen = ({route, navigation}: any) => {
  const exerciseId = route?.params?.exerciseId;
  const theme = useTheme();
  const {isDarkMode} = useAppTheme();
  const [detail, setDetail] = useState<any>(null);
  const [videos, setVideos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [imageLoading, setImageLoading] = useState(true);
  const scrollY = new Animated.Value(0);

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

  const renderHeader = () => {
    const headerHeight = scrollY.interpolate({
      inputRange: [0, 200],
      outputRange: [340, 280],
      extrapolate: 'clamp',
    });

    return (
      <Animated.View style={[styles.headerBox, {height: headerHeight}]}>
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
        <LinearGradient
          colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.2)', 'rgba(0,0,0,0.4)']}
          style={styles.gradientOverlay}
          start={{x: 0, y: 0}}
          end={{x: 0, y: 1}}
        />
      </Animated.View>
    );
  };

  const renderTitle = () => (
    <View style={styles.titleSection}>
      <Text variant="labelMedium" style={styles.categoryLabel}>
        {detail?.bodyPart?.toUpperCase() || 'EXERCISE'}
      </Text>
      <Text variant="headlineMedium" style={styles.exerciseTitle}>
        {detail?.name
          ?.split(' ')
          .map((word: string) => word.charAt(0).toUpperCase() + word.slice(1))
          .join(' ') || 'Exercise'}
      </Text>
    </View>
  );

  const renderStats = () => (
    <View style={styles.statsRow}>
      <Surface
        style={[
          styles.statBox,
          {backgroundColor: isDarkMode ? '#1A1A24' : '#F8FAFC'},
        ]}
        elevation={2}>
        <View
          style={[
            styles.statIconBox,
            {backgroundColor: COLORS.primary + '20'},
          ]}>
          <MaterialCommunityIcons
            name="target"
            size={24}
            color={COLORS.primary}
          />
        </View>
        <Text variant="labelSmall" style={styles.statLabel}>
          Target Muscle
        </Text>
        <Text variant="titleSmall" style={styles.statValue}>
          {detail?.target || 'N/A'}
        </Text>
      </Surface>
      <Surface
        style={[
          styles.statBox,
          {backgroundColor: isDarkMode ? '#1A1A24' : '#F8FAFC'},
        ]}
        elevation={2}>
        <View
          style={[
            styles.statIconBox,
            {backgroundColor: COLORS.secondary + '20'},
          ]}>
          <MaterialCommunityIcons
            name="dumbbell"
            size={24}
            color={COLORS.secondary}
          />
        </View>
        <Text variant="labelSmall" style={styles.statLabel}>
          Equipment
        </Text>
        <Text variant="titleSmall" style={styles.statValue}>
          {detail?.equipment || 'Bodyweight'}
        </Text>
      </Surface>
      <Surface
        style={[
          styles.statBox,
          {backgroundColor: isDarkMode ? '#1A1A24' : '#F8FAFC'},
        ]}
        elevation={2}>
        <View
          style={[styles.statIconBox, {backgroundColor: COLORS.accent + '20'}]}>
          <MaterialCommunityIcons
            name="lightning-bolt"
            size={24}
            color={COLORS.accent}
          />
        </View>
        <Text variant="labelSmall" style={styles.statLabel}>
          Secondary
        </Text>
        <Text variant="titleSmall" style={styles.statValue}>
          {detail?.secondaryMuscles?.[0] || 'None'}
        </Text>
      </Surface>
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
            name="video-off-outline"
            size={32}
            color={theme.colors.onSurfaceVariant}
          />
          <Text
            variant="bodyLarge"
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
            style={styles.videoCard}
            activeOpacity={0.8}
            accessibilityLabel={`Play video: ${
              item.video?.title || 'Exercise tutorial'
            }`}
            accessibilityRole="button">
            <Surface style={styles.videoCardSurface} elevation={3}>
              <Image
                source={{uri: item.video?.thumbnails?.[0]?.url}}
                style={styles.videoThumbnail}
                resizeMode="cover"
              />
              <View style={styles.playIconContainer}>
                <View style={styles.playIconBackground}>
                  <MaterialCommunityIcons name="play" size={28} color="#fff" />
                </View>
              </View>
              <View style={styles.videoInfo}>
                <Text
                  numberOfLines={2}
                  variant="bodyMedium"
                  style={[styles.videoTitle, {color: theme.colors.onSurface}]}>
                  {item.video?.title || 'Exercise Tutorial'}
                </Text>
                <View style={styles.videoMeta}>
                  <MaterialCommunityIcons
                    name="youtube"
                    size={14}
                    color={theme.colors.onSurfaceVariant}
                  />
                  <Text
                    variant="bodySmall"
                    style={[
                      styles.videoMetaText,
                      {color: theme.colors.onSurfaceVariant},
                    ]}>
                    YouTube
                  </Text>
                </View>
              </View>
            </Surface>
          </TouchableOpacity>
        ))}
      </ScrollView>
    );
  };

  const renderSkeletonLoading = () => (
    <View
      style={[styles.container, {backgroundColor: theme.colors.background}]}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      <View style={styles.loadingHeader}>
        <Shimmer width="100%" height="100%" />
      </View>
      <View
        style={[
          styles.loadingContent,
          {backgroundColor: theme.colors.background},
        ]}>
        <View style={styles.loadingTitleSection}>
          <Shimmer
            width={80}
            height={12}
            style={{marginBottom: 8, borderRadius: 4}}
          />
          <Shimmer
            width="80%"
            height={32}
            style={{borderRadius: 8, marginBottom: SPACING.lg}}
          />
        </View>
        <View style={styles.loadingStatsRow}>
          {[1, 2, 3].map(i => (
            <View key={i} style={styles.loadingStatBox}>
              <Shimmer
                width={36}
                height={36}
                style={{
                  borderRadius: BORDER_RADIUS.md,
                  marginBottom: SPACING.sm,
                }}
              />
              <Shimmer width={60} height={12} style={{marginBottom: 4}} />
              <Shimmer width={40} height={14} />
            </View>
          ))}
        </View>
        <View style={styles.loadingSection}>
          <Shimmer width={120} height={20} style={{marginBottom: SPACING.md}} />
          <View style={styles.loadingInstructions}>
            {[1, 2, 3, 4].map(i => (
              <View key={i} style={styles.loadingStepRow}>
                <Shimmer
                  width={24}
                  height={24}
                  style={{
                    borderRadius: BORDER_RADIUS.full,
                    marginRight: SPACING.md,
                  }}
                />
                <View style={{flex: 1}}>
                  <Shimmer width="100%" height={16} style={{marginBottom: 4}} />
                  <Shimmer width="80%" height={16} />
                </View>
              </View>
            ))}
          </View>
        </View>
        <View style={styles.loadingSection}>
          <Shimmer width={80} height={20} style={{marginBottom: SPACING.md}} />
          <View style={styles.loadingVideos}>
            {[1, 2, 3].map(i => (
              <View key={i} style={styles.loadingVideoCard}>
                <Shimmer width="100%" height={100} />
                <View style={{padding: SPACING.sm}}>
                  <Shimmer width="100%" height={16} style={{marginBottom: 4}} />
                  <Shimmer width="60%" height={14} />
                </View>
              </View>
            ))}
          </View>
        </View>
      </View>
    </View>
  );

  if (loading && !detail) {
    return renderSkeletonLoading();
  }

  return (
    <View
      style={[styles.container, {backgroundColor: theme.colors.background}]}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      <Animated.ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        onScroll={Animated.event(
          [{nativeEvent: {contentOffset: {y: scrollY}}}],
          {useNativeDriver: false},
        )}
        scrollEventThrottle={16}>
        {renderHeader()}
        <View
          style={[styles.content, {backgroundColor: theme.colors.background}]}>
          {renderTitle()}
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
      </Animated.ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1},
  center: {justifyContent: 'center', alignItems: 'center'},
  loadingText: {marginTop: SPACING.md},
  headerBox: {
    position: 'relative',
    width: '100%',
    height: isSmallScreen ? 300 : isLargeScreen ? 360 : 340,
  },
  imageContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  exerciseImage: {width: '100%', height: '100%'},
  gradientOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  content: {
    padding: SPACING.lg,
    paddingTop: SPACING.lg,
    borderTopLeftRadius: BORDER_RADIUS.xl,
    borderTopRightRadius: BORDER_RADIUS.xl,
  },
  titleSection: {
    marginBottom: SPACING.lg,
  },
  categoryLabel: {
    color: COLORS.primary,
    fontWeight: '700',
    marginBottom: 4,
    fontSize: 12,
    letterSpacing: 1,
  },
  exerciseTitle: {
    color: COLORS.textPrimaryDark,
    fontWeight: '800',
    fontSize: 28,
    lineHeight: 34,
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
    width: isSmallScreen ? 160 : isLargeScreen ? 200 : 180,
    marginRight: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
    minHeight: 140,
  },
  videoCardSurface: {
    backgroundColor: '#fff',
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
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
  playIconBackground: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  videoInfo: {padding: SPACING.sm},
  videoTitle: {fontWeight: '600'},
  videoMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  videoMetaText: {fontSize: 12},
  loadingHeader: {width: '100%', height: 340},
  loadingContent: {
    flex: 1,
    padding: SPACING.lg,
    paddingTop: SPACING.lg,
  },
  loadingStatsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  loadingStatBox: {
    flex: 1,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
  },
  loadingTitleSection: {
    marginBottom: SPACING.lg,
  },
  loadingSection: {marginBottom: SPACING.lg},
  loadingInstructions: {gap: SPACING.md},
  loadingStepRow: {flexDirection: 'row', gap: SPACING.md},
  loadingVideos: {flexDirection: 'row', gap: SPACING.md},
  loadingVideoCard: {
    width: isSmallScreen ? 160 : isLargeScreen ? 200 : 180,
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
  },
  scrollView: {flex: 1},
  bottomSpacing: {height: SPACING.xxl},
});

export default ExerciseDetailScreen;
