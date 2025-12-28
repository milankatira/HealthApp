export interface Exercise {
  id: string;
  title: string;
  duration: string;
  calories: number;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  category: 'Cardio' | 'Strength' | 'Flexibility' | 'HIIT';
  emoji: string;
}

export const exercises: Exercise[] = [
  {
    id: '1',
    title: 'Morning Yoga',
    duration: '15 min',
    calories: 80,
    difficulty: 'Beginner',
    category: 'Flexibility',
    emoji: '🧘',
  },
  {
    id: '2',
    title: 'High Intensity HIIT',
    duration: '20 min',
    calories: 250,
    difficulty: 'Advanced',
    category: 'HIIT',
    emoji: '⚡',
  },
  {
    id: '3',
    title: 'Evening Walk',
    duration: '30 min',
    calories: 120,
    difficulty: 'Beginner',
    category: 'Cardio',
    emoji: '🚶',
  },
  {
    id: '4',
    title: 'Upper Body Strength',
    duration: '25 min',
    calories: 180,
    difficulty: 'Intermediate',
    category: 'Strength',
    emoji: '💪',
  },
  {
    id: '5',
    title: 'Core Blast',
    duration: '10 min',
    calories: 100,
    difficulty: 'Intermediate',
    category: 'Strength',
    emoji: '🔥',
  },
  {
    id: '6',
    title: 'Cycling Sprint',
    duration: '45 min',
    calories: 400,
    difficulty: 'Advanced',
    category: 'Cardio',
    emoji: '🚴',
  },
];
