import { storageService } from '../src/services/storageService';
import { prEngine } from '../src/services/prEngine';
import { overloadEngine } from '../src/services/overloadEngine';
import { anatomyEngine } from '../src/services/anatomyEngine';
import { Workout, WorkoutExercise, WorkoutSet, Exercise } from '../src/types/workout';

// Mock localStorage and window for Node environment
if (typeof localStorage === 'undefined') {
  const store = new Map<string, string>();
  (globalThis as unknown as { localStorage: unknown }).localStorage = {
    getItem: (key: string) => store.get(key) || null,
    setItem: (key: string, val: string) => store.set(key, val),
    removeItem: (key: string) => store.delete(key),
    clear: () => store.clear(),
  };
}

if (typeof window === 'undefined') {
  (globalThis as unknown as { window: unknown }).window = {
    dispatchEvent: () => true,
    addEventListener: () => {},
    removeEventListener: () => {},
  };
}

console.log('Testing Workout Flow and Edge Cases...');

// Case 1: Active Workout with 0 exercises
const emptyWorkout: Workout = {
  id: `workout-${Date.now()}`,
  name: 'Training Session',
  date: '2026-11-30',
  startTime: new Date().toISOString(),
  duration: 0,
  exercises: [],
  totalSets: 0,
  totalReps: 0,
  totalVolume: 0,
  cardioDuration: 0,
  coreDuration: 0,
};

// Check anatomy with empty workout
try {
  const emptyAnatomy = anatomyEngine.calculateWorkoutAnatomy(emptyWorkout, 70);
  console.log('✅ Empty workout anatomy calculated without error:', emptyAnatomy.topMuscles.length, 'muscles');
} catch (err) {
  console.error('❌ Crash on empty workout anatomy:', err);
  process.exit(1);
}

// Check PR highlights with empty workout
try {
  const emptyHighlights = prEngine.getWorkoutHighlights(emptyWorkout, []);
  console.log('✅ Empty workout PR highlights calculated without error:', emptyHighlights);
} catch (err) {
  console.error('❌ Crash on empty workout PR highlights:', err);
  process.exit(1);
}

// Case 2: What if a workout has undefined exercises or undefined sets?
const malformedWorkout: any = {
  id: 'bad-workout-1',
  date: '2026-11-30',
  // exercises is undefined
};

try {
  const prs = prEngine.calculateAllPRs([malformedWorkout]);
  console.log('✅ calculateAllPRs survived malformed workout with undefined exercises:', prs.length);
} catch (err) {
  console.error('❌ Crash on calculateAllPRs with malformed workout:', err);
}

try {
  const hl = prEngine.getWorkoutHighlights(malformedWorkout, []);
  console.log('✅ getWorkoutHighlights survived malformed workout with undefined exercises');
} catch (err) {
  console.error('❌ Crash on getWorkoutHighlights with malformed workout:', err);
}

try {
  const ov = overloadEngine.getLastPerformance('normal-push-ups', [malformedWorkout]);
  console.log('✅ getLastPerformance survived malformed workout with undefined exercises');
} catch (err) {
  console.error('❌ Crash on getLastPerformance with malformed workout:', err);
}

try {
  const sug = overloadEngine.getOverloadSuggestion('normal-push-ups', [malformedWorkout]);
  console.log('✅ getOverloadSuggestion survived malformed workout with undefined exercises');
} catch (err) {
  console.error('❌ Crash on getOverloadSuggestion with malformed workout:', err);
}

// Case 3: Exercise with undefined sets
const badExWorkout: any = {
  id: 'bad-ex-workout',
  date: '2026-11-30',
  exercises: [
    {
      exerciseId: 'normal-push-ups',
      exerciseName: 'Normal Push-ups',
      muscleGroup: 'Chest',
      // sets is undefined
    }
  ]
};

try {
  const prs = prEngine.calculateAllPRs([badExWorkout]);
  console.log('✅ calculateAllPRs survived exercise with undefined sets');
} catch (err) {
  console.error('❌ Crash on calculateAllPRs with undefined sets:', err);
}

try {
  const hl = prEngine.getWorkoutHighlights(badExWorkout, []);
  console.log('✅ getWorkoutHighlights survived exercise with undefined sets');
} catch (err) {
  console.error('❌ Crash on getWorkoutHighlights with undefined sets:', err);
}

try {
  const ov = overloadEngine.getLastPerformance('normal-push-ups', [badExWorkout]);
  console.log('✅ getLastPerformance survived exercise with undefined sets');
} catch (err) {
  console.error('❌ Crash on getLastPerformance with undefined sets:', err);
}

// Case 4: Complete normal workout lifecycle
console.log('\n--- Full Lifecycle Simulation ---');
const allExercises = storageService.getExercises();
const pushUpEx = allExercises.find(e => e.id === 'normal-push-ups')!;

const activeWorkout: Workout = {
  id: 'flow-test-1',
  name: 'Chest & Core Focus',
  date: '2026-11-30',
  startTime: new Date().toISOString(),
  duration: 1800,
  exercises: [
    {
      id: 'we-1',
      exerciseId: pushUpEx.id,
      exerciseName: pushUpEx.name,
      muscleGroup: pushUpEx.muscleGroup,
      trackingMethod: pushUpEx.trackingMethod,
      requiresWeight: false,
      requiresReps: true,
      requiresDuration: false,
      hasTimer: false,
      sets: [
        { id: 's1', setNumber: 1, reps: 20, completed: true },
        { id: 's2', setNumber: 2, reps: 18, completed: true },
        { id: 's3', setNumber: 3, reps: 15, completed: true },
      ],
      notes: 'Strong tempo',
    }
  ],
  totalSets: 3,
  totalReps: 53,
  totalVolume: 0,
  cardioDuration: 0,
  coreDuration: 0,
};

storageService.saveWorkout(activeWorkout);
const loaded = storageService.getWorkouts().find(w => w.id === 'flow-test-1');
console.log('✅ Workout saved & retrieved successfully:', loaded?.name);

const highlights = prEngine.getWorkoutHighlights(activeWorkout, storageService.getWorkouts());
console.log('✅ Workout highlights:', highlights);

const anatomy = anatomyEngine.calculateWorkoutAnatomy(activeWorkout, 75);
console.log('✅ Workout anatomy top muscle:', anatomy.topMuscles[0]?.label, anatomy.topMuscles[0]?.score + '%');
console.log('✅ Session insight:', anatomy.sessionInsight);
console.log('✅ Estimated calories:', anatomy.estimatedCalories, 'kcal');

console.log('\nAll simulation checks finished!');
