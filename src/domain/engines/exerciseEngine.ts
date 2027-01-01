import {
  DifficultyLevel,
  Exercise,
  ExerciseType,
  MovementPattern,
  MuscleGroup,
  TrackingMethod,
  Workout,
} from '../models/workout';

export interface ExerciseQueryFilter {
  search?: string;
  muscleGroup?: MuscleGroup | 'Arms' | 'All';
  equipment?: string | 'All';
  difficulty?: DifficultyLevel | 'All';
  movementPattern?: MovementPattern | 'All';
  customOnly?: boolean;
}

export type ExerciseSortBy = 'popular' | 'name' | 'muscleGroup' | 'difficulty';

export interface CreateCustomExerciseInput {
  name: string;
  description?: string;
  muscleGroup: MuscleGroup;
  type: ExerciseType;
  trackingMethod: TrackingMethod;
  equipment: string;
  difficulty?: DifficultyLevel;
  movementPattern?: MovementPattern;
  popularityRank?: 1 | 2 | 3;
  aliases?: string[];
  primaryMuscles?: Exercise['primaryMuscles'];
  secondaryMuscles?: Exercise['secondaryMuscles'];
  instructions?: string[];
  defaultRestSeconds?: number;
  requiresWeight: boolean;
  requiresReps: boolean;
  requiresDuration: boolean;
  requiresDistance?: boolean;
  hasTimer: boolean;
  notes?: string;
}

export interface ExerciseHistoryEntry {
  workoutId: string;
  workoutName: string;
  date: string;
  completedSets: number;
  totalReps: number;
  maxWeight: number;
  totalVolume: number;
  maxDuration: number;
  maxDistance: number;
  notes?: string;
}

const DIFFICULTY_RANK: Record<DifficultyLevel, number> = {
  beginner: 1,
  intermediate: 2,
  advanced: 3,
};

function getSearchRelevance(ex: Exercise, q: string): number {
  if (!q) return 0;
  const name = ex.name.toLowerCase();
  const aliases = (ex.aliases || []).map((a) => a.toLowerCase());

  if (name === q || aliases.includes(q)) return 120;
  if (name.startsWith(q) || aliases.some((a) => a.startsWith(q))) return 90;

  const words = `${name} ${aliases.join(' ')}`.split(/[\s/\-]+/);
  if (words.some((w) => w.startsWith(q))) return 70;
  if (name.includes(q) || aliases.some((a) => a.includes(q))) return 45;
  if (ex.muscleGroup.toLowerCase().includes(q) || ex.equipment.toLowerCase().includes(q)) return 20;
  return 10;
}

export function searchAndFilterExercises(
  exercises: Exercise[],
  filter: ExerciseQueryFilter = {},
  sortBy: ExerciseSortBy = 'popular'
): Exercise[] {
  const q = (filter.search || '').trim().toLowerCase();

  const filtered = (exercises || []).filter((ex) => {
    if (!ex) return false;
    if (filter.muscleGroup && filter.muscleGroup !== 'All') {
      if (filter.muscleGroup === 'Arms') {
        if (ex.muscleGroup !== 'Biceps' && ex.muscleGroup !== 'Triceps') return false;
      } else if (ex.muscleGroup !== filter.muscleGroup) {
        return false;
      }
    }
    if (filter.equipment && filter.equipment !== 'All') {
      if (!ex.equipment.toLowerCase().includes(filter.equipment.toLowerCase())) {
        return false;
      }
    }
    if (filter.difficulty && filter.difficulty !== 'All' && (ex.difficulty || 'beginner') !== filter.difficulty) {
      return false;
    }
    if (filter.movementPattern && filter.movementPattern !== 'All' && ex.movementPattern !== filter.movementPattern) {
      return false;
    }
    if (filter.customOnly && !ex.isCustom) {
      return false;
    }
    if (q) {
      const aliasesText = (ex.aliases || []).join(' ');
      const hay = `${ex.name} ${aliasesText} ${ex.muscleGroup} ${ex.equipment} ${ex.description || ''} ${ex.notes || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (q && sortBy === 'popular') {
      const relDiff = getSearchRelevance(b, q) - getSearchRelevance(a, q);
      if (relDiff !== 0) return relDiff;
    }
    if (sortBy === 'popular') {
      const rankA = a.popularityRank ?? (a.isCustom ? 2 : 3);
      const rankB = b.popularityRank ?? (b.isCustom ? 2 : 3);
      if (rankA !== rankB) return rankA - rankB;
      return a.name.localeCompare(b.name);
    }
    if (sortBy === 'muscleGroup') {
      const cmp = a.muscleGroup.localeCompare(b.muscleGroup);
      return cmp !== 0 ? cmp : a.name.localeCompare(b.name);
    }
    if (sortBy === 'difficulty') {
      const ra = DIFFICULTY_RANK[a.difficulty || 'beginner'];
      const rb = DIFFICULTY_RANK[b.difficulty || 'beginner'];
      return ra !== rb ? ra - rb : a.name.localeCompare(b.name);
    }
    return a.name.localeCompare(b.name);
  });
}

export function createCustomExerciseRecord(input: CreateCustomExerciseInput): Exercise {
  const cleanName = input.name.trim() || 'Custom Exercise';
  const id = `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  return {
    ...input,
    id,
    name: cleanName,
    difficulty: input.difficulty || 'beginner',
    defaultRestSeconds: input.defaultRestSeconds ?? 60,
    isCustom: true,
  };
}

export function updateExerciseInCatalog(
  exercises: Exercise[],
  exerciseId: string,
  patch: Partial<Exercise>
): Exercise[] {
  return exercises.map((ex) => {
    if (ex.id !== exerciseId) return ex;
    return {
      ...ex,
      ...patch,
      id: ex.id,
      name: patch.name !== undefined ? patch.name.trim() || ex.name : ex.name,
    };
  });
}

export function deleteCustomExerciseFromCatalog(
  exercises: Exercise[],
  exerciseId: string
): { exercises: Exercise[]; deleted: boolean } {
  const target = exercises.find((e) => e.id === exerciseId);
  if (!target || !target.isCustom) {
    return { exercises, deleted: false };
  }
  return {
    exercises: exercises.filter((e) => e.id !== exerciseId),
    deleted: true,
  };
}

/**
 * Resolves valid substitutions preserving explicit substitute lists first,
 * falling back to matching movement pattern / primary muscle group.
 */
export function getSubstitutionsForExercise(
  exerciseId: string,
  exercises: Exercise[],
  limit: number = 4
): Exercise[] {
  const target = exercises.find((e) => e.id === exerciseId);
  if (!target) return [];

  const catalogMap = new Map(exercises.map((e) => [e.id, e]));
  const explicit: Exercise[] = [];

  for (const subId of target.substitutions || []) {
    const match = catalogMap.get(subId);
    if (match && match.id !== target.id) {
      explicit.push(match);
    }
  }

  if (explicit.length >= limit) {
    return explicit.slice(0, limit);
  }

  const usedIds = new Set([target.id, ...explicit.map((e) => e.id)]);
  const fallback = exercises.filter(
    (e) =>
      !usedIds.has(e.id) &&
      (e.muscleGroup === target.muscleGroup ||
        (target.movementPattern && e.movementPattern === target.movementPattern))
  );

  return [...explicit, ...fallback].slice(0, limit);
}

export function getExerciseHistory(
  exerciseId: string,
  workouts: Workout[]
): ExerciseHistoryEntry[] {
  const entries: ExerciseHistoryEntry[] = [];

  const sorted = [...(workouts || [])]
    .filter((w) => w && w.status !== 'cancelled')
    .sort((a, b) => b.date.localeCompare(a.date));

  for (const w of sorted) {
    const matchedExercises = (w.exercises || []).filter((e) => e && e.exerciseId === exerciseId);
    if (matchedExercises.length === 0) continue;

    let completedSets = 0;
    let totalReps = 0;
    let maxWeight = 0;
    let totalVolume = 0;
    let maxDuration = 0;
    let maxDistance = 0;
    const notes: string[] = [];

    for (const ex of matchedExercises) {
      if (ex.notes) notes.push(ex.notes);
      for (const s of ex.sets || []) {
        if (!s || !s.completed) continue;
        completedSets += 1;
        if (s.reps && s.reps > 0) totalReps += s.reps;
        if (s.weight && s.weight > maxWeight) maxWeight = s.weight;
        if (s.weight && s.reps) totalVolume += s.weight * s.reps;
        if (s.duration && s.duration > maxDuration) maxDuration = s.duration;
        if (s.distance && s.distance > maxDistance) maxDistance = s.distance;
      }
    }

    if (completedSets > 0) {
      entries.push({
        workoutId: w.id,
        workoutName: w.name,
        date: w.date,
        completedSets,
        totalReps,
        maxWeight,
        totalVolume: Math.round(totalVolume * 10) / 10,
        maxDuration,
        maxDistance,
        notes: notes.join(' · ') || undefined,
      });
    }
  }

  return entries;
}
