import * as assert from './assert';
import { DEFAULT_EXERCISES } from '../src/data/defaultExercises';
import { DEFAULT_TEMPLATES, DEFAULT_WEEKLY_SCHEDULE } from '../src/data/defaultTemplates';
import { DEFAULT_PROGRAMS } from '../src/data/defaultPrograms';
import {
  addExerciseToSession,
  addSetToExercise,
  calculateAllPRs,
  calculateCalendarStatistics,
  calculateEstimated1RM,
  calculateNormalizedWorkoutVolume,
  calculatePeriodAnatomy,
  calculateProgramAdherence,
  calculateWorkoutAnatomy,
  completeWorkoutSession,
  computeElapsedSeconds,
  computeRestRemainingSeconds,
  convertWeight,
  createCustomExerciseRecord,
  createWorkoutSession,
  deleteCustomExerciseFromCatalog,
  detectNewRecordsForWorkout,
  getExerciseHistory,
  getExerciseProgressionSeries,
  getMuscleGroupVolumeDistribution,
  getOverloadSuggestion,
  getSubstitutionsForExercise,
  getWeeklyVolumeSeries,
  pauseWorkoutSession,
  recoverInterruptedSession,
  reorderExercisesInSession,
  reschedulePlannedWorkout,
  resolveCalendarDayStatus,
  resumeWorkoutSession,
  searchAndFilterExercises,
  substituteExerciseInSession,
  toggleSetCompletion,
  updateSetInExercise,
  buildCalendarMonthGrid,
  buildDashboardSnapshot,
  compareWorkoutPeriods,
  buildPerformanceReportPayload,
} from '../src/domain';
import { DEFAULT_USER_SETTINGS } from '../src/services/storage/kineticStorage';
import { PlannedWorkout, Workout } from '../src/domain/models/workout';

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

export function runDomainTests(): number {
  console.log('\n=== KINETIC DOMAIN & ENGINE TESTS ===');

  // 1. Units & Estimated 1RM
  test('Unit conversion kg <-> lb and 1RM physiological bounds', () => {
    assert.equal(convertWeight(100, 'kg', 'lb', 1), 220.5);
    assert.equal(convertWeight(220.462262185, 'lb', 'kg', 1), 100);
    assert.equal(calculateEstimated1RM(100, 1, 'epley'), 100);
    assert.equal(calculateEstimated1RM(100, 5, 'epley'), 116.7);
    assert.equal(calculateEstimated1RM(100, 5, 'brzycki'), 112.5);
    // Endurance sets > 12 reps must return null instead of absurd E1RM values
    assert.equal(calculateEstimated1RM(40, 20, 'epley'), null);
    assert.equal(calculateEstimated1RM(-10, 5), null);
  });

  // 2. Exercise Catalog, Filtering, Substitutions & Custom CRUD
  test('Exercise library preserves legacy IDs, filters, custom CRUD, and substitutions', () => {
    assert.ok(DEFAULT_EXERCISES.length >= 30);
    const requiredIds = [
      'jumping-jacks',
      'jump-rope',
      'wall-sit',
      'squats',
      'butterfly-legs',
      'bicep-curls',
      'shoulder-movement',
      'normal-push-ups',
      'incline-pull-ups',
      'normal-plank',
    ];
    for (const id of requiredIds) {
      assert.ok(DEFAULT_EXERCISES.some((e) => e.id === id), `Missing legacy exercise ${id}`);
    }

    const pushResults = searchAndFilterExercises(DEFAULT_EXERCISES, {
      search: 'push',
      muscleGroup: 'Chest',
    });
    assert.ok(pushResults.some((e) => e.id === 'normal-push-ups'));

    const subs = getSubstitutionsForExercise('bench-press', DEFAULT_EXERCISES);
    assert.ok(subs.length > 0 && subs.some((e) => e.id === 'dumbbell-press'));

    const custom = createCustomExerciseRecord({
      name: 'Landmine Press',
      muscleGroup: 'Shoulders',
      type: 'weighted',
      trackingMethod: 'weight_reps',
      equipment: 'Barbell',
      primaryMuscles: ['front_delts', 'chest'],
      secondaryMuscles: ['triceps', 'abs'],
      requiresWeight: true,
      requiresReps: true,
      requiresDuration: false,
      hasTimer: false,
    });
    assert.equal(custom.isCustom, true);

    const withCustom = [...DEFAULT_EXERCISES, custom];
    const cannotDeleteBuiltin = deleteCustomExerciseFromCatalog(withCustom, 'squats');
    assert.equal(cannotDeleteBuiltin.deleted, false);

    const deletedCustom = deleteCustomExerciseFromCatalog(withCustom, custom.id);
    assert.equal(deletedCustom.deleted, true);
    assert.equal(deletedCustom.exercises.some((e) => e.id === custom.id), false);
  });

  // 3. Active Workout State Machine: Timestamp Timers, Pause/Resume, Edits, Recovery
  test('Active workout session state machine handles timestamps, pause/resume, edits & crash recovery', () => {
    const t0 = Date.parse('2026-05-01T10:00:00.000Z');
    const upperTemplate = DEFAULT_TEMPLATES.find((t) => t.id === 'template-upper-body')!;
    let state = createWorkoutSession({
      template: upperTemplate,
      exercisesCatalog: DEFAULT_EXERCISES,
      unit: 'kg',
      nowMs: t0,
    });

    assert.equal(state.workout.exercises.length, 4);
    assert.equal(state.workout.status, 'in_progress');

    // Advance 90s then pause for 30s, resume, advance another 60s -> net active duration = 150s
    state = pauseWorkoutSession(state, t0 + 90_000);
    assert.equal(computeElapsedSeconds(state, t0 + 120_000), 90);

    state = resumeWorkoutSession(state, t0 + 120_000);
    assert.equal(computeElapsedSeconds(state, t0 + 180_000), 150);

    // Edit sets: mark warmup + working set + failure set, trigger rest timer
    const firstEx = state.workout.exercises[0];
    state = addSetToExercise(state, firstEx.id, 'warmup', t0 + 181_000);
    state = updateSetInExercise(
      state,
      firstEx.id,
      firstEx.sets[0].id,
      { weight: 20, reps: 10, rpe: 8 },
      t0 + 182_000
    );
    state = toggleSetCompletion(state, firstEx.id, firstEx.sets[0].id, true, t0 + 183_000);

    assert.equal(state.workout.totalSets, 1);
    assert.equal(state.workout.totalReps, 10);
    assert.equal(state.workout.totalVolume, 200);
    assert.ok(computeRestRemainingSeconds(state, t0 + 190_000) > 0);

    // Reorder and substitute exercises
    state = reorderExercisesInSession(state, 0, 2, t0 + 191_000);
    assert.equal(state.workout.exercises[2].exerciseId, firstEx.exerciseId);

    const pushReplacement = DEFAULT_EXERCISES.find((e) => e.id === 'dumbbell-press')!;
    state = substituteExerciseInSession(state, firstEx.id, pushReplacement, t0 + 192_000);
    assert.equal(state.workout.exercises[2].exerciseId, 'dumbbell-press');
    assert.equal(state.workout.exercises[2].substitutedFromId, firstEx.exerciseId);

    // Add extra exercise & simulate refresh crash recovery with expired rest timer
    const plankEx = DEFAULT_EXERCISES.find((e) => e.id === 'normal-plank')!;
    state = addExerciseToSession(state, plankEx, 45, t0 + 193_000);
    const recovered = recoverInterruptedSession(JSON.parse(JSON.stringify(state)), t0 + 500_000);
    assert.ok(recovered !== null);
    assert.equal(recovered.restTimer, undefined); // Expired rest timer cleared cleanly
    assert.equal(recovered.workout.exercises.length, 5);

    const finished = completeWorkoutSession(recovered, { rpe: 8.5, notes: 'Clean session' }, t0 + 500_000);
    assert.equal(finished.status, 'completed');
    assert.equal(finished.duration, 470); // 500s - 30s pause
  });

  // 4. PR Engine (excluding warmups, E1RM, highlights)
  test('PR Engine tracks weight, reps, total_reps, E1RM, volume, duration & excludes warmups', () => {
    const w1: Workout = {
      id: 'w1',
      name: 'Session 1',
      date: '2026-04-01',
      startTime: '2026-04-01T09:00:00.000Z',
      endTime: '2026-04-01T09:40:00.000Z',
      status: 'completed',
      unit: 'kg',
      duration: 2400,
      totalSets: 3,
      totalReps: 20,
      totalVolume: 1200,
      cardioDuration: 0,
      coreDuration: 0,
      exercises: [
        {
          id: 'we1',
          exerciseId: 'bench-press',
          exerciseName: 'Bench Press',
          muscleGroup: 'Chest',
          trackingMethod: 'weight_reps',
          requiresWeight: true,
          requiresReps: true,
          requiresDuration: false,
          hasTimer: false,
          sets: [
            // Even if warmup weight were corrupted higher, warmup must not win max-weight or E1RM PR
            { id: 's0', setNumber: 1, type: 'warmup', weight: 100, reps: 5, completed: true },
            { id: 's1', setNumber: 2, type: 'working', weight: 60, reps: 10, completed: true },
            { id: 's2', setNumber: 3, type: 'working', weight: 60, reps: 5, completed: true },
          ],
        },
      ],
    };

    const prs1 = calculateAllPRs([w1], 'kg');
    const weightPR = prs1.find((p) => p.id === 'bench-press-weight');
    const e1rmPR = prs1.find((p) => p.id === 'bench-press-estimated_1rm');
    assert.equal(weightPR?.value, 60);
    assert.equal(e1rmPR?.value, 80); // 60 * (1 + 10/30) = 80

    const w2: Workout = {
      ...w1,
      id: 'w2',
      date: '2026-04-05',
      startTime: '2026-04-05T09:00:00.000Z',
      exercises: [
        {
          ...w1.exercises[0],
          sets: [{ id: 's3', setNumber: 1, type: 'working', weight: 70, reps: 8, completed: true }],
        },
      ],
    };

    const detection = detectNewRecordsForWorkout(w2, [w1], 'kg');
    assert.ok(detection.newRecords.some((r) => r.type === 'weight' && r.value === 70));
    assert.ok(detection.highlights.newPRs >= 2);
    assert.equal(detection.annotatedWorkout.exercises[0].sets[0].isPR, true);
  });

  // 5. Overload Engine
  test('Overload Engine prescribes explainable progressions & deload guard on high RPE', () => {
    const heavyRpeWorkout: Workout = {
      id: 'ov-1',
      name: 'Heavy Push',
      date: '2026-04-10',
      startTime: '2026-04-10T10:00:00.000Z',
      status: 'completed',
      unit: 'kg',
      duration: 1800,
      totalSets: 3,
      totalReps: 30,
      totalVolume: 1800,
      cardioDuration: 0,
      coreDuration: 0,
      rpe: 10,
      exercises: [
        {
          id: 'we-ov',
          exerciseId: 'bench-press',
          exerciseName: 'Bench Press',
          muscleGroup: 'Chest',
          trackingMethod: 'weight_reps',
          requiresWeight: true,
          requiresReps: true,
          requiresDuration: false,
          hasTimer: false,
          sets: [{ id: 's1', setNumber: 1, type: 'working', weight: 60, reps: 10, rpe: 9.5, completed: true }],
        },
      ],
    };

    const highRpeTip = getOverloadSuggestion('bench-press', [heavyRpeWorkout], 'kg');
    assert.equal(highRpeTip.trend, 'deload_advised');

    const comfortableWorkout: Workout = {
      ...heavyRpeWorkout,
      id: 'ov-2',
      rpe: 7,
      exercises: [
        {
          ...heavyRpeWorkout.exercises[0],
          sets: [{ id: 's2', setNumber: 1, type: 'working', weight: 60, reps: 12, rpe: 7.5, completed: true }],
        },
      ],
    };
    const stepUpTip = getOverloadSuggestion('bench-press', [comfortableWorkout], 'kg');
    assert.equal(stepUpTip.dimension, 'weight');
    assert.ok(stepUpTip.todayTarget.includes('62.5 kg'));
  });

  // 6. Anatomy Engine (Single Workout + Period Fatigue Recency)
  test('Anatomy Engine produces deterministic muscle activation and weekly readiness status', () => {
    const pushWorkout: Workout = {
      id: 'anat-1',
      name: 'Chest Day',
      date: '2026-04-12',
      startTime: '2026-04-12T10:00:00.000Z',
      status: 'completed',
      unit: 'kg',
      duration: 2400,
      totalSets: 3,
      totalReps: 30,
      totalVolume: 1800,
      cardioDuration: 0,
      coreDuration: 0,
      exercises: [
        {
          id: 'we-a',
          exerciseId: 'bench-press',
          exerciseName: 'Bench Press',
          muscleGroup: 'Chest',
          trackingMethod: 'weight_reps',
          requiresWeight: true,
          requiresReps: true,
          requiresDuration: false,
          hasTimer: false,
          sets: [
            { id: 'sa1', setNumber: 1, type: 'working', weight: 60, reps: 10, completed: true },
            { id: 'sa2', setNumber: 2, type: 'working', weight: 60, reps: 10, completed: true },
            { id: 'sa3', setNumber: 3, type: 'working', weight: 60, reps: 10, completed: true },
          ],
        },
      ],
    };

    const runA = calculateWorkoutAnatomy(pushWorkout, { catalog: DEFAULT_EXERCISES });
    const runB = calculateWorkoutAnatomy(pushWorkout, { catalog: DEFAULT_EXERCISES });
    assert.deepEqual(runA, runB);
    assert.equal(runA.activationMap.chest.score, 100);
    assert.equal(runA.activationMap.triceps.isPrimary, true);
    assert.ok(runA.activationMap.lats.score < runA.activationMap.chest.score);

    const period = calculatePeriodAnatomy([pushWorkout], {
      catalog: DEFAULT_EXERCISES,
      referenceDate: '2026-04-12',
    });
    assert.equal(period.chest.fatigueLevel, 'fatigued');
    assert.equal(period.chest.daysSinceLastTrained, 0);
    assert.equal(period.quads.fatigueLevel, 'fresh');
  });

  // 7. Calendar Engine & Program Engine
  test('Calendar Engine handles month boundaries, missed rules, streaks, rescheduling & programs', () => {
    // Leap year February 2024 grid check
    const feb2024Grid = buildCalendarMonthGrid(2024, 1, [], [], [], undefined, true, '2024-02-15');
    assert.ok(feb2024Grid.some((c) => c.date === '2024-02-29' && c.inCurrentMonth));

    const workouts: Workout[] = [
      {
        id: 'cal-w1',
        name: 'FULL BODY A',
        date: '2026-04-13', // Monday
        startTime: '2026-04-13T09:00:00.000Z',
        status: 'completed',
        unit: 'kg',
        duration: 2400,
        totalSets: 9,
        totalReps: 90,
        totalVolume: 900,
        cardioDuration: 0,
        coreDuration: 0,
        exercises: [],
      },
      {
        id: 'cal-w2',
        name: 'Extra Mobility',
        date: '2026-04-14', // Tuesday (streaks 2 days)
        startTime: '2026-04-14T09:00:00.000Z',
        status: 'completed',
        unit: 'kg',
        duration: 1200,
        totalSets: 4,
        totalReps: 40,
        totalVolume: 0,
        cardioDuration: 0,
        coreDuration: 0,
        exercises: [],
      },
    ];

    const planned: PlannedWorkout[] = [
      { id: 'pl-1', date: '2026-04-15', workoutName: 'FULL BODY B', status: 'planned' }, // Past vs 2026-04-16
      { id: 'pl-2', date: '2026-04-17', workoutName: 'FULL BODY A', status: 'planned' }, // Future
    ];

    // Past planned with no completion -> missed
    const pastStatus = resolveCalendarDayStatus(
      '2026-04-15',
      workouts,
      planned,
      [],
      DEFAULT_WEEKLY_SCHEDULE,
      '2026-04-16'
    );
    assert.equal(pastStatus.status, 'missed');

    // Future planned stays 'scheduled', NOT completed or missed
    const futureStatus = resolveCalendarDayStatus(
      '2026-04-17',
      workouts,
      planned,
      [],
      DEFAULT_WEEKLY_SCHEDULE,
      '2026-04-16'
    );
    assert.equal(futureStatus.status, 'scheduled');

    const resched = reschedulePlannedWorkout(planned, 'pl-2', '2026-04-18');
    assert.equal(resched.find((p) => p.id === 'pl-2')?.status, 'rescheduled');
    assert.ok(resched.some((p) => p.date === '2026-04-18' && p.rescheduledFrom === '2026-04-17'));

    const stats = calculateCalendarStatistics(
      workouts,
      planned,
      [],
      DEFAULT_WEEKLY_SCHEDULE,
      '2026-04-13',
      '2026-04-15',
      '2026-04-16'
    );
    assert.equal(stats.completed, 2);
    assert.equal(stats.missed, 1);
    assert.equal(stats.longestWorkoutStreak, 2);

    const progAdh = calculateProgramAdherence(DEFAULT_PROGRAMS[0], workouts, '2026-04-16');
    assert.equal(progAdh.completedLast7Days, 2);
    assert.equal(progAdh.adherencePercent, 67);
  });

  // 8. Analytics & Reports Engine
  test('Analytics and Report engines normalize units cleanly and compute structured series', () => {
    const wKg: Workout = {
      id: 'an-1',
      name: 'Session Kg',
      date: '2026-04-10',
      startTime: '2026-04-10T10:00:00.000Z',
      status: 'completed',
      unit: 'kg',
      duration: 1800,
      totalSets: 2,
      totalReps: 20,
      totalVolume: 1000,
      cardioDuration: 0,
      coreDuration: 0,
      rpe: 8,
      exercises: [
        {
          id: 'we-an1',
          exerciseId: 'bench-press',
          exerciseName: 'Bench Press',
          muscleGroup: 'Chest',
          trackingMethod: 'weight_reps',
          requiresWeight: true,
          requiresReps: true,
          requiresDuration: false,
          hasTimer: false,
          sets: [
            { id: 's1', setNumber: 1, type: 'working', weight: 50, reps: 10, completed: true },
            { id: 's2', setNumber: 2, type: 'working', weight: 50, reps: 10, completed: true },
          ],
        },
      ],
    };

    assert.equal(calculateNormalizedWorkoutVolume(wKg, 'kg'), 1000);
    assert.equal(Math.round(calculateNormalizedWorkoutVolume(wKg, 'lb')), 2205);

    const bars = getWeeklyVolumeSeries([wKg], 'kg', '2026-04-12', 7);
    assert.equal(bars.length, 7);
    assert.equal(bars.find((b) => b.date === '2026-04-10')?.volume, 1000);

    const muscleBreakdown = getMuscleGroupVolumeDistribution([wKg], 'kg');
    assert.equal(muscleBreakdown[0].muscleGroup, 'Chest');
    assert.equal(muscleBreakdown[0].sharePercent, 100);

    const history = getExerciseHistory('bench-press', [wKg]);
    assert.equal(history.length, 1);

    const progSeries = getExerciseProgressionSeries('bench-press', [wKg], 'kg');
    assert.equal(progSeries[0].maxWeight, 50);

    const cmp = compareWorkoutPeriods([wKg], '2026-04-08', '2026-04-14', '2026-04-01', '2026-04-07', 'kg');
    assert.equal(cmp.currentSessions, 1);
    assert.equal(cmp.previousSessions, 0);

    const dash = buildDashboardSnapshot({
      workouts: [wKg],
      plannedWorkouts: [],
      dayRecords: [],
      schedule: DEFAULT_WEEKLY_SCHEDULE,
      personalRecords: [],
      targetUnit: 'kg',
      todayDate: '2026-04-12',
    });
    assert.equal(dash.weeklyVolume, 1000);

    const report = buildPerformanceReportPayload({
      workouts: [wKg],
      exercises: DEFAULT_EXERCISES,
      personalRecords: calculateAllPRs([wKg], 'kg'),
      settings: DEFAULT_USER_SETTINGS,
      plannedWorkouts: [],
      dayRecords: [],
      weeklySchedule: DEFAULT_WEEKLY_SCHEDULE,
      referenceToday: '2026-04-12',
    });
    assert.equal(report.summary.totalWorkouts, 1);
    assert.ok(report.latestWorkoutAnatomy !== null);
  });

  return passed;
}
