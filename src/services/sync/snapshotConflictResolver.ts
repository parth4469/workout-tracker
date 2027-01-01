import { calculateAllPRs } from '../../domain/engines/prEngine';
import { KINETIC_SCHEMA_VERSION, KineticPersistedSnapshot } from '../../domain/models/storage';
import type { PlannedWorkout, Workout } from '../../domain/models/workout';

function parseIsoMs(value: unknown): number {
  if (typeof value !== 'string' || !value) return 0;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function getEntityTimestampMs(item: unknown): number {
  if (!item || typeof item !== 'object') return 0;
  const rec = item as Record<string, unknown>;
  return Math.max(
    parseIsoMs(rec.updatedAt),
    parseIsoMs(rec.endTime),
    parseIsoMs(rec.createdAt),
    parseIsoMs(rec.startTime),
    parseIsoMs(rec.date)
  );
}

function mergeWorkoutsById(local: Workout[], remote: Workout[]): Workout[] {
  const map = new Map<string, Workout>();

  for (const w of remote || []) {
    if (w && w.id) {
      map.set(w.id, w);
    }
  }

  for (const w of local || []) {
    if (!w || !w.id) continue;
    const existing = map.get(w.id);
    if (!existing) {
      map.set(w.id, w);
      continue;
    }

    // Never drop a completed workout logged offline or on another device
    const localCompleted = w.status === 'completed';
    const remoteCompleted = existing.status === 'completed';
    if (localCompleted && !remoteCompleted) {
      map.set(w.id, w);
      continue;
    }
    if (!localCompleted && remoteCompleted) {
      continue;
    }

    if (getEntityTimestampMs(w) >= getEntityTimestampMs(existing)) {
      map.set(w.id, w);
    }
  }

  return Array.from(map.values()).sort(
    (a, b) => b.date.localeCompare(a.date) || b.startTime.localeCompare(a.startTime)
  );
}

function mergePlannedById(
  local: PlannedWorkout[],
  remote: PlannedWorkout[]
): PlannedWorkout[] {
  const map = new Map<string, PlannedWorkout>();
  for (const p of remote || []) {
    if (p && p.id) map.set(p.id, p);
  }
  for (const p of local || []) {
    if (!p || !p.id) continue;
    const existing = map.get(p.id);
    if (!existing) {
      map.set(p.id, p);
      continue;
    }
    const localCompleted = p.status === 'completed';
    const remoteCompleted = existing.status === 'completed';
    if (localCompleted && !remoteCompleted) {
      map.set(p.id, p);
    } else if (!localCompleted && remoteCompleted) {
      continue;
    } else if (getEntityTimestampMs(p) >= getEntityTimestampMs(existing)) {
      map.set(p.id, p);
    }
  }
  return Array.from(map.values());
}

function unionByIdPreferNewer<T extends { id: string }>(
  local: T[],
  remote: T[]
): T[] {
  const map = new Map<string, T>();
  for (const item of remote || []) {
    if (item && item.id) {
      map.set(item.id, item);
    }
  }
  for (const item of local || []) {
    if (!item || !item.id) continue;
    const existing = map.get(item.id);
    if (!existing || getEntityTimestampMs(item) >= getEntityTimestampMs(existing)) {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values());
}

/**
 * Pure deterministic zero-data-loss conflict merger for revisioned Kinetic snapshots.
 * Union-merges all collections by id, preserves completed workouts, picks newer
 * settings/weeklySchedule by updatedAt, and recomputes personalRecords via calculateAllPRs.
 */
export function mergeConflictingSnapshots(
  local: KineticPersistedSnapshot,
  remote: KineticPersistedSnapshot
): KineticPersistedSnapshot {
  const localSnapMs = parseIsoMs(local.updatedAt);
  const remoteSnapMs = parseIsoMs(remote.updatedAt);

  const settings =
    localSnapMs > remoteSnapMs
      ? local.settings
      : remoteSnapMs > localSnapMs
        ? remote.settings
        : local.settings.hasCompletedOnboarding && !remote.settings.hasCompletedOnboarding
          ? local.settings
          : remote.settings;

  const localScheduleMs = parseIsoMs(local.weeklySchedule?.updatedAt) || localSnapMs;
  const remoteScheduleMs = parseIsoMs(remote.weeklySchedule?.updatedAt) || remoteSnapMs;
  const weeklySchedule =
    localScheduleMs >= remoteScheduleMs ? local.weeklySchedule : remote.weeklySchedule;

  const mergedWorkouts = mergeWorkoutsById(local.workouts, remote.workouts);
  const mergedExercises = unionByIdPreferNewer(local.exercises, remote.exercises);
  const mergedTemplates = unionByIdPreferNewer(local.templates, remote.templates);
  const mergedPrograms = unionByIdPreferNewer(local.programs, remote.programs);
  const mergedPlanned = mergePlannedById(local.plannedWorkouts, remote.plannedWorkouts);
  const mergedDayRecords = unionByIdPreferNewer(local.dayRecords, remote.dayRecords);
  const mergedBodyMetrics = unionByIdPreferNewer(local.bodyMetrics, remote.bodyMetrics);
  const mergedActivities = unionByIdPreferNewer(local.activities, remote.activities);

  const personalRecords = calculateAllPRs(mergedWorkouts, settings.preferredUnit);

  return {
    schemaVersion: KINETIC_SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    authSession: localSnapMs >= remoteSnapMs ? local.authSession : remote.authSession,
    settings,
    exercises: mergedExercises,
    workouts: mergedWorkouts,
    activeWorkout: null,
    personalRecords,
    templates: mergedTemplates,
    programs: mergedPrograms,
    weeklySchedule,
    plannedWorkouts: mergedPlanned,
    dayRecords: mergedDayRecords,
    bodyMetrics: mergedBodyMetrics,
    activities: mergedActivities,
  };
}
