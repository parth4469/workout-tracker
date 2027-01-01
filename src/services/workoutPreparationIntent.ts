import { SessionStorageScope } from './storage/kineticStorage';

let queued: { exerciseId: string; scope: SessionStorageScope } | null = null;

/** Transient same-session handoff from the catalog to Training Room preparation. */
export function queuePreparedExercise(exerciseId: string, scope: SessionStorageScope): void {
  queued = { exerciseId, scope };
}

export function consumePreparedExercise(scope: SessionStorageScope): string | null {
  if (!queued || queued.scope !== scope) return null;
  const exerciseId = queued.exerciseId;
  queued = null;
  return exerciseId;
}
