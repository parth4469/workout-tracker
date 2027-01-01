import * as assert from './assert';
import { DEFAULT_EXERCISES } from '../src/data/defaultExercises';
import { DEFAULT_WEEKLY_SCHEDULE } from '../src/data/defaultTemplates';
import {
  buildPerformanceReportPayload,
  calculateAllPRs,
  calculateSetCalories,
  calculateWorkoutAnatomy,
  calculateWorkoutCalories,
  convertWeight,
  estimateAthleteBMR,
  resolveAthleteBiometrics,
} from '../src/domain';
import { BodyMetric, UserSettings, Workout } from '../src/domain/models/workout';
import { DEFAULT_USER_SETTINGS } from '../src/services';

let passed = 0;
function test(name: string, fn: () => void) {
  try {
    fn();
    passed += 1;
    console.log(`PASS  ${name}`);
  } catch (err) {
    console.error(`FAIL  ${name}`);
    throw err;
  }
}

export function runM5Tests(): number {
  console.log('\n=== KINETIC M5 BIOMETRIC CALORIE, ANALYTICS & REPORT TESTS ===');

  test('Biometric engine reflects weight, height, age & BodyMetric changes deterministically', () => {
    const baseSettings: UserSettings = {
      ...DEFAULT_USER_SETTINGS,
      age: 26,
      height: 180,
      weight: 80,
      preferredUnit: 'kg',
    };
    const lighterSettings: UserSettings = {
      ...baseSettings,
      age: 52,
      height: 162,
      weight: 58,
    };

    const benchCatalog = DEFAULT_EXERCISES.find((e) => e.id === 'bench-press')!;
    const bioBase = resolveAthleteBiometrics(baseSettings, []);
    const bioLight = resolveAthleteBiometrics(lighterSettings, []);

    assert.ok(bioBase.bmr > bioLight.bmr);
    assert.ok(bioBase.bmrScale > bioLight.bmrScale);

    const setSample = {
      id: 'set-1',
      setNumber: 1,
      type: 'working' as const,
      weight: 80,
      reps: 8,
      rpe: 8.5,
      completed: true,
    };
    const resBase = calculateSetCalories(setSample, { catalogExercise: benchCatalog }, 'kg', bioBase);
    const resLight = calculateSetCalories(setSample, { catalogExercise: benchCatalog }, 'kg', bioLight);

    assert.ok(resBase.calories > resLight.calories);
    assert.ok((resBase.caloriesPerRep ?? 0) > (resLight.caloriesPerRep ?? 0));

    // Latest BodyMetric overrides older settings.weight
    const metrics: BodyMetric[] = [
      {
        id: 'bm-old',
        date: '2026-04-01',
        weight: 60,
        unit: 'kg',
        createdAt: '2026-04-01T08:00:00.000Z',
      },
      {
        id: 'bm-latest',
        date: '2026-04-12',
        weight: 92,
        unit: 'kg',
        createdAt: '2026-04-12T08:00:00.000Z',
      },
    ];
    const resolvedWithMetric = resolveAthleteBiometrics(baseSettings, metrics);
    assert.equal(resolvedWithMetric.weightKg, 92);
    assert.equal(estimateAthleteBMR(baseSettings, metrics), resolvedWithMetric.bmr);

    // Lb conversion parity with kg
    const lbSettings: UserSettings = {
      ...baseSettings,
      preferredUnit: 'lb',
      weight: convertWeight(80, 'kg', 'lb', 2),
    };
    const bioLb = resolveAthleteBiometrics(lbSettings, []);
    assert.ok(Math.abs(bioLb.weightKg - 80) <= 0.05);
  });

  test('All 5 trackingMethod modes compute calories cleanly with intensity scaling & incomplete exclusion', () => {
    const bio = resolveAthleteBiometrics({ ...DEFAULT_USER_SETTINGS, weight: 75, height: 178, age: 27 }, []);

    const bench = DEFAULT_EXERCISES.find((e) => e.id === 'bench-press')!;
    const pullUps = DEFAULT_EXERCISES.find((e) => e.id === 'pull-ups')!;
    const plank = DEFAULT_EXERCISES.find((e) => e.id === 'normal-plank')!;
    const running = DEFAULT_EXERCISES.find((e) => e.id === 'running')!;

    // 1. weight_reps: warmup < working < failure; incomplete = 0
    const wrWarmup = calculateSetCalories(
      { id: 'w', setNumber: 1, type: 'warmup', weight: 60, reps: 10, completed: true },
      { catalogExercise: bench },
      'kg',
      bio
    );
    const wrWorking = calculateSetCalories(
      { id: 'wk', setNumber: 2, type: 'working', weight: 60, reps: 10, completed: true },
      { catalogExercise: bench },
      'kg',
      bio
    );
    const wrFailure = calculateSetCalories(
      { id: 'fl', setNumber: 3, type: 'failure', weight: 60, reps: 10, completed: true },
      { catalogExercise: bench },
      'kg',
      bio
    );
    const wrIncomplete = calculateSetCalories(
      { id: 'inc', setNumber: 4, type: 'working', weight: 60, reps: 10, completed: false },
      { catalogExercise: bench },
      'kg',
      bio
    );

    assert.ok(wrWarmup.calories > 0 && wrWarmup.calories < wrWorking.calories);
    assert.ok(wrFailure.calories > wrWorking.calories);
    assert.equal(wrIncomplete.calories, 0);
    assert.equal(wrIncomplete.caloriesPerRep, null);

    // 2. reps (bodyweight pull-ups)
    const bwPull = calculateSetCalories(
      { id: 'bw', setNumber: 1, type: 'working', reps: 10, completed: true },
      { catalogExercise: pullUps },
      'kg',
      bio
    );
    assert.ok(bwPull.calories > 0);
    assert.ok(bwPull.caloriesPerRep !== null && bwPull.caloriesPerRep > 0);

    // 3. duration (plank) -> caloriesPerRep must stay null, caloriesPerMinute > 0
    const holdPlank = calculateSetCalories(
      { id: 'pl', setNumber: 1, type: 'working', duration: 60, completed: true },
      { catalogExercise: plank },
      'kg',
      bio
    );
    assert.ok(holdPlank.calories > 0);
    assert.equal(holdPlank.caloriesPerRep, null);
    assert.ok((holdPlank.caloriesPerMinute ?? 0) > 0);

    // 4. duration_reps -> cadence boost + caloriesPerRep present
    const durReps = calculateSetCalories(
      { id: 'dr', setNumber: 1, type: 'working', duration: 45, reps: 45, completed: true },
      { trackingMethod: 'duration_reps', muscleGroup: 'Cardio', exerciseName: 'Jump Rope Cadence' },
      'kg',
      bio
    );
    assert.ok(durReps.calories > 0);
    assert.ok((durReps.caloriesPerRep ?? 0) > 0);

    // 5. distance_duration -> faster speed burns more for identical duration
    const slowRun = calculateSetCalories(
      { id: 'r1', setNumber: 1, type: 'working', distance: 1200, duration: 600, completed: true },
      { catalogExercise: running },
      'kg',
      bio
    );
    const fastRun = calculateSetCalories(
      { id: 'r2', setNumber: 1, type: 'working', distance: 2400, duration: 600, completed: true },
      { catalogExercise: running },
      'kg',
      bio
    );
    assert.ok(fastRun.calories > slowRun.calories);
  });

  test('Additive calorie integrity & unified workout anatomy/report totals hold strictly', () => {
    const workout: Workout = {
      id: 'w-cal-int',
      name: 'Hybrid Session',
      date: '2026-04-14',
      startTime: '2026-04-14T10:00:00.000Z',
      status: 'completed',
      unit: 'kg',
      duration: 2100,
      totalSets: 5,
      totalReps: 32,
      totalVolume: 2040,
      cardioDuration: 0,
      coreDuration: 60,
      exercises: [
        {
          id: 'we-squat',
          exerciseId: 'squats',
          exerciseName: 'Squats',
          muscleGroup: 'Legs',
          trackingMethod: 'weight_reps',
          requiresWeight: true,
          requiresReps: true,
          requiresDuration: false,
          hasTimer: false,
          sets: [
            { id: 's1', setNumber: 1, type: 'warmup', weight: 40, reps: 10, completed: true },
            { id: 's2', setNumber: 2, type: 'working', weight: 80, reps: 8, completed: true },
            { id: 's3', setNumber: 3, type: 'working', weight: 80, reps: 8, rpe: 9, completed: true },
            { id: 's4', setNumber: 4, type: 'working', weight: 80, reps: 8, completed: false },
          ],
        },
        {
          id: 'we-pullup',
          exerciseId: 'pull-ups',
          exerciseName: 'Pull-ups',
          muscleGroup: 'Back',
          trackingMethod: 'reps',
          requiresWeight: false,
          requiresReps: true,
          requiresDuration: false,
          hasTimer: false,
          sets: [{ id: 's5', setNumber: 1, type: 'working', reps: 6, completed: true }],
        },
        {
          id: 'we-plank',
          exerciseId: 'normal-plank',
          exerciseName: 'Plank',
          muscleGroup: 'Core',
          trackingMethod: 'duration',
          requiresWeight: false,
          requiresReps: false,
          requiresDuration: true,
          hasTimer: true,
          sets: [{ id: 's6', setNumber: 1, type: 'working', duration: 60, completed: true }],
        },
      ],
    };

    const settings: UserSettings = { ...DEFAULT_USER_SETTINGS, weight: 82, height: 182, age: 29 };
    const breakdown = calculateWorkoutCalories(workout, DEFAULT_EXERCISES, settings, []);

    assert.equal(breakdown.exercises.length, 3);
    for (const ex of breakdown.exercises) {
      const sumSetsTenths = ex.sets.reduce((acc, s) => acc + Math.round(s.calories * 10), 0);
      assert.equal(ex.totalCalories, sumSetsTenths / 10);
    }

    const sumExercisesTenths = breakdown.exercises.reduce(
      (acc, ex) => acc + Math.round(ex.totalCalories * 10),
      0
    );
    assert.equal(breakdown.totalCalories, sumExercisesTenths / 10);
    assert.ok(breakdown.totalCalories > 0);
    assert.equal(breakdown.completedSets, 5);

    const anatomy = calculateWorkoutAnatomy(workout, {
      catalog: DEFAULT_EXERCISES,
      settings,
      targetUnit: 'kg',
    });
    assert.equal(anatomy.estimatedCalories, breakdown.totalCalories);

    const report = buildPerformanceReportPayload({
      workouts: [workout],
      exercises: DEFAULT_EXERCISES,
      personalRecords: calculateAllPRs([workout], 'kg'),
      settings,
      plannedWorkouts: [],
      dayRecords: [],
      weeklySchedule: DEFAULT_WEEKLY_SCHEDULE,
      dateRange: { from: '2026-04-01', to: '2026-04-30' },
      referenceToday: '2026-04-14',
    });

    assert.equal(report.summary.totalCalories, breakdown.totalCalories);
    assert.equal(report.summary.estimatedBmr, breakdown.biometrics.bmr);
    assert.equal(report.sessionBreakdowns.length, 1);
    assert.equal(report.sessionBreakdowns[0].exercises.length, 3);
    assert.equal(report.latestWorkoutAnatomy?.estimatedCalories, breakdown.totalCalories);
  });

  return passed;
}
