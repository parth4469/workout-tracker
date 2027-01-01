import {
  ActiveWorkoutState,
  Exercise,
  WeightUnit,
  Workout,
  WorkoutExercise,
  WorkoutSet,
  WorkoutSetType,
  WorkoutTemplate,
} from '../models/workout';
import { getTodayDateString, toLocalDateKey } from '../../utils/formatters';
import { roundTo } from '../calculations/unitsAndMetrics';
import { sanitizeWorkoutExercise } from '../validators/domainValidators';

function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface CreateSessionInput {
  name?: string;
  template?: WorkoutTemplate;
  exercisesCatalog?: Exercise[];
  unit: WeightUnit;
  defaultRestSeconds?: number;
  programId?: string;
  plannedWorkoutId?: string;
  nowMs?: number;
}

export function buildWorkoutExerciseFromCatalog(
  ex: Exercise,
  options?: {
    targetSets?: number;
    targetReps?: number;
    targetWeight?: number;
    targetDuration?: number;
    targetDistance?: number;
    restTime?: number;
    notes?: string;
  }
): WorkoutExercise {
  const count = Math.max(1, options?.targetSets ?? 3);
  const restDuration = options?.restTime ?? ex.defaultRestSeconds ?? 60;
  const sets: WorkoutSet[] = Array.from({ length: count }, (_, idx) => ({
    id: createId('set'),
    setNumber: idx + 1,
    type: 'working',
    weight: ex.requiresWeight ? options?.targetWeight ?? 0 : options?.targetWeight,
    reps: ex.requiresReps ? options?.targetReps ?? 10 : options?.targetReps,
    duration: ex.requiresDuration ? options?.targetDuration ?? 45 : options?.targetDuration,
    distance: ex.requiresDistance ? options?.targetDistance ?? 0 : options?.targetDistance,
    completed: false,
    restDuration,
  }));

  return {
    id: createId('we'),
    exerciseId: ex.id,
    exerciseName: ex.name,
    muscleGroup: ex.muscleGroup,
    trackingMethod: ex.trackingMethod,
    requiresWeight: ex.requiresWeight,
    requiresReps: ex.requiresReps,
    requiresDuration: ex.requiresDuration,
    requiresDistance: ex.requiresDistance,
    hasTimer: ex.hasTimer,
    sets,
    notes: options?.notes,
  };
}

export function computeWorkoutTotals(exercises: WorkoutExercise[]): {
  totalSets: number;
  totalReps: number;
  totalVolume: number;
  totalDistance: number;
  cardioDuration: number;
  coreDuration: number;
} {
  let totalSets = 0;
  let totalReps = 0;
  let totalVolume = 0;
  let totalDistance = 0;
  let cardioDuration = 0;
  let coreDuration = 0;

  for (const ex of exercises || []) {
    if (!ex) continue;
    for (const set of ex.sets || []) {
      if (!set || !set.completed) continue;
      totalSets += 1;
      const reps = set.reps && set.reps > 0 ? set.reps : 0;
      const weight = set.weight && set.weight > 0 ? set.weight : 0;
      const duration = set.duration && set.duration > 0 ? set.duration : 0;
      const distance = set.distance && set.distance > 0 ? set.distance : 0;

      totalReps += reps;
      if (weight > 0 && reps > 0) {
        totalVolume += weight * reps;
      }
      totalDistance += distance;

      if (ex.muscleGroup === 'Cardio') {
        cardioDuration += duration;
      } else if (ex.muscleGroup === 'Core') {
        coreDuration += duration;
      }
    }
  }

  return {
    totalSets,
    totalReps,
    totalVolume: roundTo(totalVolume, 1),
    totalDistance: roundTo(totalDistance, 1),
    cardioDuration: Math.round(cardioDuration),
    coreDuration: Math.round(coreDuration),
  };
}

export function computeElapsedSeconds(
  state: ActiveWorkoutState | null,
  nowMs: number = Date.now()
): number {
  if (!state) return 0;
  const startMs = Date.parse(state.workout.startTime);
  if (!Number.isFinite(startMs)) return Math.max(0, state.workout.duration || 0);

  let totalPausedSec = Math.max(0, state.pausedDuration || 0);
  if (state.isPaused && typeof state.lastPauseTimestamp === 'number') {
    const activePauseSec = Math.max(0, (nowMs - state.lastPauseTimestamp) / 1000);
    totalPausedSec += activePauseSec;
  }

  const rawElapsed = (nowMs - startMs) / 1000;
  return Math.max(0, Math.floor(rawElapsed - totalPausedSec));
}

export function computeRestRemainingSeconds(
  state: ActiveWorkoutState | null,
  nowMs: number = Date.now()
): number {
  if (!state?.restTimer) return 0;
  const startedMs = Date.parse(state.restTimer.startedAt);
  if (!Number.isFinite(startedMs)) return 0;
  const elapsed = (nowMs - startedMs) / 1000;
  return Math.max(0, Math.ceil(state.restTimer.durationSeconds - elapsed));
}

export function createWorkoutSession(input: CreateSessionInput): ActiveWorkoutState {
  const nowMs = input.nowMs ?? Date.now();
  const nowDate = new Date(nowMs);
  const nowIso = nowDate.toISOString();
  const dateKey = toLocalDateKey(nowDate);
  const catalog = new Map((input.exercisesCatalog || []).map((e) => [e.id, e]));

  let exercises: WorkoutExercise[] = [];
  if (input.template) {
    exercises = input.template.exercises.map((tEx, idx) => {
      const matched = catalog.get(tEx.exerciseId);
      if (matched) {
        return buildWorkoutExerciseFromCatalog(matched, {
          targetSets: tEx.targetSets,
          targetReps: tEx.targetReps,
          targetWeight: tEx.targetWeight,
          targetDuration: tEx.targetDuration,
          targetDistance: tEx.targetDistance,
          restTime: tEx.restTime ?? input.defaultRestSeconds,
          notes: tEx.notes,
        });
      }
      // Fallback if exercise was removed from catalog
      return sanitizeWorkoutExercise(
        {
          id: createId(`we-${idx}`),
          exerciseId: tEx.exerciseId,
          exerciseName: tEx.exerciseName,
          muscleGroup: tEx.muscleGroup,
          trackingMethod: tEx.targetWeight ? 'weight_reps' : tEx.targetDuration ? 'duration' : 'reps',
          requiresWeight: Boolean(tEx.targetWeight),
          requiresReps: Boolean(tEx.targetReps ?? true),
          requiresDuration: Boolean(tEx.targetDuration),
          hasTimer: Boolean(tEx.targetDuration),
          sets: Array.from({ length: Math.max(1, tEx.targetSets) }, (_, sIdx) => ({
            id: createId('set'),
            setNumber: sIdx + 1,
            type: 'working' as WorkoutSetType,
            weight: tEx.targetWeight,
            reps: tEx.targetReps,
            duration: tEx.targetDuration,
            distance: tEx.targetDistance,
            completed: false,
            restDuration: tEx.restTime ?? input.defaultRestSeconds ?? 60,
          })),
          notes: tEx.notes,
        },
        idx
      );
    });
  }

  const workout: Workout = {
    id: createId('workout'),
    name: input.name || input.template?.name || 'Training Session',
    date: dateKey || getTodayDateString(),
    startTime: nowIso,
    status: 'in_progress',
    unit: input.unit,
    duration: 0,
    exercises,
    totalSets: 0,
    totalReps: 0,
    totalVolume: 0,
    totalDistance: 0,
    cardioDuration: 0,
    coreDuration: 0,
    templateId: input.template?.id,
    programId: input.programId,
    plannedWorkoutId: input.plannedWorkoutId,
  };

  return {
    workout,
    currentExerciseIndex: 0,
    isPaused: false,
    pausedDuration: 0,
    lastUpdatedAt: nowIso,
  };
}

function withRecalculatedWorkout(
  state: ActiveWorkoutState,
  exercises: WorkoutExercise[],
  nowMs: number = Date.now()
): ActiveWorkoutState {
  const totals = computeWorkoutTotals(exercises);
  return {
    ...state,
    lastUpdatedAt: new Date(nowMs).toISOString(),
    workout: {
      ...state.workout,
      exercises,
      ...totals,
      duration: computeElapsedSeconds(state, nowMs),
    },
  };
}

export function addExerciseToSession(
  state: ActiveWorkoutState,
  exercise: Exercise,
  defaultRestSeconds: number = 60,
  nowMs: number = Date.now()
): ActiveWorkoutState {
  const newItem = buildWorkoutExerciseFromCatalog(exercise, {
    targetSets: 3,
    restTime: exercise.defaultRestSeconds ?? defaultRestSeconds,
  });
  const updated = withRecalculatedWorkout(state, [...state.workout.exercises, newItem], nowMs);
  return {
    ...updated,
    currentExerciseIndex: updated.workout.exercises.length - 1,
  };
}

export function removeExerciseFromSession(
  state: ActiveWorkoutState,
  workoutExerciseId: string,
  nowMs: number = Date.now()
): ActiveWorkoutState {
  const nextExercises = state.workout.exercises.filter((e) => e.id !== workoutExerciseId);
  const nextIndex = Math.max(
    0,
    Math.min(state.currentExerciseIndex, Math.max(0, nextExercises.length - 1))
  );
  const updated = withRecalculatedWorkout(state, nextExercises, nowMs);
  return { ...updated, currentExerciseIndex: nextIndex };
}

export function reorderExercisesInSession(
  state: ActiveWorkoutState,
  fromIndex: number,
  toIndex: number,
  nowMs: number = Date.now()
): ActiveWorkoutState {
  const list = [...state.workout.exercises];
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= list.length ||
    toIndex >= list.length ||
    fromIndex === toIndex
  ) {
    return state;
  }
  const [moved] = list.splice(fromIndex, 1);
  list.splice(toIndex, 0, moved);
  return {
    ...withRecalculatedWorkout(state, list, nowMs),
    currentExerciseIndex: toIndex,
  };
}

export function substituteExerciseInSession(
  state: ActiveWorkoutState,
  workoutExerciseId: string,
  replacement: Exercise,
  nowMs: number = Date.now()
): ActiveWorkoutState {
  const nextExercises = state.workout.exercises.map((ex) => {
    if (ex.id !== workoutExerciseId) return ex;
    const rebuilt = buildWorkoutExerciseFromCatalog(replacement, {
      targetSets: Math.max(1, ex.sets.length),
      restTime: replacement.defaultRestSeconds ?? ex.sets[0]?.restDuration ?? 60,
    });
    return {
      ...rebuilt,
      id: ex.id,
      substitutedFromId: ex.exerciseId,
      notes: ex.notes,
    };
  });
  return withRecalculatedWorkout(state, nextExercises, nowMs);
}

export function addSetToExercise(
  state: ActiveWorkoutState,
  workoutExerciseId: string,
  type: WorkoutSetType = 'working',
  nowMs: number = Date.now()
): ActiveWorkoutState {
  const nextExercises = state.workout.exercises.map((ex) => {
    if (ex.id !== workoutExerciseId) return ex;
    const prev = ex.sets[ex.sets.length - 1];
    const nextSet: WorkoutSet = {
      id: createId('set'),
      setNumber: ex.sets.length + 1,
      type,
      weight: prev?.weight,
      reps: prev?.reps,
      duration: prev?.duration,
      distance: prev?.distance,
      restDuration: prev?.restDuration ?? 60,
      completed: false,
    };
    return { ...ex, sets: [...ex.sets, nextSet] };
  });
  return withRecalculatedWorkout(state, nextExercises, nowMs);
}

export function updateSetInExercise(
  state: ActiveWorkoutState,
  workoutExerciseId: string,
  setId: string,
  patch: Partial<WorkoutSet>,
  nowMs: number = Date.now()
): ActiveWorkoutState {
  const nextExercises = state.workout.exercises.map((ex) => {
    if (ex.id !== workoutExerciseId) return ex;
    const sets = ex.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s));
    return { ...ex, sets };
  });
  return withRecalculatedWorkout(state, nextExercises, nowMs);
}

export function toggleSetCompletion(
  state: ActiveWorkoutState,
  workoutExerciseId: string,
  setId: string,
  autoStartRest: boolean = true,
  nowMs: number = Date.now()
): ActiveWorkoutState {
  let completedRestDuration = 60;
  let becameCompleted = false;

  const nextExercises = state.workout.exercises.map((ex) => {
    if (ex.id !== workoutExerciseId) return ex;
    const sets = ex.sets.map((s) => {
      if (s.id !== setId) return s;
      const nextCompleted = !s.completed;
      if (nextCompleted) {
        becameCompleted = true;
        completedRestDuration = s.restDuration ?? 60;
      }
      return {
        ...s,
        completed: nextCompleted,
        completedAt: nextCompleted ? new Date(nowMs).toISOString() : undefined,
      };
    });
    return { ...ex, sets };
  });

  const base = withRecalculatedWorkout(state, nextExercises, nowMs);
  if (autoStartRest && becameCompleted && completedRestDuration > 0) {
    return {
      ...base,
      restTimer: {
        startedAt: new Date(nowMs).toISOString(),
        durationSeconds: completedRestDuration,
        exerciseId: workoutExerciseId,
      },
    };
  }
  return base;
}

export function removeSetFromExercise(
  state: ActiveWorkoutState,
  workoutExerciseId: string,
  setId: string,
  nowMs: number = Date.now()
): ActiveWorkoutState {
  const nextExercises = state.workout.exercises.map((ex) => {
    if (ex.id !== workoutExerciseId) return ex;
    const remaining = ex.sets
      .filter((s) => s.id !== setId)
      .map((s, idx) => ({ ...s, setNumber: idx + 1 }));
    return { ...ex, sets: remaining };
  });
  return withRecalculatedWorkout(state, nextExercises, nowMs);
}

export function updateExerciseNotesInSession(
  state: ActiveWorkoutState,
  workoutExerciseId: string,
  notes: string,
  nowMs: number = Date.now()
): ActiveWorkoutState {
  const nextExercises = state.workout.exercises.map((ex) =>
    ex.id === workoutExerciseId ? { ...ex, notes } : ex
  );
  return withRecalculatedWorkout(state, nextExercises, nowMs);
}

export function pauseWorkoutSession(
  state: ActiveWorkoutState,
  nowMs: number = Date.now()
): ActiveWorkoutState {
  if (state.isPaused) return state;
  return {
    ...state,
    isPaused: true,
    lastPauseTimestamp: nowMs,
    lastUpdatedAt: new Date(nowMs).toISOString(),
    workout: {
      ...state.workout,
      duration: computeElapsedSeconds(state, nowMs),
    },
  };
}

export function resumeWorkoutSession(
  state: ActiveWorkoutState,
  nowMs: number = Date.now()
): ActiveWorkoutState {
  if (!state.isPaused) return state;
  const pausedSpanSec =
    typeof state.lastPauseTimestamp === 'number'
      ? Math.max(0, (nowMs - state.lastPauseTimestamp) / 1000)
      : 0;

  return {
    ...state,
    isPaused: false,
    pausedDuration: (state.pausedDuration || 0) + pausedSpanSec,
    lastPauseTimestamp: undefined,
    lastUpdatedAt: new Date(nowMs).toISOString(),
  };
}

export function completeWorkoutSession(
  state: ActiveWorkoutState,
  meta?: {
    name?: string;
    rpe?: number;
    energy?: number;
    mood?: number;
    soreness?: number;
    notes?: string;
  },
  nowMs: number = Date.now()
): Workout {
  const duration = computeElapsedSeconds(state, nowMs);
  const totals = computeWorkoutTotals(state.workout.exercises);
  return {
    ...state.workout,
    name: meta?.name?.trim() ? meta.name.trim() : state.workout.name,
    status: 'completed',
    endTime: new Date(nowMs).toISOString(),
    duration,
    ...totals,
    rpe: meta?.rpe ?? state.workout.rpe,
    energy: meta?.energy ?? state.workout.energy,
    mood: meta?.mood ?? state.workout.mood,
    soreness: meta?.soreness ?? state.workout.soreness,
    notes: meta?.notes ?? state.workout.notes,
  };
}

export function cancelWorkoutSession(
  state: ActiveWorkoutState,
  nowMs: number = Date.now()
): Workout {
  const duration = computeElapsedSeconds(state, nowMs);
  const totals = computeWorkoutTotals(state.workout.exercises);
  return {
    ...state.workout,
    status: 'cancelled',
    endTime: new Date(nowMs).toISOString(),
    duration,
    ...totals,
  };
}

/**
 * Safely repairs and normalizes an unfinished workout restored from local storage
 * after refresh, mobile app suspension, or unexpected close.
 */
export function recoverInterruptedSession(
  raw: unknown,
  nowMs: number = Date.now()
): ActiveWorkoutState | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<ActiveWorkoutState>;
  if (!candidate.workout || typeof candidate.workout !== 'object') return null;
  if (candidate.workout.status && candidate.workout.status !== 'in_progress') {
    return null;
  }

  const exercises = Array.isArray(candidate.workout.exercises)
    ? candidate.workout.exercises.filter(Boolean).map((ex, idx) => sanitizeWorkoutExercise(ex, idx))
    : [];

  const totals = computeWorkoutTotals(exercises);
  const startTime =
    typeof candidate.workout.startTime === 'string' &&
    Number.isFinite(Date.parse(candidate.workout.startTime))
      ? candidate.workout.startTime
      : new Date(nowMs).toISOString();

  const recovered: ActiveWorkoutState = {
    workout: {
      id: candidate.workout.id || createId('workout'),
      name: candidate.workout.name || 'Recovered Session',
      date: candidate.workout.date || getTodayDateString(),
      startTime,
      status: 'in_progress',
      unit: candidate.workout.unit === 'lb' ? 'lb' : 'kg',
      duration: Math.max(0, candidate.workout.duration || 0),
      exercises,
      ...totals,
      templateId: candidate.workout.templateId,
      programId: candidate.workout.programId,
      plannedWorkoutId: candidate.workout.plannedWorkoutId,
      notes: candidate.workout.notes,
    },
    currentExerciseIndex: Math.max(
      0,
      Math.min(candidate.currentExerciseIndex || 0, Math.max(0, exercises.length - 1))
    ),
    isPaused: Boolean(candidate.isPaused),
    pausedDuration: Math.max(0, candidate.pausedDuration || 0),
    lastPauseTimestamp:
      candidate.isPaused && typeof candidate.lastPauseTimestamp === 'number'
        ? candidate.lastPauseTimestamp
        : undefined,
    restTimer: candidate.restTimer,
    lastUpdatedAt: new Date(nowMs).toISOString(),
  };

  // Clear expired rest timers upon recovery
  if (recovered.restTimer && computeRestRemainingSeconds(recovered, nowMs) <= 0) {
    recovered.restTimer = undefined;
  }

  recovered.workout.duration = computeElapsedSeconds(recovered, nowMs);
  return recovered;
}
