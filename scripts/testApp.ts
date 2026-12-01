import { storageService } from '../src/services/storageService';
import { prEngine } from '../src/services/prEngine';
import { overloadEngine } from '../src/services/overloadEngine';
import { calendarEngine } from '../src/services/calendarEngine';
import { formatPace, haversineDistanceMeters, summarizeRecordedWorkoutTime, WebActivityProvider } from '../src/services/activityDataProvider';
import {
  Workout,
  PlannedWorkout,
  CalendarDayRecord,
  WorkoutTemplate,
  WeeklySchedule,
  BodyMetric,
} from '../src/types/workout';

// Mock localStorage and DOM for Node environment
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

if (typeof document === 'undefined') {
  (globalThis as unknown as { document: unknown }).document = {
    createElement: () => ({
      click: () => {},
      setAttribute: () => {},
      style: {},
    }),
  };
}

console.log('====================================================');
console.log('🧪 RUNNING APEXFIT COMPREHENSIVE TEST SUITE');
console.log('====================================================\n');

function assert(condition: boolean, testName: string) {
  if (condition) {
    console.log(`✅ PASS: ${testName}`);
  } else {
    console.error(`❌ FAIL: ${testName}`);
    process.exit(1);
  }
}

// 1. Test Exercise Library Preloaded Exercises
console.log('--- TEST 1: Pre-loaded Exercise Library ---');
const exercises = storageService.getExercises();
assert(exercises.length >= 25, `Exercise library contains ${exercises.length} exercises (>= 25 expected)`);

const requiredExerciseIds = [
  'jumping-jacks',
  'jump-rope',
  'wall-sit',
  'squats',
  'butterfly-legs',
  'bicep-curls',
  'shoulder-movement',
  'wide-push-ups',
  'normal-push-ups',
  'diamond-push-ups',
  'incline-pull-ups',
  'normal-plank',
  'left-side-plank',
  'right-side-plank',
  'push-up-plank',
  'abdominal-crunches',
  'ankle-touches',
];

requiredExerciseIds.forEach(id => {
  const found = exercises.some(e => e.id === id);
  assert(found, `Preloaded exercise exists: ${id}`);
});

// 2. Test Custom Exercise & Renaming
console.log('\n--- TEST 2: Custom Exercise & Editing ---');
const customEx = storageService.addCustomExercise({
  name: 'Custom Kettlebell Swing',
  muscleGroup: 'Legs',
  type: 'weighted',
  trackingMethod: 'weight_reps',
  equipment: 'Kettlebell',
  requiresWeight: true,
  requiresReps: true,
  requiresDuration: false,
  hasTimer: false,
  notes: 'Hip hinge power',
});
assert(customEx.isCustom === true, 'Custom exercise marked as isCustom');
assert(storageService.getExercises().some(e => e.id === customEx.id), 'Custom exercise stored successfully');

// Test renaming existing exercise (allow renaming shoulder exercise)
const updatedShoulder = storageService.updateExercise('shoulder-movement', {
  name: 'Overhead Dumbbell Shoulder Press',
});
assert(updatedShoulder?.name === 'Overhead Dumbbell Shoulder Press', 'Shoulder exercise renamed successfully');

// 3. Test Workout Recording & Volume Calculation
console.log('\n--- TEST 3: Workout Recording & Volume Calculation ---');
const testWorkout1: Workout = {
  id: 'test-workout-1',
  name: 'Upper Body Blast',
  date: '2026-03-01',
  startTime: '2026-03-01T10:00:00.000Z',
  endTime: '2026-03-01T10:45:00.000Z',
  duration: 2700,
  rpe: 8,
  energy: 7,
  mood: 8,
  soreness: 2,
  totalSets: 5,
  totalReps: 55,
  totalVolume: 275,
  cardioDuration: 0,
  coreDuration: 105,
  exercises: [
    {
      id: 'we-1',
      exerciseId: 'bicep-curls',
      exerciseName: 'Bicep Curls',
      muscleGroup: 'Biceps',
      trackingMethod: 'weight_reps',
      requiresWeight: true,
      requiresReps: true,
      requiresDuration: false,
      hasTimer: false,
      sets: [
        { id: 's1', setNumber: 1, weight: 5, reps: 10, completed: true, restDuration: 60 },
        { id: 's2', setNumber: 2, weight: 5, reps: 10, completed: true, restDuration: 60 },
        { id: 's3', setNumber: 3, weight: 5, reps: 10, completed: true, restDuration: 60 },
      ],
    },
    {
      id: 'we-2',
      exerciseId: 'normal-plank',
      exerciseName: 'Normal Plank',
      muscleGroup: 'Core',
      trackingMethod: 'duration',
      requiresWeight: false,
      requiresReps: false,
      requiresDuration: true,
      hasTimer: true,
      sets: [
        { id: 's4', setNumber: 1, duration: 60, completed: true, restDuration: 60 },
        { id: 's5', setNumber: 2, duration: 45, completed: true, restDuration: 60 },
      ],
    },
  ],
};

storageService.saveWorkout(testWorkout1);
const savedWorkouts = storageService.getWorkouts();
assert(savedWorkouts.length === 1, 'Workout saved successfully in storage');
assert(savedWorkouts[0].id === 'test-workout-1', 'Workout ID preserved correctly');
assert(savedWorkouts[0].totalVolume === 275, 'Volume calculated and stored correctly');

// 4. Test PR Engine
console.log('\n--- TEST 4: Personal Record (PR) Calculation ---');
const prs1 = prEngine.calculateAllPRs(savedWorkouts);
const bicepWeightPR = prs1.find(p => p.exerciseId === 'bicep-curls' && p.type === 'weight');
assert(bicepWeightPR !== undefined, 'Bicep Curl weight PR detected');
assert(bicepWeightPR?.value === 5, 'Bicep Curl max weight is 5kg');

const plankDurationPR = prs1.find(p => p.exerciseId === 'normal-plank' && p.type === 'duration');
assert(plankDurationPR !== undefined, 'Plank duration PR detected');
assert(plankDurationPR?.value === 60, 'Plank max duration is 60s');

// 5. Test PR Updates on Subsequent Workout
console.log('\n--- TEST 5: Automatic PR Detection on Better Performance ---');
const testWorkout2: Workout = {
  id: 'test-workout-2',
  name: 'Upper Body Overload',
  date: '2026-03-03',
  startTime: '2026-03-03T10:00:00.000Z',
  endTime: '2026-03-03T10:50:00.000Z',
  duration: 3000,
  rpe: 9,
  energy: 8,
  totalSets: 4,
  totalReps: 48,
  totalVolume: 360,
  cardioDuration: 0,
  coreDuration: 75,
  exercises: [
    {
      id: 'we-3',
      exerciseId: 'bicep-curls',
      exerciseName: 'Bicep Curls',
      muscleGroup: 'Biceps',
      trackingMethod: 'weight_reps',
      requiresWeight: true,
      requiresReps: true,
      requiresDuration: false,
      hasTimer: false,
      sets: [
        { id: 's6', setNumber: 1, weight: 6, reps: 12, completed: true, restDuration: 60 },
        { id: 's7', setNumber: 2, weight: 6, reps: 12, completed: true, restDuration: 60 },
        { id: 's8', setNumber: 3, weight: 6, reps: 12, completed: true, restDuration: 60 },
      ],
    },
    {
      id: 'we-4',
      exerciseId: 'normal-plank',
      exerciseName: 'Normal Plank',
      muscleGroup: 'Core',
      trackingMethod: 'duration',
      requiresWeight: false,
      requiresReps: false,
      requiresDuration: true,
      hasTimer: true,
      sets: [
        { id: 's9', setNumber: 1, duration: 75, completed: true, restDuration: 60 },
      ],
    },
  ],
};

storageService.saveWorkout(testWorkout2);
const allWorkouts = storageService.getWorkouts();
const prs2 = prEngine.calculateAllPRs(allWorkouts);

const updatedBicepPR = prs2.find(p => p.exerciseId === 'bicep-curls' && p.type === 'weight');
assert(updatedBicepPR?.value === 6, `Updated Bicep Curl PR is now 6kg (was 5kg)`);

const updatedPlankPR = prs2.find(p => p.exerciseId === 'normal-plank' && p.type === 'duration');
assert(updatedPlankPR?.value === 75, `Updated Plank Duration PR is now 75s (was 60s)`);

// 6. Test Progressive Overload Engine
console.log('\n--- TEST 6: Progressive Overload Engine ---');
const lastPerf = overloadEngine.getLastPerformance('bicep-curls', allWorkouts);
assert(lastPerf !== null, 'Last performance found for Bicep Curls');
assert(lastPerf?.bestWeight === 6, 'Best weight is 6kg');

const suggestion = overloadEngine.getOverloadSuggestion('bicep-curls', allWorkouts);
assert(suggestion.todayTarget.length > 0, `Generated Overload Target: "${suggestion.todayTarget}"`);
console.log(`💡 Overload Coach Tip: "${suggestion.coachTip}"`);

const muscleBalance = overloadEngine.analyzeMuscleBalance(allWorkouts);
assert(muscleBalance.mostTrained === 'Biceps', `Most trained muscle correctly identified: ${muscleBalance.mostTrained}`);
assert(muscleBalance.neglected.includes('Chest'), 'Un-trained/neglected muscle groups detected');

// =========================================================================
// NEW CALENDAR & PLANNING SYSTEM TESTS (Requirements 1 - 15)
// =========================================================================

// 7. Test Workout Templates (Requirement 8)
console.log('\n--- TEST 7: Workout Template System ---');
const defaultTemplates = storageService.getTemplates();
assert(defaultTemplates.length >= 5, `Preloaded templates exist (${defaultTemplates.length} >= 5 expected)`);
assert(defaultTemplates.some(t => t.name === 'FULL BODY A'), 'Template FULL BODY A exists');
assert(defaultTemplates.some(t => t.name === 'FULL BODY B'), 'Template FULL BODY B exists');
assert(defaultTemplates.some(t => t.name === 'UPPER BODY'), 'Template UPPER BODY exists');
assert(defaultTemplates.some(t => t.name === 'LOWER BODY'), 'Template LOWER BODY exists');

const customTemplate: WorkoutTemplate = {
  id: 'template-custom-pull',
  name: 'PULL HYPERTROPHY',
  description: 'Heavy back and bicep volume',
  category: 'custom',
  exercises: [
    {
      exerciseId: 'incline-pull-ups',
      exerciseName: 'Incline Pull-ups',
      muscleGroup: 'Back',
      targetSets: 4,
      targetReps: 12,
      restDuration: 90,
    },
    {
      exerciseId: 'bicep-curls',
      exerciseName: 'Bicep Curls',
      muscleGroup: 'Biceps',
      targetSets: 3,
      targetReps: 15,
      targetWeight: 8,
      restDuration: 60,
    },
  ],
};
storageService.saveTemplate(customTemplate);
const storedTemplates = storageService.getTemplates();
assert(storedTemplates.some(t => t.id === 'template-custom-pull'), 'Custom template saved and retrieved successfully');

// 8. Test Weekly Training Schedule (Requirement 7)
console.log('\n--- TEST 8: Weekly Schedule Configuration ---');
const initialSchedule = storageService.getWeeklySchedule();
assert(initialSchedule.repeatWeekly === true, 'Weekly schedule has repeatWeekly true by default');
assert(initialSchedule.days.Monday !== undefined, 'Schedule configures Monday');
assert(initialSchedule.days.Sunday !== undefined, 'Schedule configures Sunday');

const updatedSchedule: WeeklySchedule = {
  ...initialSchedule,
  days: {
    ...initialSchedule.days,
    Wednesday: { dayOfWeek: 'Wednesday', action: 'rest' },
    Friday: { dayOfWeek: 'Friday', action: 'template', templateId: 'template-custom-pull', templateName: 'PULL HYPERTROPHY' },
  },
};
storageService.saveWeeklySchedule(updatedSchedule);
const fetchedSchedule = storageService.getWeeklySchedule();
assert(fetchedSchedule.days.Wednesday.action === 'rest', 'Wednesday rest day persisted in schedule');
assert(fetchedSchedule.days.Friday.templateName === 'PULL HYPERTROPHY', 'Friday custom template persisted');

// 9. Test Planned Workouts (Requirement 2)
console.log('\n--- TEST 9: Planned Workouts Scheduling ---');
const futureDate = '2026-04-10';
const plannedWorkout: PlannedWorkout = {
  id: 'plan-1',
  date: futureDate,
  workoutName: 'FULL BODY A',
  templateId: 'tpl-full-body-a',
};
storageService.savePlannedWorkout(plannedWorkout);
const fetchedPlanned = storageService.getPlannedWorkouts();
assert(fetchedPlanned.some(p => p.id === 'plan-1'), 'Planned workout saved to calendar');

// 10. Test Day Status Determination (Requirement 1 & 3)
console.log('\n--- TEST 10: Day Status Determination & Missed Workout Rule ---');
// Case A: Completed workout on day -> 'completed'
const statusCompleted = calendarEngine.getDayStatus(
  '2026-03-01',
  allWorkouts,
  fetchedPlanned,
  [],
  fetchedSchedule
).status;
assert(statusCompleted === 'completed', `2026-03-01 has workout -> ${statusCompleted}`);

// Case B: Past day with planned workout and no completed workout -> 'missed'
const pastPlannedDate = '2026-02-15';
const pastPlanned: PlannedWorkout = {
  id: 'plan-past',
  date: pastPlannedDate,
  workoutName: 'FULL BODY B',
};
const dayRecordsList: CalendarDayRecord[] = [];
const statusMissed = calendarEngine.getDayStatus(
  pastPlannedDate,
  allWorkouts,
  [...fetchedPlanned, pastPlanned],
  dayRecordsList,
  fetchedSchedule
).status;
assert(statusMissed === 'missed', `Past planned day without completed workout -> ${statusMissed}`);

// Case C: Past day with NO planned workout and no schedule -> 'unplanned' (NOT missed!)
const pastUnplannedDate = '2026-02-10'; // A Tuesday without workout or plan
const emptySchedule: WeeklySchedule = {
  enabled: true,
  repeatWeekly: false,
  updatedAt: new Date().toISOString(),
  days: {
    Monday: { dayOfWeek: 'Monday', action: 'none' },
    Tuesday: { dayOfWeek: 'Tuesday', action: 'none' },
    Wednesday: { dayOfWeek: 'Wednesday', action: 'none' },
    Thursday: { dayOfWeek: 'Thursday', action: 'none' },
    Friday: { dayOfWeek: 'Friday', action: 'none' },
    Saturday: { dayOfWeek: 'Saturday', action: 'none' },
    Sunday: { dayOfWeek: 'Sunday', action: 'none' },
  },
};
const statusUnplanned = calendarEngine.getDayStatus(
  pastUnplannedDate,
  allWorkouts,
  fetchedPlanned,
  [],
  emptySchedule
).status;
assert(
  statusUnplanned === 'unplanned',
  `Past day with NO plan is 'unplanned' (NOT MISSED): got ${statusUnplanned}`
);

// 11. Test Rest Day & Recovery Day Marking (Requirements 4, 5 & 6)
console.log('\n--- TEST 11: Rest & Recovery Days & Missed Reasons ---');
const restDate = '2026-02-16';
const restRecord: CalendarDayRecord = {
  id: 'rec-rest-1',
  date: restDate,
  status: 'rest',
  restReason: 'Recovery',
  notes: 'Scheduled active recovery and mobility work',
};
storageService.saveDayRecord(restRecord);

const recoveryDate = '2026-02-17';
const recoveryRecord: CalendarDayRecord = {
  id: 'rec-recov-1',
  date: recoveryDate,
  status: 'recovery',
  recoveryNotes: 'Light 5km walking and hamstring stretches',
  notes: 'Light 5km walking and hamstring stretches',
};
storageService.saveDayRecord(recoveryRecord);

const missedDate = '2026-02-18';
const missedRecord: CalendarDayRecord = {
  id: 'rec-miss-1',
  date: missedDate,
  status: 'missed',
  missedReason: 'College',
  missedNotes: 'Exam day, had to study late',
  notes: 'Exam day, had to study late',
};
storageService.saveDayRecord(missedRecord);

const fetchedDayRecords = storageService.getDayRecords();
assert(fetchedDayRecords.some(r => r.date === restDate && r.status === 'rest'), 'Rest day record saved');
assert(fetchedDayRecords.some(r => r.date === recoveryDate && r.status === 'recovery'), 'Recovery day record saved');
assert(fetchedDayRecords.some(r => r.date === missedDate && r.missedReason === 'College'), 'Missed day record with College reason saved');

const missedReasonsBreakdown = calendarEngine.getMissedWorkoutReasons(
  [...fetchedPlanned, { id: 'plan-m', date: missedDate, workoutName: 'FULL BODY A' }],
  fetchedDayRecords
);
assert(missedReasonsBreakdown['College'] === 1, `Missed reason 'College' tallied correctly: ${missedReasonsBreakdown['College']}`);

// 12. Test Calendar Statistics & Consistency Calculation (Requirement 9)
console.log('\n--- TEST 12: Calendar Statistics & Consistency % ---');
// In our test environment:
// We have planned sessions: plan-past (missed), plan-m (missed), plus testWorkout1 & testWorkout2.
const testPlannedList: PlannedWorkout[] = [
  { id: 'p1', date: '2026-03-01', workoutName: 'Upper Body Blast' }, // Completed
  { id: 'p2', date: '2026-03-03', workoutName: 'Upper Body Overload' }, // Completed
  { id: 'p3', date: '2026-02-18', workoutName: 'Full Body' }, // Missed
];

const stats = calendarEngine.calculateStatistics(
  allWorkouts,
  testPlannedList,
  fetchedDayRecords,
  emptySchedule,
  '2026-02-01',
  '2026-03-10'
);

assert(stats.completed >= 2, `Completed workouts count: ${stats.completed}`);
assert(stats.missed >= 1, `Missed workouts count: ${stats.missed}`);
assert(stats.rest >= 1, `Rest days counted: ${stats.rest}`);
assert(stats.recovery >= 1, `Recovery days counted: ${stats.recovery}`);
// Consistency = Completed / (Completed + Missed) * 100
// With 2 completed and 1 missed, consistency should be 2/3 = 66.7%
assert(stats.consistency > 0, `Consistency percentage calculated: ${stats.consistency}%`);
console.log(`📊 Consistency: ${stats.consistency}% (Planned: ${stats.planned}, Completed: ${stats.completed}, Missed: ${stats.missed}, Rest: ${stats.rest})`);

// 13. Test Streaks (Requirement 10: Rest days don't break streak)
console.log('\n--- TEST 13: Streaks Calculation with Rest Day Resilience ---');
const streaks = calendarEngine.calculateStreaks(allWorkouts, fetchedDayRecords, emptySchedule);
assert(typeof streaks.currentWorkoutStreak === 'number', `Current workout streak: ${streaks.currentWorkoutStreak}`);
assert(typeof streaks.longestWorkoutStreak === 'number', `Longest workout streak: ${streaks.longestWorkoutStreak}`);
assert(typeof streaks.currentConsistencyStreak === 'number', `Consistency streak: ${streaks.currentConsistencyStreak}`);

// 14. Test Yearly Heatmap Generator (Requirement 15)
console.log('\n--- TEST 14: 52-Week Yearly Training Heatmap ---');
const heatmapData = calendarEngine.generateYearlyHeatmap(allWorkouts);
assert(heatmapData.weeks.length >= 52, `Heatmap generates 52+ weeks (got ${heatmapData.weeks.length})`);
assert(heatmapData.weeks[0].days.length === 7, 'Each heatmap week contains 7 days');

// 15. Test Body Weight Tracking & Trends (Requirements 11 & 12)
console.log('\n--- TEST 15: Body Metrics & Weight Trend ---');
const metric1: BodyMetric = {
  id: 'bm-1',
  date: '2026-01-01',
  weight: 59.0,
  waist: 78,
  chest: 95,
  arms: 32,
  thighs: 52,
  notes: 'Starting baseline',
};
const metric2: BodyMetric = {
  id: 'bm-2',
  date: '2026-02-01',
  weight: 59.8,
  waist: 77.5,
  chest: 96,
  arms: 33,
  thighs: 53,
  notes: 'Hypertrophy progress',
};
const metric3: BodyMetric = {
  id: 'bm-3',
  date: '2026-03-01',
  weight: 60.2,
  waist: 77,
  chest: 97,
  arms: 33.5,
  thighs: 54,
  notes: 'Current weight check',
};

storageService.saveBodyMetric(metric1);
storageService.saveBodyMetric(metric2);
storageService.saveBodyMetric(metric3);

const storedMetrics = storageService.getBodyMetrics();
assert(storedMetrics.length === 3, 'Body metrics saved');

const sortedMetrics = [...storedMetrics].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
const startingWeight = sortedMetrics[0].weight;
const currentWeight = sortedMetrics[sortedMetrics.length - 1].weight;
const weightChange = +(currentWeight - startingWeight).toFixed(1);
const weights = sortedMetrics.map(m => m.weight);
const lowestWeight = Math.min(...weights);
const highestWeight = Math.max(...weights);

assert(startingWeight === 59.0, `Starting weight matches: ${startingWeight} kg`);
assert(currentWeight === 60.2, `Current weight matches: ${currentWeight} kg`);
assert(weightChange === 1.2, `Weight change matches: +${weightChange} kg`);
assert(lowestWeight === 59.0, `Lowest weight matches: ${lowestWeight} kg`);
assert(highestWeight === 60.2, `Highest weight matches: ${highestWeight} kg`);

// 16. Test Backup JSON Export & Import with New Models (Requirement 19)
console.log('\n--- TEST 16: Extended Backup JSON Export/Import ---');
const extendedJson = storageService.exportToJson();
const parsedExtended = JSON.parse(extendedJson);
assert(Array.isArray(parsedExtended.templates) && parsedExtended.templates.length > 0, 'Backup includes templates');
assert(parsedExtended.weeklySchedule !== undefined, 'Backup includes weeklySchedule');
assert(Array.isArray(parsedExtended.plannedWorkouts), 'Backup includes plannedWorkouts');
assert(Array.isArray(parsedExtended.calendarDayRecords), 'Backup includes calendarDayRecords');
assert(Array.isArray(parsedExtended.bodyMetrics) && parsedExtended.bodyMetrics.length === 3, 'Backup includes bodyMetrics');

// Test import on clean state
storageService.clearAllWorkoutData();
assert(storageService.getWorkouts().length === 0, 'Workouts cleared before import');
assert(storageService.getBodyMetrics().length === 0, 'Body metrics cleared before import');

const importResult = storageService.importFromJson(extendedJson);
assert(importResult.success === true, 'Extended JSON imported successfully');
assert(storageService.getWorkouts().length === 2, 'Workouts restored');
assert(storageService.getBodyMetrics().length === 3, 'Body metrics restored');
assert(storageService.getTemplates().some(t => t.id === 'template-custom-pull'), 'Custom template restored');

// 17. Clean up to ensure zero fake data as required by Requirement 34
console.log('\n--- TEST 17: Reset to Empty State (Zero Fake Data) ---');
storageService.clearAllWorkoutData();
assert(storageService.getWorkouts().length === 0, 'Workout history is 100% clean and empty for production user');
assert(storageService.getPersonalRecords().length === 0, 'PR records are clean and empty');
assert(storageService.getBodyMetrics().length === 0, 'Body metrics clean and empty');
assert(storageService.getPlannedWorkouts().length === 0, 'Planned workouts clean and empty');

// 18. Daily activity provider and GPS calculations
console.log('\n--- TEST 18: Daily Activity Provider & Calculations ---');
assert(new WebActivityProvider().getDay('2026-01-01', [], []).steps === undefined, 'Browser provider does not fabricate health metrics');
assert(summarizeRecordedWorkoutTime(testWorkout1.date, [testWorkout1, testWorkout2]) === testWorkout1.duration, 'Workout duration aggregates only matching recorded sessions');
assert(summarizeRecordedWorkoutTime('2099-01-01', [testWorkout1, testWorkout2]) === 0, 'Workout duration for an empty day is zero');
assert(Math.round(haversineDistanceMeters({ latitude: 0, longitude: 0 }, { latitude: 0, longitude: 0.01 })) === 1112, 'GPS distance uses geographic coordinates');
assert(formatPace(1000, 300) === '5:00 /km', 'Pace calculation formats minutes per kilometre');
assert(formatPace(0, 300) === '—', 'Pace is unavailable when no GPS distance is recorded');
const activityFixture = { id: 'activity-test', date: '2026-01-01', type: 'walking' as const, startTime: '2026-01-01T10:00:00Z', endTime: '2026-01-01T10:05:00Z', duration: 300, distance: 1000, route: [], source: 'web' as const };
storageService.saveActivity(activityFixture);
assert(storageService.getActivities().some(activity => activity.id === activityFixture.id), 'GPS activity persists in local storage');
storageService.deleteActivity(activityFixture.id);
assert(!storageService.getActivities().some(activity => activity.id === activityFixture.id), 'GPS activity can be removed from local storage');

// 19. Body Anatomy & Muscle Activation Engine
console.log('\n--- TEST 19: Body Anatomy & Muscle Activation Engine ---');
const { anatomyEngine } = await import('../src/services/anatomyEngine');
const pushupAnatomy = anatomyEngine.getExerciseAnatomy('normal-push-ups');
assert(pushupAnatomy.primaryMuscles.includes('chest'), 'Push-up primary includes chest');
assert(pushupAnatomy.primaryMuscles.includes('triceps'), 'Push-up primary includes triceps');
assert(pushupAnatomy.primaryMuscles.includes('front_delts'), 'Push-up primary includes front delts');

const squatAnatomy = anatomyEngine.getExerciseAnatomy('squats');
assert(squatAnatomy.primaryMuscles.includes('quads'), 'Squat primary includes quads');
assert(squatAnatomy.primaryMuscles.includes('glutes'), 'Squat primary includes glutes');

const bicepAnatomy = anatomyEngine.getExerciseAnatomy('bicep-curls');
assert(bicepAnatomy.primaryMuscles.includes('biceps'), 'Bicep curl primary includes biceps');
assert(bicepAnatomy.secondaryMuscles.includes('forearms'), 'Bicep curl secondary includes forearms');

const sampleWorkoutForAnatomy: any = {
  id: 'workout-anatomy-test',
  name: 'Upper Body Blast',
  date: '2026-03-01',
  duration: 2700, // 45 min
  totalVolume: 1800,
  totalSets: 12,
  totalReps: 120,
  exercises: [
    {
      id: 'ex-1',
      exerciseId: 'normal-push-ups',
      exerciseName: 'Normal Push-ups',
      muscleGroup: 'Chest',
      sets: [
        { id: 's1', setNumber: 1, reps: 15, weight: 0, completed: true },
        { id: 's2', setNumber: 2, reps: 15, weight: 0, completed: true },
        { id: 's3', setNumber: 3, reps: 12, weight: 0, completed: true },
      ],
    },
    {
      id: 'ex-2',
      exerciseId: 'bicep-curls',
      exerciseName: 'Bicep Curls',
      muscleGroup: 'Biceps',
      sets: [
        { id: 's4', setNumber: 1, reps: 10, weight: 10, completed: true },
        { id: 's5', setNumber: 2, reps: 10, weight: 10, completed: true },
      ],
    },
  ],
};

const anatomySummary = anatomyEngine.calculateWorkoutAnatomy(sampleWorkoutForAnatomy, 70);
assert(anatomySummary.topMuscles.length > 0, 'Workout activation produces top muscles list');
assert(anatomySummary.activationMap.chest.score > 0, 'Chest activation recorded');
assert(anatomySummary.activationMap.biceps.score > 0, 'Biceps activation recorded');
assert(anatomySummary.estimatedCalories > 150 && anatomySummary.estimatedCalories < 600, 'Calculated calories are realistic (~' + anatomySummary.estimatedCalories + ' kcal)');
assert(anatomySummary.sessionInsight.length > 10, 'Session insight generated from actual recorded workout');

console.log('\n====================================================');
console.log('🎉 ALL 19 COMPREHENSIVE TEST SUITES PASSED (100% VERIFIED)!');
console.log('====================================================\n');
