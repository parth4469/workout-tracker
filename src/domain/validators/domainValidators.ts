import {
  ActivityRecord,
  BodyMetric,
  CalendarDayRecord,
  Exercise,
  PersonalRecord,
  PlannedWorkout,
  TrainingProgram,
  UserSettings,
  WeeklySchedule,
  Workout,
  WorkoutExercise,
  WorkoutSet,
  WorkoutTemplate,
} from '../models/workout';
import {
  ImportValidationResult,
  KINETIC_SCHEMA_VERSION,
  KineticPersistedSnapshot,
} from '../models/storage';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidDateKey(value: unknown): value is string {
  if (typeof value !== 'string' || !ISO_DATE_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

export function sanitizeWorkoutSet(raw: Partial<WorkoutSet>, index: number): WorkoutSet {
  const safeNum = (val: unknown, min: number, max: number): number | undefined => {
    if (typeof val !== 'number' || !Number.isFinite(val)) return undefined;
    return Math.min(max, Math.max(min, val));
  };

  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id : `set-${index + 1}`,
    setNumber: typeof raw.setNumber === 'number' && raw.setNumber > 0 ? Math.floor(raw.setNumber) : index + 1,
    type:
      raw.type === 'warmup' ||
      raw.type === 'working' ||
      raw.type === 'dropset' ||
      raw.type === 'failure'
        ? raw.type
        : 'working',
    weight: safeNum(raw.weight, 0, 2000),
    reps: safeNum(raw.reps, 0, 2000),
    duration: safeNum(raw.duration, 0, 86400),
    distance: safeNum(raw.distance, 0, 500000),
    rpe: safeNum(raw.rpe, 1, 10),
    completed: Boolean(raw.completed),
    completedAt: typeof raw.completedAt === 'string' ? raw.completedAt : undefined,
    restDuration: safeNum(raw.restDuration, 0, 3600),
    notes: typeof raw.notes === 'string' ? raw.notes : undefined,
    isPR: Boolean(raw.isPR),
    prBadges: Array.isArray(raw.prBadges) ? raw.prBadges.filter((b): b is string => typeof b === 'string') : undefined,
  };
}

export function sanitizeWorkoutExercise(raw: Partial<WorkoutExercise>, index: number): WorkoutExercise {
  const sets = Array.isArray(raw.sets)
    ? raw.sets.filter(Boolean).map((s, idx) => sanitizeWorkoutSet(s, idx))
    : [];

  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id : `we-${index + 1}`,
    exerciseId: typeof raw.exerciseId === 'string' ? raw.exerciseId : 'unknown-exercise',
    exerciseName: typeof raw.exerciseName === 'string' ? raw.exerciseName : 'Exercise',
    muscleGroup: raw.muscleGroup || 'Full Body',
    trackingMethod: raw.trackingMethod || 'reps',
    requiresWeight: Boolean(raw.requiresWeight),
    requiresReps: Boolean(raw.requiresReps ?? true),
    requiresDuration: Boolean(raw.requiresDuration),
    requiresDistance: Boolean(raw.requiresDistance),
    hasTimer: Boolean(raw.hasTimer),
    sets,
    notes: typeof raw.notes === 'string' ? raw.notes : undefined,
    substitutedFromId: typeof raw.substitutedFromId === 'string' ? raw.substitutedFromId : undefined,
  };
}

export function validateWorkout(workout: Partial<Workout>): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!workout.id || typeof workout.id !== 'string') errors.push('Workout missing valid id.');
  if (!workout.name || typeof workout.name !== 'string') errors.push('Workout missing name.');
  if (!isValidDateKey(workout.date)) errors.push('Workout date must be valid YYYY-MM-DD.');
  if (!Array.isArray(workout.exercises)) errors.push('Workout exercises must be an array.');
  if (typeof workout.duration === 'number' && workout.duration < 0) {
    errors.push('Workout duration cannot be negative.');
  }
  return { valid: errors.length === 0, errors };
}

export function deduplicateById<T extends { id: string }>(items: T[]): T[] {
  const seen = new Map<string, T>();
  for (const item of items) {
    if (item && typeof item.id === 'string' && item.id) {
      seen.set(item.id, item);
    }
  }
  return Array.from(seen.values());
}

/**
 * Validates raw JSON import strings against KINETIC schema rules before allowing overwrite.
 * Supports both v2 KineticPersistedSnapshot exports and v1 apexfit backup payloads.
 */
export function validateImportedPayload(
  rawJson: string,
  defaults: {
    settings: UserSettings;
    exercises: Exercise[];
    templates: WorkoutTemplate[];
    programs: TrainingProgram[];
    weeklySchedule: WeeklySchedule;
  }
): ImportValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { valid: false, errors: ['Invalid JSON syntax.'], warnings: [] };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { valid: false, errors: ['Backup payload must be a JSON object.'], warnings: [] };
  }

  const obj = parsed as Record<string, unknown>;

  // Accept either full v2 snapshot OR legacy v1 flat export
  const rawWorkouts = Array.isArray(obj.workouts) ? obj.workouts : [];
  if (obj.workouts !== undefined && !Array.isArray(obj.workouts)) {
    errors.push('Field "workouts" must be an array.');
  }

  const rawExercises = Array.isArray(obj.exercises) ? obj.exercises : defaults.exercises;
  const rawPrs = Array.isArray(obj.personalRecords)
    ? obj.personalRecords
    : Array.isArray(obj.prs)
      ? obj.prs
      : [];
  const rawTemplates = Array.isArray(obj.templates) ? obj.templates : defaults.templates;
  const rawPrograms = Array.isArray(obj.programs) ? obj.programs : defaults.programs;
  const rawPlanned = Array.isArray(obj.plannedWorkouts) ? obj.plannedWorkouts : [];
  const rawDayRecords = Array.isArray(obj.dayRecords) ? obj.dayRecords : [];
  const rawBodyMetrics = Array.isArray(obj.bodyMetrics) ? obj.bodyMetrics : [];
  const rawActivities = Array.isArray(obj.activities) ? obj.activities : [];

  const sanitizedWorkouts: Workout[] = [];
  rawWorkouts.forEach((item, idx) => {
    if (!item || typeof item !== 'object') {
      warnings.push(`Skipped malformed workout entry at index ${idx}.`);
      return;
    }
    const w = item as Partial<Workout>;
    if (!w.id || !isValidDateKey(w.date)) {
      warnings.push(`Skipped workout at index ${idx} with invalid id/date.`);
      return;
    }
    sanitizedWorkouts.push({
      id: w.id,
      name: typeof w.name === 'string' && w.name.trim() ? w.name : 'Workout',
      date: w.date,
      startTime: typeof w.startTime === 'string' ? w.startTime : `${w.date}T09:00:00.000Z`,
      endTime: typeof w.endTime === 'string' ? w.endTime : undefined,
      status: w.status === 'cancelled' || w.status === 'in_progress' ? w.status : 'completed',
      unit: w.unit === 'lb' ? 'lb' : defaults.settings.preferredUnit,
      duration: typeof w.duration === 'number' && w.duration >= 0 ? w.duration : 0,
      exercises: Array.isArray(w.exercises)
        ? w.exercises.filter(Boolean).map((ex, exIdx) => sanitizeWorkoutExercise(ex, exIdx))
        : [],
      totalSets: typeof w.totalSets === 'number' ? Math.max(0, w.totalSets) : 0,
      totalReps: typeof w.totalReps === 'number' ? Math.max(0, w.totalReps) : 0,
      totalVolume: typeof w.totalVolume === 'number' ? Math.max(0, w.totalVolume) : 0,
      totalDistance: typeof w.totalDistance === 'number' ? Math.max(0, w.totalDistance) : undefined,
      cardioDuration: typeof w.cardioDuration === 'number' ? Math.max(0, w.cardioDuration) : 0,
      coreDuration: typeof w.coreDuration === 'number' ? Math.max(0, w.coreDuration) : 0,
      rpe: w.rpe,
      energy: w.energy,
      mood: w.mood,
      soreness: w.soreness,
      notes: w.notes,
      templateId: w.templateId,
      programId: w.programId,
      plannedWorkoutId: w.plannedWorkoutId,
      highlights: w.highlights,
    });
  });

  if (errors.length > 0) {
    return { valid: false, errors, warnings };
  }

  const nowIso = new Date().toISOString();
  const mergedSettings: UserSettings = {
    ...defaults.settings,
    ...(obj.settings && typeof obj.settings === 'object' ? (obj.settings as Partial<UserSettings>) : {}),
    theme: 'dark',
  };

  const authSession =
    obj.authSession && typeof obj.authSession === 'object'
      ? (obj.authSession as KineticPersistedSnapshot['authSession'])
      : {
          userId: 'athlete-local',
          mode: 'local' as const,
          displayName: mergedSettings.name || 'Athlete',
          isAuthenticated: true,
          createdAt: nowIso,
          lastActiveAt: nowIso,
        };

  const snapshot: KineticPersistedSnapshot = {
    schemaVersion: KINETIC_SCHEMA_VERSION,
    updatedAt: nowIso,
    authSession,
    settings: mergedSettings,
    exercises: deduplicateById(rawExercises as Exercise[]),
    workouts: deduplicateById(sanitizedWorkouts),
    activeWorkout:
      obj.activeWorkout && typeof obj.activeWorkout === 'object'
        ? (obj.activeWorkout as KineticPersistedSnapshot['activeWorkout'])
        : null,
    personalRecords: deduplicateById(rawPrs as PersonalRecord[]),
    templates: deduplicateById(rawTemplates as WorkoutTemplate[]),
    programs: deduplicateById(rawPrograms as TrainingProgram[]),
    weeklySchedule:
      obj.weeklySchedule && typeof obj.weeklySchedule === 'object'
        ? (obj.weeklySchedule as WeeklySchedule)
        : defaults.weeklySchedule,
    plannedWorkouts: deduplicateById(rawPlanned as PlannedWorkout[]),
    dayRecords: deduplicateById(rawDayRecords as CalendarDayRecord[]),
    bodyMetrics: deduplicateById(rawBodyMetrics as BodyMetric[]),
    activities: deduplicateById(rawActivities as ActivityRecord[]),
  };

  return { valid: true, errors: [], warnings, snapshot };
}
