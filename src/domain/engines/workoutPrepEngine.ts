import {
  AnatomicalMuscle,
  Exercise,
  Workout,
  WorkoutAnatomySummary,
  WorkoutExercise,
  WorkoutTemplate,
  WorkoutTemplateExercise,
} from '../models/workout';
import { ANATOMICAL_MUSCLES, calculateWorkoutAnatomy } from './anatomyEngine';
import { buildWorkoutExerciseFromCatalog } from './workoutEngine';

export interface PreparedWorkoutPlan {
  id: string;
  sourceTemplateId?: string;
  name: string;
  description: string;
  category: WorkoutTemplate['category'];
  estimatedDurationMinutes: number;
  exercises: WorkoutTemplateExercise[];
  isModified: boolean;
}

export function createPreparedPlanFromTemplate(template: WorkoutTemplate): PreparedWorkoutPlan {
  return {
    id: `prep-${Date.now().toString(36)}`,
    sourceTemplateId: template.id,
    name: template.name,
    description: template.description || 'Structured strength & conditioning split',
    category: template.category || 'custom',
    estimatedDurationMinutes: template.estimatedDurationMinutes ?? Math.max(20, template.exercises.length * 10),
    exercises: template.exercises.map((e) => ({ ...e })),
    isModified: false,
  };
}

export function createBlankPreparedPlan(name: string = 'Custom Session'): PreparedWorkoutPlan {
  return {
    id: `prep-${Date.now().toString(36)}`,
    name,
    description: 'Custom athlete-calibrated sequence',
    category: 'custom',
    estimatedDurationMinutes: 30,
    exercises: [],
    isModified: true,
  };
}

export function addExerciseToPreparedPlan(
  plan: PreparedWorkoutPlan,
  exercise: Exercise,
  defaultRestSeconds: number = 60
): PreparedWorkoutPlan {
  const newItem: WorkoutTemplateExercise = {
    exerciseId: exercise.id,
    exerciseName: exercise.name,
    muscleGroup: exercise.muscleGroup,
    targetSets: 3,
    targetReps: exercise.requiresReps ? 12 : undefined,
    targetWeight: exercise.requiresWeight ? 0 : undefined,
    targetDuration: exercise.requiresDuration ? 60 : undefined,
    targetDistance: exercise.requiresDistance ? 1000 : undefined,
    restTime: exercise.defaultRestSeconds ?? defaultRestSeconds,
  };
  const exercises = [...plan.exercises, newItem];
  return {
    ...plan,
    exercises,
    estimatedDurationMinutes: estimatePlanDurationMinutes(exercises),
    isModified: true,
  };
}

export function removeExerciseFromPreparedPlan(
  plan: PreparedWorkoutPlan,
  index: number
): PreparedWorkoutPlan {
  if (index < 0 || index >= plan.exercises.length) return plan;
  const exercises = plan.exercises.filter((_, i) => i !== index);
  return {
    ...plan,
    exercises,
    estimatedDurationMinutes: estimatePlanDurationMinutes(exercises),
    isModified: true,
  };
}

export function reorderPreparedPlanExercises(
  plan: PreparedWorkoutPlan,
  fromIndex: number,
  toIndex: number
): PreparedWorkoutPlan {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= plan.exercises.length ||
    toIndex >= plan.exercises.length ||
    fromIndex === toIndex
  ) {
    return plan;
  }
  const next = [...plan.exercises];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return {
    ...plan,
    exercises: next,
    isModified: true,
  };
}

export function substitutePreparedPlanExercise(
  plan: PreparedWorkoutPlan,
  index: number,
  replacement: Exercise
): PreparedWorkoutPlan {
  if (index < 0 || index >= plan.exercises.length) return plan;
  const exercises = plan.exercises.map((item, idx) => {
    if (idx !== index) return item;
    return {
      exerciseId: replacement.id,
      exerciseName: replacement.name,
      muscleGroup: replacement.muscleGroup,
      targetSets: item.targetSets,
      targetReps: replacement.requiresReps ? item.targetReps ?? 12 : undefined,
      targetWeight: replacement.requiresWeight ? item.targetWeight ?? 0 : undefined,
      targetDuration: replacement.requiresDuration ? item.targetDuration ?? 60 : undefined,
      targetDistance: replacement.requiresDistance ? item.targetDistance ?? 1000 : undefined,
      restTime: replacement.defaultRestSeconds ?? item.restTime ?? 60,
      notes: item.notes,
    };
  });
  return {
    ...plan,
    exercises,
    isModified: true,
  };
}

export function updatePreparedPlanExerciseItem(
  plan: PreparedWorkoutPlan,
  index: number,
  patch: Partial<WorkoutTemplateExercise>
): PreparedWorkoutPlan {
  if (index < 0 || index >= plan.exercises.length) return plan;
  const exercises = plan.exercises.map((item, idx) =>
    idx === index
      ? {
          ...item,
          ...patch,
          targetSets: Math.max(1, Math.min(12, Math.round(patch.targetSets ?? item.targetSets))),
        }
      : item
  );
  return {
    ...plan,
    exercises,
    estimatedDurationMinutes: estimatePlanDurationMinutes(exercises),
    isModified: true,
  };
}

export function estimatePlanDurationMinutes(exercises: WorkoutTemplateExercise[]): number {
  if (exercises.length === 0) return 0;
  const totalSeconds = exercises.reduce((sum, ex) => {
    const sets = Math.max(1, ex.targetSets || 3);
    const workSec = ex.targetDuration ? ex.targetDuration : 40;
    const restSec = ex.restTime ?? 60;
    return sum + sets * (workSec + restSec);
  }, 0);
  return Math.max(10, Math.round(totalSeconds / 60));
}

export function convertPreparedPlanToTemplate(
  plan: PreparedWorkoutPlan,
  overrideId?: string
): WorkoutTemplate {
  return {
    id: overrideId || plan.sourceTemplateId || `template-${Date.now().toString(36)}`,
    name: plan.name.trim() || 'Custom Session',
    description: plan.description,
    category: plan.category || 'custom',
    estimatedDurationMinutes: plan.estimatedDurationMinutes,
    exercises: plan.exercises.map((e) => ({ ...e })),
    isDefault: false,
  };
}

/**
 * Computes live anatomical activation preview for a prepared workout sequence
 * prior to starting the active session.
 */
export function computePreparedPlanAnatomy(
  plan: PreparedWorkoutPlan,
  catalog: Exercise[]
): WorkoutAnatomySummary {
  const catalogMap = new Map(catalog.map((e) => [e.id, e]));
  const previewExercises: WorkoutExercise[] = plan.exercises.map((item, idx) => {
    const matched = catalogMap.get(item.exerciseId);
    if (matched) {
      return buildWorkoutExerciseFromCatalog(matched, {
        targetSets: item.targetSets,
        targetReps: item.targetReps,
        targetWeight: item.targetWeight,
        targetDuration: item.targetDuration,
      });
    }
    return {
      id: `preview-we-${idx}`,
      exerciseId: item.exerciseId,
      exerciseName: item.exerciseName,
      muscleGroup: item.muscleGroup,
      trackingMethod: 'reps',
      requiresWeight: false,
      requiresReps: true,
      requiresDuration: false,
      hasTimer: false,
      sets: Array.from({ length: item.targetSets }, (_, sIdx) => ({
        id: `preview-s-${idx}-${sIdx}`,
        setNumber: sIdx + 1,
        type: 'working',
        completed: true,
      })),
    };
  });

  const syntheticWorkout: Workout = {
    id: 'preview-workout',
    name: plan.name,
    date: '2026-01-01',
    startTime: '2026-01-01T00:00:00.000Z',
    status: 'in_progress',
    unit: 'kg',
    duration: plan.estimatedDurationMinutes * 60,
    exercises: previewExercises,
    totalSets: previewExercises.reduce((s, e) => s + e.sets.length, 0),
    totalReps: 0,
    totalVolume: 0,
    cardioDuration: 0,
    coreDuration: 0,
  };

  return calculateWorkoutAnatomy(syntheticWorkout, { catalog });
}

export function getPreparedMuscleFocusSummary(
  summary: WorkoutAnatomySummary,
  maxItems: number = 3
): { labels: string; groupsCount: number } {
  const uniqueRegions = new Set<string>();
  const labels: string[] = [];

  for (const item of summary.topMuscles) {
    const meta = ANATOMICAL_MUSCLES[item.muscle as AnatomicalMuscle];
    if (!meta) continue;
    uniqueRegions.add(meta.label);
    if (labels.length < maxItems) {
      labels.push(meta.label);
    }
  }

  return {
    labels: labels.length > 0 ? labels.join(' · ') : 'Full Body Ready',
    groupsCount: uniqueRegions.size,
  };
}
