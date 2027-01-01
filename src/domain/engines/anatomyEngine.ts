import {
  AnatomicalMuscle,
  BodyMetric,
  Exercise,
  ExerciseAnatomyMapping,
  MuscleActivationLevel,
  MuscleIntensity,
  MusclePeriodStatus,
  UserSettings,
  WeightUnit,
  Workout,
  WorkoutAnatomySummary,
} from '../models/workout';
import {
  convertWeight,
  getSetStimulusMultiplier,
  roundTo,
} from '../calculations/unitsAndMetrics';
import { calculateWorkoutCalories } from './calorieEngine';
import { diffDateKeysDays, getTodayDateString } from '../../utils/formatters';

export interface MuscleMetadata {
  id: AnatomicalMuscle;
  label: string;
  view: 'front' | 'back';
  latinName: string;
  region: 'upper' | 'lower' | 'core';
}

export const ANATOMICAL_MUSCLES: Record<AnatomicalMuscle, MuscleMetadata> = {
  chest: { id: 'chest', label: 'Chest', view: 'front', latinName: 'Pectoralis Major', region: 'upper' },
  front_delts: { id: 'front_delts', label: 'Front Delts', view: 'front', latinName: 'Anterior Deltoid', region: 'upper' },
  biceps: { id: 'biceps', label: 'Biceps', view: 'front', latinName: 'Biceps Brachii', region: 'upper' },
  forearms: { id: 'forearms', label: 'Forearms', view: 'front', latinName: 'Brachioradialis', region: 'upper' },
  abs: { id: 'abs', label: 'Core / Abs', view: 'front', latinName: 'Rectus Abdominis', region: 'core' },
  obliques: { id: 'obliques', label: 'Obliques', view: 'front', latinName: 'External Obliques', region: 'core' },
  quads: { id: 'quads', label: 'Quadriceps', view: 'front', latinName: 'Quadriceps Femoris', region: 'lower' },
  calves_front: { id: 'calves_front', label: 'Calves (Tibialis)', view: 'front', latinName: 'Tibialis Anterior', region: 'lower' },
  traps: { id: 'traps', label: 'Trapezius', view: 'back', latinName: 'Trapezius', region: 'upper' },
  rear_delts: { id: 'rear_delts', label: 'Rear Delts', view: 'back', latinName: 'Posterior Deltoid', region: 'upper' },
  lats: { id: 'lats', label: 'Lats', view: 'back', latinName: 'Latissimus Dorsi', region: 'upper' },
  triceps: { id: 'triceps', label: 'Triceps', view: 'back', latinName: 'Triceps Brachii', region: 'upper' },
  lower_back: { id: 'lower_back', label: 'Lower Back', view: 'back', latinName: 'Erector Spinae', region: 'core' },
  glutes: { id: 'glutes', label: 'Glutes', view: 'back', latinName: 'Gluteus Maximus', region: 'lower' },
  hamstrings: { id: 'hamstrings', label: 'Hamstrings', view: 'back', latinName: 'Biceps Femoris', region: 'lower' },
  calves_back: { id: 'calves_back', label: 'Calves (Gastrocnemius)', view: 'back', latinName: 'Gastrocnemius / Soleus', region: 'lower' },
};

const EXERCISE_ANATOMY_MAP: Record<string, ExerciseAnatomyMapping> = {
  'normal-push-ups': { primaryMuscles: ['chest', 'triceps', 'front_delts'], secondaryMuscles: ['abs', 'obliques'], movementPattern: 'push' },
  'wide-push-ups': { primaryMuscles: ['chest', 'front_delts'], secondaryMuscles: ['triceps', 'abs'], movementPattern: 'push' },
  'diamond-push-ups': { primaryMuscles: ['triceps', 'chest'], secondaryMuscles: ['front_delts', 'abs'], movementPattern: 'push' },
  'incline-push-ups': { primaryMuscles: ['chest', 'front_delts', 'triceps'], secondaryMuscles: ['abs'], movementPattern: 'push' },
  'decline-push-ups': { primaryMuscles: ['front_delts', 'chest', 'triceps'], secondaryMuscles: ['traps', 'abs'], movementPattern: 'push' },
  'bench-press': { primaryMuscles: ['chest', 'triceps', 'front_delts'], secondaryMuscles: ['lats', 'abs'], movementPattern: 'push' },
  'dumbbell-press': { primaryMuscles: ['chest', 'triceps', 'front_delts'], secondaryMuscles: ['abs'], movementPattern: 'push' },
  'pull-ups': { primaryMuscles: ['lats', 'biceps', 'traps'], secondaryMuscles: ['rear_delts', 'forearms', 'abs'], movementPattern: 'pull' },
  'incline-pull-ups': { primaryMuscles: ['lats', 'traps', 'rear_delts'], secondaryMuscles: ['biceps', 'forearms'], movementPattern: 'pull' },
  'assisted-pull-ups': { primaryMuscles: ['lats', 'biceps', 'traps'], secondaryMuscles: ['rear_delts', 'forearms'], movementPattern: 'pull' },
  'dumbbell-rows': { primaryMuscles: ['lats', 'traps', 'rear_delts'], secondaryMuscles: ['biceps', 'lower_back', 'forearms'], movementPattern: 'pull' },
  'lat-pulldown': { primaryMuscles: ['lats', 'traps'], secondaryMuscles: ['biceps', 'rear_delts'], movementPattern: 'pull' },
  'deadlift': { primaryMuscles: ['glutes', 'hamstrings', 'lower_back'], secondaryMuscles: ['traps', 'lats', 'forearms', 'quads', 'abs'], movementPattern: 'hinge' },
  'romanian-deadlift': { primaryMuscles: ['hamstrings', 'glutes', 'lower_back'], secondaryMuscles: ['traps', 'forearms'], movementPattern: 'hinge' },
  'squats': { primaryMuscles: ['quads', 'glutes'], secondaryMuscles: ['hamstrings', 'calves_front', 'abs'], movementPattern: 'squat' },
  'wall-sit': { primaryMuscles: ['quads', 'glutes'], secondaryMuscles: ['calves_front', 'calves_back', 'abs'], movementPattern: 'isolation' },
  'lunges': { primaryMuscles: ['quads', 'glutes'], secondaryMuscles: ['hamstrings', 'calves_front', 'calves_back'], movementPattern: 'lunge' },
  'bulgarian-split-squats': { primaryMuscles: ['quads', 'glutes'], secondaryMuscles: ['hamstrings', 'calves_back'], movementPattern: 'lunge' },
  'butterfly-legs': { primaryMuscles: ['glutes', 'hamstrings'], secondaryMuscles: ['quads', 'abs'], movementPattern: 'isolation' },
  'calf-raises': { primaryMuscles: ['calves_back', 'calves_front'], secondaryMuscles: ['quads'], movementPattern: 'isolation' },
  'bicep-curls': { primaryMuscles: ['biceps'], secondaryMuscles: ['forearms'], movementPattern: 'isolation' },
  'hammer-curl': { primaryMuscles: ['biceps', 'forearms'], secondaryMuscles: [], movementPattern: 'isolation' },
  'concentration-curl': { primaryMuscles: ['biceps'], secondaryMuscles: ['forearms'], movementPattern: 'isolation' },
  'tricep-dips': { primaryMuscles: ['triceps'], secondaryMuscles: ['chest', 'front_delts'], movementPattern: 'push' },
  'overhead-extension': { primaryMuscles: ['triceps'], secondaryMuscles: ['forearms'], movementPattern: 'isolation' },
  'tricep-pushdown': { primaryMuscles: ['triceps'], secondaryMuscles: ['forearms'], movementPattern: 'isolation' },
  'shoulder-movement': { primaryMuscles: ['front_delts', 'rear_delts', 'traps'], secondaryMuscles: ['triceps', 'abs'], movementPattern: 'push' },
  'shoulder-press': { primaryMuscles: ['front_delts', 'traps'], secondaryMuscles: ['triceps', 'abs'], movementPattern: 'push' },
  'lateral-raise': { primaryMuscles: ['front_delts', 'traps'], secondaryMuscles: ['rear_delts'], movementPattern: 'isolation' },
  'front-raise': { primaryMuscles: ['front_delts'], secondaryMuscles: ['chest', 'traps'], movementPattern: 'isolation' },
  'arnold-press': { primaryMuscles: ['front_delts', 'traps'], secondaryMuscles: ['triceps', 'rear_delts'], movementPattern: 'push' },
  'normal-plank': { primaryMuscles: ['abs', 'obliques'], secondaryMuscles: ['front_delts', 'lower_back', 'glutes'], movementPattern: 'isolation' },
  'left-side-plank': { primaryMuscles: ['obliques', 'abs'], secondaryMuscles: ['glutes', 'front_delts'], movementPattern: 'isolation' },
  'right-side-plank': { primaryMuscles: ['obliques', 'abs'], secondaryMuscles: ['glutes', 'front_delts'], movementPattern: 'isolation' },
  'push-up-plank': { primaryMuscles: ['abs', 'front_delts'], secondaryMuscles: ['chest', 'triceps', 'obliques'], movementPattern: 'isolation' },
  'abdominal-crunches': { primaryMuscles: ['abs'], secondaryMuscles: ['obliques'], movementPattern: 'isolation' },
  'ankle-touches': { primaryMuscles: ['obliques', 'abs'], secondaryMuscles: [], movementPattern: 'isolation' },
  'bicycle-crunches': { primaryMuscles: ['abs', 'obliques'], secondaryMuscles: ['quads'], movementPattern: 'isolation' },
  'leg-raises': { primaryMuscles: ['abs'], secondaryMuscles: ['quads', 'obliques'], movementPattern: 'isolation' },
  'russian-twists': { primaryMuscles: ['obliques', 'abs'], secondaryMuscles: ['lower_back'], movementPattern: 'isolation' },
  'jumping-jacks': { primaryMuscles: ['calves_back', 'calves_front', 'quads'], secondaryMuscles: ['front_delts', 'glutes'], movementPattern: 'cardio' },
  'jump-rope': { primaryMuscles: ['calves_back', 'calves_front'], secondaryMuscles: ['quads', 'forearms', 'abs'], movementPattern: 'cardio' },
  'running': { primaryMuscles: ['quads', 'hamstrings', 'calves_back'], secondaryMuscles: ['glutes', 'abs'], movementPattern: 'cardio' },
  'walking': { primaryMuscles: ['calves_back', 'quads'], secondaryMuscles: ['hamstrings', 'glutes'], movementPattern: 'cardio' },
  'cycling': { primaryMuscles: ['quads', 'glutes'], secondaryMuscles: ['calves_back', 'hamstrings'], movementPattern: 'cardio' },
  'incline-dumbbell-press': { primaryMuscles: ['chest', 'front_delts'], secondaryMuscles: ['triceps', 'abs'], movementPattern: 'push' },
  'incline-bench-press': { primaryMuscles: ['chest', 'front_delts'], secondaryMuscles: ['triceps', 'abs'], movementPattern: 'push' },
  'cable-fly': { primaryMuscles: ['chest'], secondaryMuscles: ['front_delts'], movementPattern: 'isolation' },
  'pec-deck': { primaryMuscles: ['chest'], secondaryMuscles: ['front_delts'], movementPattern: 'isolation' },
  'chest-dips': { primaryMuscles: ['chest', 'triceps'], secondaryMuscles: ['front_delts'], movementPattern: 'push' },
  'barbell-row': { primaryMuscles: ['lats', 'traps', 'rear_delts'], secondaryMuscles: ['biceps', 'lower_back', 'forearms'], movementPattern: 'pull' },
  'seated-cable-row': { primaryMuscles: ['lats', 'traps', 'rear_delts'], secondaryMuscles: ['biceps', 'forearms'], movementPattern: 'pull' },
  'face-pulls': { primaryMuscles: ['rear_delts', 'traps'], secondaryMuscles: ['forearms'], movementPattern: 'pull' },
  'back-extension': { primaryMuscles: ['lower_back', 'glutes'], secondaryMuscles: ['hamstrings'], movementPattern: 'hinge' },
  'chin-ups': { primaryMuscles: ['lats', 'biceps'], secondaryMuscles: ['traps', 'rear_delts', 'forearms', 'abs'], movementPattern: 'pull' },
  'overhead-press': { primaryMuscles: ['front_delts', 'traps'], secondaryMuscles: ['triceps', 'abs'], movementPattern: 'push' },
  'rear-delt-fly': { primaryMuscles: ['rear_delts', 'traps'], secondaryMuscles: ['lats'], movementPattern: 'isolation' },
  'upright-row': { primaryMuscles: ['traps', 'front_delts'], secondaryMuscles: ['biceps', 'rear_delts'], movementPattern: 'pull' },
  'barbell-back-squat': { primaryMuscles: ['quads', 'glutes'], secondaryMuscles: ['hamstrings', 'lower_back', 'abs'], movementPattern: 'squat' },
  'front-squat': { primaryMuscles: ['quads', 'abs'], secondaryMuscles: ['glutes', 'traps', 'lower_back'], movementPattern: 'squat' },
  'goblet-squat': { primaryMuscles: ['quads', 'glutes'], secondaryMuscles: ['abs', 'hamstrings'], movementPattern: 'squat' },
  'leg-press': { primaryMuscles: ['quads', 'glutes'], secondaryMuscles: ['hamstrings', 'calves_back'], movementPattern: 'squat' },
  'walking-lunges': { primaryMuscles: ['quads', 'glutes'], secondaryMuscles: ['hamstrings', 'calves_back'], movementPattern: 'lunge' },
  'leg-extension': { primaryMuscles: ['quads'], secondaryMuscles: [], movementPattern: 'isolation' },
  'leg-curl': { primaryMuscles: ['hamstrings'], secondaryMuscles: ['glutes', 'calves_back'], movementPattern: 'isolation' },
  'seated-calf-raise': { primaryMuscles: ['calves_back'], secondaryMuscles: ['calves_front'], movementPattern: 'isolation' },
  'hip-thrust': { primaryMuscles: ['glutes', 'hamstrings'], secondaryMuscles: ['quads', 'abs'], movementPattern: 'hinge' },
  'barbell-curl': { primaryMuscles: ['biceps'], secondaryMuscles: ['forearms'], movementPattern: 'isolation' },
  'incline-dumbbell-curl': { primaryMuscles: ['biceps'], secondaryMuscles: ['forearms'], movementPattern: 'isolation' },
  'preacher-curl': { primaryMuscles: ['biceps'], secondaryMuscles: ['forearms'], movementPattern: 'isolation' },
  'tricep-rope-pushdown': { primaryMuscles: ['triceps'], secondaryMuscles: ['forearms'], movementPattern: 'isolation' },
  'skull-crushers': { primaryMuscles: ['triceps'], secondaryMuscles: ['forearms', 'front_delts'], movementPattern: 'isolation' },
  'close-grip-bench-press': { primaryMuscles: ['triceps', 'chest'], secondaryMuscles: ['front_delts'], movementPattern: 'push' },
  'hanging-leg-raise': { primaryMuscles: ['abs', 'obliques'], secondaryMuscles: ['forearms', 'quads'], movementPattern: 'isolation' },
  'cable-crunch': { primaryMuscles: ['abs'], secondaryMuscles: ['obliques'], movementPattern: 'isolation' },
  'ab-wheel-rollout': { primaryMuscles: ['abs', 'obliques'], secondaryMuscles: ['lats', 'lower_back', 'front_delts'], movementPattern: 'isolation' },
  'treadmill-run': { primaryMuscles: ['quads', 'hamstrings', 'calves_back'], secondaryMuscles: ['glutes', 'abs'], movementPattern: 'cardio' },
  'rowing-machine': { primaryMuscles: ['lats', 'quads', 'traps'], secondaryMuscles: ['biceps', 'hamstrings', 'lower_back', 'abs'], movementPattern: 'cardio' },
};

export function resolveExerciseAnatomy(
  exerciseId?: string,
  exerciseName?: string,
  muscleGroup?: string,
  catalog?: Exercise[]
): ExerciseAnatomyMapping {
  // 1. Authoritative explicit mapping from Exercise catalog (custom or edited exercises)
  if (exerciseId && catalog?.length) {
    const match = catalog.find((e) => e.id === exerciseId);
    if (match?.primaryMuscles?.length) {
      return {
        primaryMuscles: match.primaryMuscles,
        secondaryMuscles: match.secondaryMuscles || [],
        movementPattern: match.movementPattern,
      };
    }
  }

  // 2. Canonical ID lookup
  const idKey = (exerciseId || '').toLowerCase().trim();
  if (idKey && EXERCISE_ANATOMY_MAP[idKey]) {
    return EXERCISE_ANATOMY_MAP[idKey];
  }

  // 3. Name keyword heuristics
  const nameKey = (exerciseName || '').toLowerCase();
  if (nameKey.includes('push') || nameKey.includes('press') || nameKey.includes('chest')) {
    return { primaryMuscles: ['chest', 'triceps', 'front_delts'], secondaryMuscles: ['abs'], movementPattern: 'push' };
  }
  if (nameKey.includes('pull') || nameKey.includes('row') || nameKey.includes('lat')) {
    return { primaryMuscles: ['lats', 'traps'], secondaryMuscles: ['biceps', 'rear_delts'], movementPattern: 'pull' };
  }
  if (nameKey.includes('squat') || nameKey.includes('leg') || nameKey.includes('lunge')) {
    return { primaryMuscles: ['quads', 'glutes'], secondaryMuscles: ['hamstrings', 'calves_back'], movementPattern: 'squat' };
  }
  if (nameKey.includes('curl') || nameKey.includes('bicep')) {
    return { primaryMuscles: ['biceps'], secondaryMuscles: ['forearms'], movementPattern: 'isolation' };
  }
  if (nameKey.includes('tricep') || nameKey.includes('dip')) {
    return { primaryMuscles: ['triceps'], secondaryMuscles: ['chest', 'front_delts'], movementPattern: 'push' };
  }
  if (nameKey.includes('plank') || nameKey.includes('crunch') || nameKey.includes('abs') || nameKey.includes('core')) {
    return { primaryMuscles: ['abs', 'obliques'], secondaryMuscles: ['lower_back'], movementPattern: 'isolation' };
  }
  if (nameKey.includes('shoulder') || nameKey.includes('delt') || nameKey.includes('raise')) {
    return { primaryMuscles: ['front_delts', 'rear_delts', 'traps'], secondaryMuscles: ['triceps'], movementPattern: 'push' };
  }
  if (nameKey.includes('deadlift') || nameKey.includes('rdl')) {
    return { primaryMuscles: ['hamstrings', 'glutes', 'lower_back'], secondaryMuscles: ['traps', 'lats'], movementPattern: 'hinge' };
  }
  if (nameKey.includes('run') || nameKey.includes('jump') || nameKey.includes('walk') || nameKey.includes('cycle')) {
    return { primaryMuscles: ['quads', 'calves_front', 'calves_back'], secondaryMuscles: ['glutes'], movementPattern: 'cardio' };
  }

  // 4. MuscleGroup fallback
  switch ((muscleGroup || '').toLowerCase()) {
    case 'chest':
      return { primaryMuscles: ['chest'], secondaryMuscles: ['triceps', 'front_delts'] };
    case 'back':
      return { primaryMuscles: ['lats', 'traps'], secondaryMuscles: ['biceps', 'rear_delts'] };
    case 'shoulders':
      return { primaryMuscles: ['front_delts', 'rear_delts'], secondaryMuscles: ['traps', 'triceps'] };
    case 'biceps':
      return { primaryMuscles: ['biceps'], secondaryMuscles: ['forearms'] };
    case 'triceps':
      return { primaryMuscles: ['triceps'], secondaryMuscles: ['front_delts'] };
    case 'legs':
      return { primaryMuscles: ['quads', 'glutes'], secondaryMuscles: ['hamstrings', 'calves_back'] };
    case 'core':
      return { primaryMuscles: ['abs', 'obliques'], secondaryMuscles: ['lower_back'] };
    case 'cardio':
      return { primaryMuscles: ['quads', 'calves_back'], secondaryMuscles: ['glutes', 'abs'] };
    default:
      return { primaryMuscles: ['chest', 'quads', 'abs'], secondaryMuscles: ['lats', 'glutes'] };
  }
}

export function calculateWorkoutAnatomy(
  workout: Workout | null | undefined,
  options?: {
    catalog?: Exercise[];
    athleteWeightKg?: number;
    targetUnit?: WeightUnit;
    settings?: Partial<UserSettings> | null;
    bodyMetrics?: BodyMetric[];
  }
): WorkoutAnatomySummary {
  const targetUnit = options?.targetUnit ?? workout?.unit ?? 'kg';
  const fromUnit = workout?.unit ?? 'kg';

  const rawScores = {} as Record<AnatomicalMuscle, number>;
  const setsCountMap = {} as Record<AnatomicalMuscle, number>;
  const volumeLoadMap = {} as Record<AnatomicalMuscle, number>;

  (Object.keys(ANATOMICAL_MUSCLES) as AnatomicalMuscle[]).forEach((m) => {
    rawScores[m] = 0;
    setsCountMap[m] = 0;
    volumeLoadMap[m] = 0;
  });

  const primaryMusclesSet = new Set<AnatomicalMuscle>();
  const secondaryMusclesSet = new Set<AnatomicalMuscle>();

  (workout?.exercises || []).filter(Boolean).forEach((ex) => {
    const mapping = resolveExerciseAnatomy(
      ex.exerciseId,
      ex.exerciseName,
      ex.muscleGroup,
      options?.catalog
    );
    const sets = Array.isArray(ex.sets) ? ex.sets : [];
    const completedSets = sets.filter((s) => s && s.completed);
    const effectiveSets = completedSets.length > 0 ? completedSets : sets;

    let stimulusUnits = 0;
    let exVolume = 0;

    if (effectiveSets.length === 0) {
      stimulusUnits = 1;
    } else {
      for (const s of effectiveSets) {
        stimulusUnits += getSetStimulusMultiplier(s.type);
        if (s.completed && s.weight && s.reps) {
          exVolume += convertWeight(s.weight, fromUnit, targetUnit, 2) * s.reps;
        }
      }
    }

    const activeCount = Math.max(1, completedSets.length || effectiveSets.length);

    mapping.primaryMuscles.forEach((m) => {
      primaryMusclesSet.add(m);
      rawScores[m] += stimulusUnits * 1.0;
      setsCountMap[m] += activeCount;
      volumeLoadMap[m] += exVolume;
    });

    mapping.secondaryMuscles.forEach((m) => {
      secondaryMusclesSet.add(m);
      rawScores[m] += stimulusUnits * 0.45;
      setsCountMap[m] += Math.ceil(activeCount * 0.5);
      volumeLoadMap[m] += exVolume * 0.45;
    });
  });

  const maxScore = Math.max(...Object.values(rawScores), 0);
  const activationMap = {} as Record<AnatomicalMuscle, MuscleActivationLevel>;
  const topMuscles: MuscleActivationLevel[] = [];
  let frontActivationCount = 0;
  let backActivationCount = 0;

  (Object.keys(ANATOMICAL_MUSCLES) as AnatomicalMuscle[]).forEach((muscleKey) => {
    const meta = ANATOMICAL_MUSCLES[muscleKey];
    const raw = rawScores[muscleKey];
    const normalized = maxScore > 0 ? Math.round((raw / maxScore) * 100) : 0;
    const isPrimary = primaryMusclesSet.has(muscleKey);

    let level: MuscleIntensity = 'low';
    if (normalized >= 60) level = 'high';
    else if (normalized >= 25) level = 'medium';

    const activation: MuscleActivationLevel = {
      muscle: muscleKey,
      label: meta.label,
      view: meta.view,
      level,
      score: normalized,
      setsCount: setsCountMap[muscleKey],
      volumeLoad: roundTo(volumeLoadMap[muscleKey], 1),
      isPrimary,
    };

    activationMap[muscleKey] = activation;

    if (normalized > 0) {
      topMuscles.push(activation);
      if (meta.view === 'front') frontActivationCount++;
      else backActivationCount++;
    }
  });

  topMuscles.sort((a, b) => b.score - a.score);

  const calorieSummary = calculateWorkoutCalories(
    workout,
    options?.catalog,
    options?.settings ??
      (typeof options?.athleteWeightKg === 'number'
        ? { weight: options.athleteWeightKg, preferredUnit: 'kg' }
        : undefined),
    options?.bodyMetrics
  );
  const estimatedCalories = calorieSummary.totalCalories;

  const top3 = topMuscles.slice(0, 3).map((m) => m.label);
  const sessionInsight =
    top3.length > 0
      ? `Primary stimulus delivered to ${top3.join(' • ')}.`
      : 'No muscular activation recorded yet for this session.';

  return {
    primaryMuscles: Array.from(primaryMusclesSet),
    secondaryMuscles: Array.from(secondaryMusclesSet).filter((m) => !primaryMusclesSet.has(m)),
    activationMap,
    topMuscles,
    frontActivationCount,
    backActivationCount,
    totalVolume: roundTo(
      convertWeight(workout?.totalVolume || 0, fromUnit, targetUnit, 1),
      1
    ),
    estimatedCalories,
    sessionInsight,
  };
}

/**
 * Computes weekly/period muscle volume, frequency, last-trained recency, and readiness score (0-100)
 * across workout history so Dashboard and Anatomy views share deterministic fatigue telemetry.
 */
export function calculatePeriodAnatomy(
  workouts: Workout[],
  options?: {
    catalog?: Exercise[];
    referenceDate?: string;
    windowDays?: number;
    targetUnit?: WeightUnit;
  }
): Record<AnatomicalMuscle, MusclePeriodStatus> {
  const referenceDate = options?.referenceDate || getTodayDateString();
  const windowDays = options?.windowDays ?? 7;
  const targetUnit = options?.targetUnit ?? 'kg';

  const result = {} as Record<AnatomicalMuscle, MusclePeriodStatus>;
  const lastDateByMuscle = new Map<AnatomicalMuscle, string>();
  const weeklySetsByMuscle = new Map<AnatomicalMuscle, number>();
  const weeklyVolByMuscle = new Map<AnatomicalMuscle, number>();
  const sessionsByMuscle = new Map<AnatomicalMuscle, Set<string>>();

  (Object.keys(ANATOMICAL_MUSCLES) as AnatomicalMuscle[]).forEach((m) => {
    weeklySetsByMuscle.set(m, 0);
    weeklyVolByMuscle.set(m, 0);
    sessionsByMuscle.set(m, new Set());
  });

  const validWorkouts = (workouts || []).filter((w) => w && w.status !== 'cancelled');

  for (const w of validWorkouts) {
    const ageDays = diffDateKeysDays(w.date, referenceDate);
    if (ageDays < 0) continue; // Ignore future dates

    const summary = calculateWorkoutAnatomy(w, {
      catalog: options?.catalog,
      targetUnit,
    });

    (Object.keys(ANATOMICAL_MUSCLES) as AnatomicalMuscle[]).forEach((m) => {
      const level = summary.activationMap[m];
      if (!level || level.score === 0) return;

      const prevLast = lastDateByMuscle.get(m);
      if (!prevLast || w.date > prevLast) {
        lastDateByMuscle.set(m, w.date);
      }

      if (ageDays < windowDays) {
        weeklySetsByMuscle.set(m, (weeklySetsByMuscle.get(m) || 0) + level.setsCount);
        weeklyVolByMuscle.set(m, (weeklyVolByMuscle.get(m) || 0) + level.volumeLoad);
        sessionsByMuscle.get(m)!.add(w.id);
      }
    });
  }

  (Object.keys(ANATOMICAL_MUSCLES) as AnatomicalMuscle[]).forEach((m) => {
    const meta = ANATOMICAL_MUSCLES[m];
    const lastDate = lastDateByMuscle.get(m) || null;
    const daysSince = lastDate ? diffDateKeysDays(lastDate, referenceDate) : null;
    const weeklySets = weeklySetsByMuscle.get(m) || 0;

    // Physiological recovery heuristic (~48–72h for heavily loaded muscle groups)
    let readinessScore = 100;
    let fatigueLevel: 'fresh' | 'recovering' | 'fatigued' = 'fresh';

    if (daysSince === 0) {
      readinessScore = 30;
      fatigueLevel = 'fatigued';
    } else if (daysSince === 1) {
      readinessScore = weeklySets >= 10 ? 52 : 65;
      fatigueLevel = 'recovering';
    } else if (daysSince === 2) {
      readinessScore = 85;
      fatigueLevel = 'fresh';
    }

    result[m] = {
      muscle: m,
      label: meta.label,
      view: meta.view,
      weeklySets,
      weeklyVolume: roundTo(weeklyVolByMuscle.get(m) || 0, 1),
      frequencySessions: sessionsByMuscle.get(m)?.size || 0,
      lastTrainedDate: lastDate,
      daysSinceLastTrained: daysSince,
      fatigueLevel,
      readinessScore,
    };
  });

  return result;
}
