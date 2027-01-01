import {
  BodyMetric,
  DifficultyLevel,
  Exercise,
  MuscleGroup,
  TrackingMethod,
  UserSettings,
  WeightUnit,
  Workout,
  WorkoutExercise,
  WorkoutSet,
  WorkoutSetType,
} from '../models/workout';
import { convertWeight, roundTo } from '../calculations/unitsAndMetrics';
import { resolveExerciseAnatomy } from './anatomyEngine';

// ============================================================================
// KINETIC BIOMETRIC CALORIE ENGINE
// Pure, deterministic energy expenditure engine at per-rep, per-set,
// per-exercise, and per-workout granularity (zero DOM/React/storage imports).
// ============================================================================

export interface AthleteBiometrics {
  weightKg: number;
  heightCm: number;
  age: number;
  bmr: number;
  bmrScale: number;
  restingKcalPerMin: number;
  experienceLevel?: DifficultyLevel;
  goal?: string;
}

export type ExerciseEnergyCategory =
  | 'heavy_compound'
  | 'upper_compound'
  | 'isolation'
  | 'core_hold'
  | 'conditioning';

export interface ExerciseEnergyProfile {
  baseMet: number;
  secondsPerRep: number;
  bodyweightLoadFactor: number;
  epocFactor: number;
  categoryLabel: ExerciseEnergyCategory;
}

export interface SetCalorieBreakdown {
  setId: string;
  setNumber: number;
  type: WorkoutSetType;
  completed: boolean;
  calories: number;
  caloriesPerRep: number | null;
  caloriesPerMinute: number | null;
  activeSeconds: number;
  method: TrackingMethod;
}

export interface ExerciseCalorieBreakdown {
  workoutExerciseId: string;
  exerciseId: string;
  exerciseName: string;
  muscleGroup: MuscleGroup;
  method: TrackingMethod;
  completedSets: number;
  totalReps: number;
  totalDurationSeconds: number;
  totalDistanceMeters: number;
  totalVolume: number;
  totalCalories: number;
  avgCaloriesPerSet: number;
  avgCaloriesPerRep: number | null;
  avgCaloriesPerMinute: number | null;
  sets: SetCalorieBreakdown[];
}

export interface WorkoutCalorieBreakdown {
  workoutId: string;
  workoutName: string;
  date: string;
  totalCalories: number;
  activeSeconds: number;
  completedSets: number;
  totalReps: number;
  exercises: ExerciseCalorieBreakdown[];
  byMuscleGroup: Array<{ muscleGroup: MuscleGroup; calories: number; sharePercent: number }>;
  biometrics: AthleteBiometrics;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function sumTenths(values: number[]): number {
  const totalTenths = values.reduce((acc, v) => acc + Math.round((Number.isFinite(v) ? v : 0) * 10), 0);
  return totalTenths / 10;
}

const SET_TYPE_INTENSITY: Record<WorkoutSetType, number> = {
  warmup: 0.45,
  working: 1.0,
  dropset: 1.15,
  failure: 1.22,
};

function getRpeFactor(rpe?: number): number {
  if (typeof rpe !== 'number' || !Number.isFinite(rpe)) return 1.0;
  if (rpe >= 9) return 1.1;
  if (rpe >= 7.5) return 1.03;
  if (rpe <= 6) return 0.88;
  return 0.95;
}

/**
 * Derives athlete biometric baseline from UserSettings + latest BodyMetric weight snapshot.
 * Normalizes weight to kg and height to cm, using neutral Mifflin-St Jeor daily BMR.
 */
export function resolveAthleteBiometrics(
  settings?: Partial<UserSettings> | null,
  bodyMetrics?: BodyMetric[]
): AthleteBiometrics {
  const preferredUnit: WeightUnit = settings?.preferredUnit === 'lb' ? 'lb' : 'kg';

  const latestMetric = [...(bodyMetrics || [])]
    .filter((m) => m && typeof m.weight === 'number' && Number.isFinite(m.weight) && m.weight > 0)
    .sort(
      (a, b) =>
        (b.date || '').localeCompare(a.date || '') ||
        (b.createdAt || '').localeCompare(a.createdAt || '')
    )[0];

  let weightKg = 70;
  if (latestMetric) {
    weightKg = convertWeight(latestMetric.weight, latestMetric.unit || preferredUnit, 'kg', 2);
  } else if (
    typeof settings?.weight === 'number' &&
    Number.isFinite(settings.weight) &&
    settings.weight > 0
  ) {
    weightKg = convertWeight(settings.weight, preferredUnit, 'kg', 2);
  }
  weightKg = clamp(weightKg, 30, 260);

  const rawHeight = settings?.height;
  const heightCm =
    typeof rawHeight === 'number' && Number.isFinite(rawHeight) && rawHeight > 0
      ? clamp(rawHeight, 100, 250)
      : 175;

  const rawAge = settings?.age;
  const age =
    typeof rawAge === 'number' && Number.isFinite(rawAge) && rawAge > 0
      ? clamp(rawAge, 12, 100)
      : 25;

  // Neutral Mifflin-St Jeor offset (-78 = midpoint of +5 and -161 when sex is uncollected)
  const bmr = roundTo(Math.max(850, 10 * weightKg + 6.25 * heightCm - 5 * age - 78), 1);
  const bmrScale = roundTo(clamp(bmr / 1650, 0.72, 1.45), 4);
  const restingKcalPerMin = roundTo(bmr / 1440, 3);

  return {
    weightKg: roundTo(weightKg, 2),
    heightCm: roundTo(heightCm, 1),
    age: Math.round(age),
    bmr,
    bmrScale,
    restingKcalPerMin,
    experienceLevel: settings?.experienceLevel,
    goal: settings?.fitnessGoals?.[0],
  };
}

/**
 * Convenience export matching sports-science naming when computing standalone BMR.
 */
export function estimateAthleteBMR(
  settings?: Partial<UserSettings> | null,
  bodyMetrics?: BodyMetric[]
): number {
  return resolveAthleteBiometrics(settings, bodyMetrics).bmr;
}

const SPECIFIC_ID_PROFILES: Record<string, ExerciseEnergyProfile> = {
  'jump-rope': {
    baseMet: 11.0,
    secondsPerRep: 1.0,
    bodyweightLoadFactor: 0.75,
    epocFactor: 1.05,
    categoryLabel: 'conditioning',
  },
  running: {
    baseMet: 9.8,
    secondsPerRep: 1.0,
    bodyweightLoadFactor: 1.0,
    epocFactor: 1.06,
    categoryLabel: 'conditioning',
  },
  'treadmill-run': {
    baseMet: 9.8,
    secondsPerRep: 1.0,
    bodyweightLoadFactor: 1.0,
    epocFactor: 1.06,
    categoryLabel: 'conditioning',
  },
  'rowing-machine': {
    baseMet: 8.5,
    secondsPerRep: 1.5,
    bodyweightLoadFactor: 0.85,
    epocFactor: 1.06,
    categoryLabel: 'conditioning',
  },
  cycling: {
    baseMet: 7.5,
    secondsPerRep: 1.0,
    bodyweightLoadFactor: 0.7,
    epocFactor: 1.04,
    categoryLabel: 'conditioning',
  },
  walking: {
    baseMet: 3.8,
    secondsPerRep: 1.0,
    bodyweightLoadFactor: 0.65,
    epocFactor: 1.02,
    categoryLabel: 'conditioning',
  },
  'jumping-jacks': {
    baseMet: 8.0,
    secondsPerRep: 1.5,
    bodyweightLoadFactor: 0.78,
    epocFactor: 1.04,
    categoryLabel: 'conditioning',
  },
  'mountain-climbers': {
    baseMet: 8.0,
    secondsPerRep: 1.4,
    bodyweightLoadFactor: 0.7,
    epocFactor: 1.05,
    categoryLabel: 'conditioning',
  },
  'wall-sit': {
    baseMet: 5.0,
    secondsPerRep: 1.0,
    bodyweightLoadFactor: 0.72,
    epocFactor: 1.04,
    categoryLabel: 'core_hold',
  },
  'pull-ups': {
    baseMet: 5.4,
    secondsPerRep: 3.2,
    bodyweightLoadFactor: 0.95,
    epocFactor: 1.09,
    categoryLabel: 'upper_compound',
  },
  'chin-ups': {
    baseMet: 5.4,
    secondsPerRep: 3.2,
    bodyweightLoadFactor: 0.95,
    epocFactor: 1.09,
    categoryLabel: 'upper_compound',
  },
  'chest-dips': {
    baseMet: 5.2,
    secondsPerRep: 3.1,
    bodyweightLoadFactor: 0.9,
    epocFactor: 1.08,
    categoryLabel: 'upper_compound',
  },
  'tricep-dips': {
    baseMet: 5.0,
    secondsPerRep: 3.0,
    bodyweightLoadFactor: 0.9,
    epocFactor: 1.07,
    categoryLabel: 'upper_compound',
  },
  squats: {
    baseMet: 6.0,
    secondsPerRep: 3.4,
    bodyweightLoadFactor: 0.78,
    epocFactor: 1.1,
    categoryLabel: 'heavy_compound',
  },
  'barbell-back-squat': {
    baseMet: 6.2,
    secondsPerRep: 4.2,
    bodyweightLoadFactor: 0.78,
    epocFactor: 1.12,
    categoryLabel: 'heavy_compound',
  },
  'front-squat': {
    baseMet: 6.2,
    secondsPerRep: 4.2,
    bodyweightLoadFactor: 0.78,
    epocFactor: 1.12,
    categoryLabel: 'heavy_compound',
  },
  deadlift: {
    baseMet: 6.4,
    secondsPerRep: 4.3,
    bodyweightLoadFactor: 0.78,
    epocFactor: 1.12,
    categoryLabel: 'heavy_compound',
  },
  'romanian-deadlift': {
    baseMet: 6.0,
    secondsPerRep: 4.1,
    bodyweightLoadFactor: 0.76,
    epocFactor: 1.12,
    categoryLabel: 'heavy_compound',
  },
};

/**
 * Classifies any exercise into sports-science metabolic parameters using
 * catalog metadata + canonical anatomy pattern resolution.
 */
export function resolveExerciseEnergyProfile(
  catalogExercise?: Exercise | null,
  ref?: {
    exerciseId?: string;
    exerciseName?: string;
    muscleGroup?: MuscleGroup;
    trackingMethod?: TrackingMethod;
  }
): ExerciseEnergyProfile {
  const idKey = (catalogExercise?.id || ref?.exerciseId || '').toLowerCase().trim();
  if (idKey && SPECIFIC_ID_PROFILES[idKey]) {
    return SPECIFIC_ID_PROFILES[idKey];
  }

  const name = (catalogExercise?.name || ref?.exerciseName || '').toLowerCase();
  const group = catalogExercise?.muscleGroup || ref?.muscleGroup || 'Full Body';
  const method = catalogExercise?.trackingMethod || ref?.trackingMethod || 'weight_reps';
  const equipment = (catalogExercise?.equipment || '').toLowerCase();

  const anatomy = resolveExerciseAnatomy(
    catalogExercise?.id || ref?.exerciseId,
    catalogExercise?.name || ref?.exerciseName,
    group,
    catalogExercise ? [catalogExercise] : undefined
  );

  // 1. Dynamic Conditioning / Cardio
  if (
    catalogExercise?.type === 'cardio' ||
    group === 'Cardio' ||
    anatomy.movementPattern === 'cardio' ||
    method === 'distance_duration'
  ) {
    if (name.includes('rope')) return SPECIFIC_ID_PROFILES['jump-rope'];
    if (name.includes('run') || name.includes('sprint') || name.includes('jog')) {
      return SPECIFIC_ID_PROFILES.running;
    }
    if (name.includes('row')) return SPECIFIC_ID_PROFILES['rowing-machine'];
    if (name.includes('cycl') || name.includes('bike')) return SPECIFIC_ID_PROFILES.cycling;
    if (name.includes('walk')) return SPECIFIC_ID_PROFILES.walking;
    return {
      baseMet: 8.0,
      secondsPerRep: 1.5,
      bodyweightLoadFactor: 0.78,
      epocFactor: 1.04,
      categoryLabel: 'conditioning',
    };
  }

  // 2. Isometric Core & Timed Holds
  if (
    method === 'duration' ||
    name.includes('plank') ||
    name.includes('hang') ||
    name.includes('hold')
  ) {
    return {
      baseMet: 3.8,
      secondsPerRep: 3.0,
      bodyweightLoadFactor: 0.38,
      epocFactor: 1.03,
      categoryLabel: 'core_hold',
    };
  }

  // 3. Heavy Lower-Body Compounds
  if (
    anatomy.movementPattern === 'squat' ||
    anatomy.movementPattern === 'hinge' ||
    anatomy.movementPattern === 'lunge' ||
    name.includes('squat') ||
    name.includes('deadlift') ||
    name.includes('lunge') ||
    name.includes('thrust') ||
    name.includes('leg press')
  ) {
    const isBodyweightOnly =
      equipment.includes('bodyweight') || method === 'reps';
    return {
      baseMet: 6.0,
      secondsPerRep: isBodyweightOnly ? 2.8 : 4.2,
      bodyweightLoadFactor: 0.78,
      epocFactor: 1.12,
      categoryLabel: 'heavy_compound',
    };
  }

  // 4. Upper-Body Compounds
  if (
    anatomy.movementPattern === 'push' ||
    anatomy.movementPattern === 'pull' ||
    group === 'Chest' ||
    group === 'Back' ||
    group === 'Full Body'
  ) {
    // Distinguish pure cable fly / pec-deck / face-pull isolation moves
    const isUpperIso =
      name.includes('fly') ||
      name.includes('pec deck') ||
      name.includes('face pull') ||
      name.includes('pullover');
    if (!isUpperIso) {
      const bwFactor = name.includes('push-up') || name.includes('push up')
        ? 0.64
        : name.includes('pull-up') || name.includes('chin-up')
          ? 0.95
          : name.includes('dip')
            ? 0.9
            : 0.65;
      return {
        baseMet: 5.0,
        secondsPerRep: method === 'reps' ? 2.4 : 3.2,
        bodyweightLoadFactor: bwFactor,
        epocFactor: 1.06,
        categoryLabel: 'upper_compound',
      };
    }
  }

  // 5. Core dynamic reps & isolation lifts
  const isCoreDynamic = group === 'Core';
  return {
    baseMet: isCoreDynamic ? 4.0 : 3.5,
    secondsPerRep: isCoreDynamic || method === 'reps' ? 1.8 : 2.6,
    bodyweightLoadFactor: isCoreDynamic ? 0.38 : 0.32,
    epocFactor: 1.03,
    categoryLabel: 'isolation',
  };
}

/**
 * Calculates deterministic energy expenditure for a single WorkoutSet.
 * Incomplete sets return 0 calories strictly.
 */
export function calculateSetCalories(
  set: WorkoutSet,
  exerciseMeta: {
    catalogExercise?: Exercise | null;
    exerciseId?: string;
    exerciseName?: string;
    muscleGroup?: MuscleGroup;
    trackingMethod?: TrackingMethod;
  },
  workoutUnit: WeightUnit = 'kg',
  biometrics: AthleteBiometrics
): SetCalorieBreakdown {
  const method: TrackingMethod =
    exerciseMeta.trackingMethod || exerciseMeta.catalogExercise?.trackingMethod || 'weight_reps';

  if (!set || !set.completed) {
    return {
      setId: set?.id || '',
      setNumber: set?.setNumber || 1,
      type: set?.type || 'working',
      completed: false,
      calories: 0,
      caloriesPerRep: null,
      caloriesPerMinute: null,
      activeSeconds: 0,
      method,
    };
  }

  const profile = resolveExerciseEnergyProfile(exerciseMeta.catalogExercise, {
    exerciseId: exerciseMeta.exerciseId,
    exerciseName: exerciseMeta.exerciseName,
    muscleGroup: exerciseMeta.muscleGroup,
    trackingMethod: method,
  });

  const typeMultiplier = SET_TYPE_INTENSITY[set.type] ?? 1.0;
  const rpeFactor = getRpeFactor(set.rpe);
  const intensity = typeMultiplier * rpeFactor * profile.epocFactor;

  let activeSeconds = 0;
  let rawCalories = 0;
  let caloriesPerRep: number | null = null;
  let caloriesPerMinute: number | null = null;

  const reps = typeof set.reps === 'number' && set.reps > 0 ? set.reps : 0;
  const rawWeight = typeof set.weight === 'number' && set.weight > 0 ? set.weight : 0;
  const weightKgLoaded = rawWeight > 0 ? convertWeight(rawWeight, workoutUnit, 'kg', 2) : 0;
  const durationSec = typeof set.duration === 'number' && set.duration > 0 ? set.duration : 0;
  const distanceMeters = typeof set.distance === 'number' && set.distance > 0 ? set.distance : 0;

  if (method === 'weight_reps') {
    if (reps > 0 || durationSec > 0) {
      const effectiveReps = Math.max(1, reps);
      activeSeconds = Math.max(
        durationSec,
        Math.round(effectiveReps * profile.secondsPerRep)
      );
      const metBurn =
        profile.baseMet *
        3.5 *
        biometrics.weightKg /
        200 *
        (activeSeconds / 60) *
        biometrics.bmrScale;
      const workCoeff =
        profile.categoryLabel === 'heavy_compound'
          ? 0.0115
          : profile.categoryLabel === 'upper_compound'
            ? 0.0095
            : 0.0075;
      const mechanicalWork = weightKgLoaded * effectiveReps * workCoeff * biometrics.bmrScale;
      rawCalories = (metBurn + mechanicalWork) * intensity;
    }
  } else if (method === 'reps') {
    if (reps > 0) {
      activeSeconds = Math.max(durationSec, Math.round(reps * profile.secondsPerRep));
      const effectiveMassKg =
        biometrics.weightKg * profile.bodyweightLoadFactor + weightKgLoaded;
      const metBurn =
        profile.baseMet *
        3.5 *
        effectiveMassKg /
        200 *
        (activeSeconds / 60) *
        biometrics.bmrScale;
      const bodyWork = effectiveMassKg * reps * 0.0055 * biometrics.bmrScale;
      rawCalories = (metBurn + bodyWork) * intensity;
    }
  } else if (method === 'duration') {
    if (durationSec > 0) {
      activeSeconds = durationSec;
      const metBurn =
        profile.baseMet *
        3.5 *
        biometrics.weightKg /
        200 *
        (activeSeconds / 60) *
        biometrics.bmrScale;
      rawCalories = metBurn * intensity;
    }
  } else if (method === 'duration_reps') {
    activeSeconds =
      durationSec > 0 ? durationSec : reps > 0 ? Math.round(reps * profile.secondsPerRep) : 0;
    if (activeSeconds > 0) {
      const cadenceRpm = reps > 0 ? reps / (activeSeconds / 60) : 30;
      const densityFactor = reps > 0 ? clamp(cadenceRpm / 30, 0.85, 1.35) : 1.0;
      const metBurn =
        profile.baseMet *
        3.5 *
        biometrics.weightKg /
        200 *
        (activeSeconds / 60) *
        biometrics.bmrScale *
        densityFactor;
      rawCalories = metBurn * intensity;
    }
  } else if (method === 'distance_duration') {
    activeSeconds =
      durationSec > 0 ? durationSec : distanceMeters > 0 ? Math.round(distanceMeters / 2.2) : 0;
    if (activeSeconds > 0) {
      let effectiveMet = profile.baseMet;
      if (distanceMeters > 0) {
        const speedKmh = (distanceMeters / 1000) / (activeSeconds / 3600);
        effectiveMet =
          profile.baseMet >= 9.0
            ? clamp(speedKmh * 1.05, 4.5, 15.5)
            : clamp(profile.baseMet * (speedKmh / 10), profile.baseMet * 0.65, profile.baseMet * 1.45);
      }
      const metBurn =
        effectiveMet *
        3.5 *
        biometrics.weightKg /
        200 *
        (activeSeconds / 60) *
        biometrics.bmrScale;
      rawCalories = metBurn * intensity;
    }
  }

  const calories = rawCalories > 0 ? Math.max(0.1, roundTo(rawCalories, 1)) : 0;
  if (calories > 0 && reps > 0 && method !== 'duration' && method !== 'distance_duration') {
    caloriesPerRep = roundTo(calories / reps, 2);
  }
  if (calories > 0 && activeSeconds > 0) {
    caloriesPerMinute = roundTo(calories / (activeSeconds / 60), 2);
  }

  return {
    setId: set.id,
    setNumber: set.setNumber,
    type: set.type,
    completed: true,
    calories,
    caloriesPerRep,
    caloriesPerMinute,
    activeSeconds,
    method,
  };
}

/**
 * Computes exact additive per-exercise energy breakdown from completed sets.
 */
export function calculateExerciseCalories(
  workoutExercise: WorkoutExercise,
  catalogExercise: Exercise | null | undefined,
  workoutUnit: WeightUnit = 'kg',
  biometrics: AthleteBiometrics
): ExerciseCalorieBreakdown {
  const sets = (workoutExercise.sets || []).map((s) =>
    calculateSetCalories(
      s,
      {
        catalogExercise,
        exerciseId: workoutExercise.exerciseId,
        exerciseName: workoutExercise.exerciseName,
        muscleGroup: workoutExercise.muscleGroup,
        trackingMethod: workoutExercise.trackingMethod,
      },
      workoutUnit,
      biometrics
    )
  );

  const completed = (workoutExercise.sets || []).filter((s) => s && s.completed);
  const completedSets = completed.length;
  const totalReps = completed.reduce((sum, s) => sum + (s.reps && s.reps > 0 ? s.reps : 0), 0);
  const totalDurationSeconds = sets.reduce((sum, s) => sum + (s.completed ? s.activeSeconds : 0), 0);
  const totalDistanceMeters = roundTo(
    completed.reduce((sum, s) => sum + (s.distance && s.distance > 0 ? s.distance : 0), 0),
    1
  );
  const totalVolume = roundTo(
    completed.reduce(
      (sum, s) => sum + ((s.weight || 0) > 0 && (s.reps || 0) > 0 ? s.weight! * s.reps! : 0),
      0
    ),
    1
  );

  const totalCalories = sumTenths(sets.map((s) => s.calories));
  const avgCaloriesPerSet = completedSets > 0 ? roundTo(totalCalories / completedSets, 2) : 0;
  const avgCaloriesPerRep =
    totalReps > 0 && workoutExercise.trackingMethod !== 'duration' && workoutExercise.trackingMethod !== 'distance_duration'
      ? roundTo(totalCalories / totalReps, 2)
      : null;
  const avgCaloriesPerMinute =
    totalDurationSeconds > 0 ? roundTo(totalCalories / (totalDurationSeconds / 60), 2) : null;

  return {
    workoutExerciseId: workoutExercise.id,
    exerciseId: workoutExercise.exerciseId,
    exerciseName: workoutExercise.exerciseName,
    muscleGroup: workoutExercise.muscleGroup,
    method: workoutExercise.trackingMethod,
    completedSets,
    totalReps,
    totalDurationSeconds,
    totalDistanceMeters,
    totalVolume,
    totalCalories,
    avgCaloriesPerSet,
    avgCaloriesPerRep,
    avgCaloriesPerMinute,
    sets,
  };
}

/**
 * Computes complete per-workout biometric calorie breakdown.
 * Invariant: `workout.totalCalories === sum(exercises.totalCalories)` with zero drift.
 */
export function calculateWorkoutCalories(
  workout: Workout | null | undefined,
  exercisesCatalog?: Exercise[],
  settings?: Partial<UserSettings> | null,
  bodyMetrics?: BodyMetric[]
): WorkoutCalorieBreakdown {
  const biometrics = resolveAthleteBiometrics(settings, bodyMetrics);
  if (!workout || workout.status === 'cancelled') {
    return {
      workoutId: workout?.id || '',
      workoutName: workout?.name || 'Session',
      date: workout?.date || '',
      totalCalories: 0,
      activeSeconds: 0,
      completedSets: 0,
      totalReps: 0,
      exercises: [],
      byMuscleGroup: [],
      biometrics,
    };
  }

  const catalogMap = new Map((exercisesCatalog || []).map((e) => [e.id, e]));
  const workoutUnit: WeightUnit = workout.unit || 'kg';

  const exerciseBreakdowns = (workout.exercises || [])
    .filter(Boolean)
    .map((ex) =>
      calculateExerciseCalories(ex, catalogMap.get(ex.exerciseId), workoutUnit, biometrics)
    );

  const totalCalories = sumTenths(exerciseBreakdowns.map((e) => e.totalCalories));
  const activeSeconds = exerciseBreakdowns.reduce((sum, e) => sum + e.totalDurationSeconds, 0);
  const completedSets = exerciseBreakdowns.reduce((sum, e) => sum + e.completedSets, 0);
  const totalReps = exerciseBreakdowns.reduce((sum, e) => sum + e.totalReps, 0);

  const muscleMap = new Map<MuscleGroup, number[]>();
  for (const ex of exerciseBreakdowns) {
    if (ex.totalCalories <= 0) continue;
    const list = muscleMap.get(ex.muscleGroup) || [];
    list.push(ex.totalCalories);
    muscleMap.set(ex.muscleGroup, list);
  }

  const byMuscleGroup = Array.from(muscleMap.entries())
    .map(([muscleGroup, cals]) => {
      const calories = sumTenths(cals);
      return {
        muscleGroup,
        calories,
        sharePercent: totalCalories > 0 ? Math.round((calories / totalCalories) * 100) : 0,
      };
    })
    .sort((a, b) => b.calories - a.calories);

  return {
    workoutId: workout.id,
    workoutName: workout.name,
    date: workout.date,
    totalCalories,
    activeSeconds,
    completedSets,
    totalReps,
    exercises: exerciseBreakdowns,
    byMuscleGroup,
    biometrics,
  };
}
