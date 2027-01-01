import { calculateAllPRs } from '../../domain/engines/prEngine';
import { KINETIC_SCHEMA_VERSION, type KineticPersistedSnapshot } from '../../domain/models/storage';
import type { Workout } from '../../domain/models/workout';
import type { DeltaPullResult } from './relationalSyncTypes';

function applyCollectionDelta<T extends { id: string }>(
  local: T[],
  delta: { upserted: T[]; deletedIds: string[] }
): T[] {
  const deletedSet = new Set(delta.deletedIds);
  const map = new Map<string, T>();
  for (const item of local || []) {
    if (item && item.id && !deletedSet.has(item.id)) {
      map.set(item.id, item);
    }
  }
  for (const item of delta.upserted) {
    if (item && item.id && !deletedSet.has(item.id)) {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values());
}

function applyWorkoutDelta(
  local: Workout[],
  delta: { upserted: Workout[]; deletedIds: string[] }
): Workout[] {
  const deletedSet = new Set(delta.deletedIds);
  const map = new Map<string, Workout>();
  for (const w of local || []) {
    if (w && w.id && !deletedSet.has(w.id)) {
      map.set(w.id, w);
    }
  }
  for (const w of delta.upserted) {
    if (!w || !w.id || deletedSet.has(w.id)) continue;
    const existing = map.get(w.id);
    if (!existing) {
      map.set(w.id, w);
      continue;
    }
    // Never regress a completed workout back to in_progress
    if (existing.status === 'completed' && w.status !== 'completed') {
      continue;
    }
    map.set(w.id, w);
  }
  return Array.from(map.values()).sort(
    (a, b) => b.date.localeCompare(a.date) || b.startTime.localeCompare(a.startTime)
  );
}

/**
 * Pure deterministic merger applying a server DeltaPullResult (including soft-delete tombstones)
 * onto the local KineticPersistedSnapshot and recomputing Personal Records cleanly.
 */
export function applyDeltaToSnapshot(
  local: KineticPersistedSnapshot,
  delta: DeltaPullResult
): KineticPersistedSnapshot {
  const mergedSettings = delta.profile
    ? { ...local.settings, ...delta.profile.settings, theme: 'dark' as const }
    : local.settings;

  const mergedWorkouts = applyWorkoutDelta(local.workouts, delta.workouts);
  const mergedExercises = applyCollectionDelta(local.exercises, delta.exercises);
  const mergedTemplates = applyCollectionDelta(local.templates, delta.templates);
  const mergedPrograms = applyCollectionDelta(local.programs, delta.programs);
  const mergedPlanned = applyCollectionDelta(local.plannedWorkouts, delta.plannedWorkouts);
  const mergedDayRecords = applyCollectionDelta(local.dayRecords, delta.dayRecords);
  const mergedBodyMetrics = applyCollectionDelta(local.bodyMetrics, delta.bodyMetrics);

  const favDeleted = new Set(delta.favorites.deletedIds);
  const favSet = new Set(
    (local.favoriteExerciseIds || []).filter((id) => !favDeleted.has(id))
  );
  for (const id of delta.favorites.upsertedIds) {
    if (!favDeleted.has(id)) favSet.add(id);
  }

  return {
    ...local,
    schemaVersion: KINETIC_SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    settings: mergedSettings,
    exercises: mergedExercises,
    workouts: mergedWorkouts,
    templates: mergedTemplates,
    programs: mergedPrograms,
    weeklySchedule: delta.weeklySchedule ?? local.weeklySchedule,
    plannedWorkouts: mergedPlanned,
    dayRecords: mergedDayRecords,
    bodyMetrics: mergedBodyMetrics,
    favoriteExerciseIds: Array.from(favSet),
    personalRecords: calculateAllPRs(mergedWorkouts, mergedSettings.preferredUnit),
    activeWorkout: null,
  };
}
