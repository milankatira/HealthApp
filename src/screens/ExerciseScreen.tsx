import React, {useState, useEffect} from 'react';
import {
  StyleSheet,
  View,
  FlatList,
  ActivityIndicator,
  Image,
  SafeAreaView,
  Platform,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import {
  Text,
  Searchbar,
  Chip,
  useTheme,
  IconButton,
  Surface,
} from 'react-native-paper';
import Animated, {FadeInUp} from 'react-native-reanimated';
import _MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
const MaterialCommunityIcons = _MaterialCommunityIcons as any;
import {
  getAllExercises,
  getBodyPartList,
  getExercisesByBodyPart,
  getExerciseImageSource,
} from '../services/exerciseApi';
import {useAppTheme} from '../context/ThemeContext';
import {COLORS, SPACING, BORDER_RADIUS} from '../theme';

const {width} = Dimensions.get('window');

const ExerciseScreen = ({navigation}: any) => {
  const theme = useTheme();
  const {isDarkMode} = useAppTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [exercises, setExercises] = useState<any[]>([]);
  const [bodyPartList, setBodyPartList] = useState<string[]>([]);
  const [selectedBodyPart, setSelectedBodyPart] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      const [bpList, allEx] = await Promise.all([
        getBodyPartList(),
        getAllExercises(20),
      ]);
      setBodyPartList(Array.isArray(bpList) ? bpList : []);
      setExercises(Array.isArray(allEx) ? allEx : []);
    } catch (err) {
      console.error('Failed to load exercise data:', err);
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
        setExercises(Array.isArray(allEx) ? allEx : []);
      } else {
        const filteredEx = await getExercisesByBodyPart(bodyPart);
        setExercises(Array.isArray(filteredEx) ? filteredEx : []);
      }
    } catch (err) {
      console.error('Failed to filter exercises:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleExercisePress = (exercise: any) => {
    navigation.navigate('ExerciseDetail', {exerciseId: exercise.id});
  };

  const renderExerciseItem = ({item, index}: {item: any; index: number}) => (
    <Animated.View entering={FadeInUp.duration(400).delay(index * 50)}>
      <TouchableOpacity
        onPress={() => handleExercisePress(item)}
        activeOpacity={0.7}
        style={styles.cardTouchable}>
        <Surface
          style={[styles.exerciseCard, {backgroundColor: theme.colors.surface}]}
          elevation={0}>
          <Image
            source={getExerciseImageSource(item.id)}
            style={styles.cardImage}
            resizeMode="cover"
          />
          <View style={styles.cardOverlay}>
            <View style={styles.cardContent}>
              <Text
                variant="titleMedium"
                style={[styles.exerciseName, {color: '#fff'}]}>
                {item.name
                  .split(' ')
                  .map(
                    (word: string) =>
                      word.charAt(0).toUpperCase() + word.slice(1),
                  )
                  .join(' ')}
              </Text>
              <View style={styles.infoRow}>
                <Text
                  variant="bodySmall"
                  style={[styles.infoText, {color: 'rgba(255,255,255,0.8)'}]}>
                  {item.bodyPart}
                </Text>
                <View style={styles.infoDot} />
                <Text
                  variant="bodySmall"
                  style={[styles.infoText, {color: 'rgba(255,255,255,0.8)'}]}>
                  {item.target}
                </Text>
              </View>
              <View
                style={[
                  styles.equipmentBadge,
                  {backgroundColor: COLORS.primary},
                ]}>
                <Text style={styles.equipmentText}>{item.equipment}</Text>
              </View>
            </View>
          </View>
        </Surface>
      </TouchableOpacity>
    </Animated.View>
  );

  const filteredExercises = exercises.filter(ex =>
    ex.name.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const renderFilterChip = ({item}: {item: string}) => {
    const isSelected = selectedBodyPart === (item === 'All' ? null : item);
    const chipBgColor = isSelected
      ? COLORS.primary
      : isDarkMode
      ? '#1A1A24'
      : '#F8FAFC';
    const chipTextColor = isSelected
      ? '#fff'
      : isDarkMode
      ? '#fff'
      : COLORS.textPrimaryLight;
    const chipBorderColor = isSelected
      ? 'transparent'
      : isDarkMode
      ? '#2D2D3A'
      : '#E2E8F0';

    return (
      <Chip
        selected={isSelected}
        onPress={() => handleBodyPartSelect(item === 'All' ? 'all' : item)}
        style={[
          styles.filterChip,
          {
            backgroundColor: chipBgColor,
            borderColor: chipBorderColor,
            borderWidth: isSelected ? 0 : 1,
          },
        ]}
        textStyle={[styles.filterChipText, {color: chipTextColor}]}
        selectedColor="#fff">
        {item.charAt(0).toUpperCase() + item.slice(1)}
      </Chip>
    );
  };

  return (
    <SafeAreaView
      style={[styles.container, {backgroundColor: theme.colors.background}]}>
      <View style={styles.header}>
        <Text
          variant="headlineMedium"
          style={[styles.title, {color: theme.colors.onBackground}]}>
          Learn & Grow
        </Text>
        <Text
          variant="bodyMedium"
          style={[styles.subtitle, {color: theme.colors.onSurfaceVariant}]}>
          Discover new exercises to level up
        </Text>
      </View>

      <Searchbar
        placeholder="Search exercises..."
        onChangeText={setSearchQuery}
        value={searchQuery}
        style={[styles.searchBar, {backgroundColor: theme.colors.surface}]}
        inputStyle={{color: theme.colors.onSurface}}
        placeholderTextColor={theme.colors.onSurfaceVariant}
        iconColor={theme.colors.onSurfaceVariant}
      />

      <View style={styles.filterSection}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={['All', ...bodyPartList]}
          keyExtractor={item => item}
          renderItem={renderFilterChip}
          contentContainerStyle={styles.filterScroll}
        />
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator
            animating={true}
            color={theme.colors.primary}
            size="large"
          />
        </View>
      ) : filteredExercises.length === 0 ? (
        <View style={styles.emptyContainer}>
          <MaterialCommunityIcons
            name="dumbbell"
            size={60}
            color={theme.colors.onSurfaceVariant}
          />
          <Text
            variant="titleMedium"
            style={[styles.emptyText, {color: theme.colors.onSurface}]}>
            No exercises found
          </Text>
          <Text
            variant="bodySmall"
            style={[
              styles.emptySubtitle,
              {color: theme.colors.onSurfaceVariant},
            ]}>
            Try adjusting your filters
          </Text>
          <IconButton
            icon="refresh"
            mode="contained"
            onPress={loadInitialData}
            style={{marginTop: SPACING.md}}
            containerColor={theme.colors.primary}
            iconColor="#fff"
          />
        </View>
      ) : (
        <FlatList
          data={filteredExercises}
          keyExtractor={item => item.id}
          renderItem={renderExerciseItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1},
  header: {
    padding: SPACING.lg,
    paddingTop: Platform.OS === 'ios' ? SPACING.md : SPACING.xl,
  },
  title: {fontWeight: '800'},
  subtitle: {marginTop: SPACING.xs, fontWeight: '500'},
  searchBar: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
  },
  filterSection: {marginBottom: SPACING.sm},
  filterScroll: {paddingHorizontal: SPACING.lg, paddingRight: SPACING.xl},
  filterChip: {
    marginRight: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    height: 36,
  },
  filterChipText: {fontSize: 12, fontWeight: '600'},
  listContent: {padding: SPACING.lg, paddingTop: 0, paddingBottom: SPACING.xxl},
  cardTouchable: {marginBottom: SPACING.md},
  exerciseCard: {
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
    height: 200,
  },
  cardImage: {width: '100%', height: '100%'},
  cardOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: SPACING.md,
    justifyContent: 'flex-end',
    height: '100%',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  cardContent: {},
  exerciseName: {fontWeight: '800', marginBottom: 4},
  infoRow: {flexDirection: 'row', alignItems: 'center', marginBottom: 8},
  infoText: {fontWeight: '500'},
  infoDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.5)',
    marginHorizontal: 8,
  },
  equipmentBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.sm,
    alignSelf: 'flex-start',
  },
  equipmentText: {color: '#fff', fontSize: 10, fontWeight: '700'},
  loadingContainer: {flex: 1, justifyContent: 'center', alignItems: 'center'},
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  emptyText: {marginTop: SPACING.md, fontWeight: '700'},
  emptySubtitle: {marginTop: SPACING.xs, textAlign: 'center'},
});

export default ExerciseScreen;
