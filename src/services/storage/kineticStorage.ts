import {
  ActiveWorkoutState,
  AuthSession,
  Exercise,
  TrainingProgram,
  UserSettings,
  WeeklySchedule,
  Workout,
  WorkoutTemplate,
} from '../../domain/models/workout';
import {
  ImportValidationResult,
  KINETIC_SCHEMA_VERSION,
  KineticPersistedSnapshot,
  StorageDiagnostic,
} from '../../domain/models/storage';
import { DEFAULT_EXERCISES } from '../../data/defaultExercises';
import { DEFAULT_TEMPLATES, DEFAULT_WEEKLY_SCHEDULE } from '../../data/defaultTemplates';
import { DEFAULT_PROGRAMS } from '../../data/defaultPrograms';
import { buildGuestDemoSnapshot } from '../../data/guestDemoData';
import {
  deduplicateById,
  sanitizeWorkoutExercise,
  validateImportedPayload,
} from '../../domain/validators/domainValidators';
import { calculateAllPRs } from '../../domain/engines/prEngine';
import { recoverInterruptedSession } from '../../domain/engines/workoutEngine';
import { BrowserLocalStorageAdapter, KeyValueStorageAdapter } from './storageAdapter';

export type SessionStorageScope = 'personal' | 'guest';

export const KINETIC_STORAGE_KEYS = {
  SNAPSHOT: 'kinetic_snapshot_v2',
  ACTIVE_WORKOUT: 'kinetic_active_workout_v2',
  GUEST_SNAPSHOT: 'kinetic_guest_snapshot_v2',
  GUEST_ACTIVE_WORKOUT: 'kinetic_guest_active_workout_v2',
  SESSION_MODE: 'kinetic_session_mode_v2',
  CORRUPT_BACKUP_PREFIX: 'kinetic_corrupt_backup_',
} as const;

export const LEGACY_APEXFIT_KEYS = {
  WORKOUTS: 'apexfit_workouts',
  EXERCISES: 'apexfit_exercises',
  PRS: 'apexfit_prs',
  SETTINGS: 'apexfit_settings',
  ACTIVE_WORKOUT: 'apexfit_active_workout',
  TEMPLATES: 'apexfit_templates',
  WEEKLY_SCHEDULE: 'apexfit_weekly_schedule',
  PLANNED_WORKOUTS: 'apexfit_planned_workouts',
  DAY_RECORDS: 'apexfit_calendar_day_records',
  BODY_METRICS: 'apexfit_body_metrics',
  ACTIVITIES: 'apexfit_activities',
} as const;

export const DEFAULT_USER_SETTINGS: UserSettings = {
  name: 'Athlete',
  age: 28,
  height: 175,
  weight: 70,
  preferredUnit: 'kg',
  defaultRestTime: 60,
  defaultWorkoutDuration: 45,
  weeklyWorkoutTarget: 3,
  theme: 'dark',
  soundEnabled: true,
  reducedMotionPreference: 'system',
  hasCompletedOnboarding: false,
  fitnessGoals: ['Strength'],
  experienceLevel: 'intermediate',
  trainingStyle: 'Full Body / Strength',
  availableEquipment: ['Bodyweight', 'Dumbbells', 'Pull-up Bar', 'Mat'],
  weekStartsOnMonday: true,
};

export function createDefaultAuthSession(
  displayName: string = 'Athlete',
  isAuthenticated: boolean = false
): AuthSession {
  const nowIso = new Date().toISOString();
  return {
    userId: 'athlete-local',
    mode: 'local',
    provider: 'email',
    displayName,
    isAuthenticated,
    createdAt: nowIso,
    lastActiveAt: nowIso,
  };
}

function mergeCatalogWithCustom(stored: Exercise[]): Exercise[] {
  const defaultsMap = new Map<string, Exercise>(DEFAULT_EXERCISES.map((e) => [e.id, e]));
  const custom: Exercise[] = [];

  for (const ex of stored || []) {
    if (!ex || !ex.id) continue;
    if (ex.isCustom) {
      custom.push(ex);
    } else if (defaultsMap.has(ex.id)) {
      defaultsMap.set(ex.id, { ...defaultsMap.get(ex.id)!, ...ex });
    } else {
      custom.push(ex);
    }
  }

  return deduplicateById([...Array.from(defaultsMap.values()), ...custom]);
}

function mergeTemplates(stored: WorkoutTemplate[]): WorkoutTemplate[] {
  if (!Array.isArray(stored) || stored.length === 0) return DEFAULT_TEMPLATES;
  const map = new Map<string, WorkoutTemplate>(DEFAULT_TEMPLATES.map((t) => [t.id, t]));
  for (const t of stored) {
    if (t && t.id) map.set(t.id, t);
  }
  return Array.from(map.values());
}

function mergePrograms(stored: TrainingProgram[]): TrainingProgram[] {
  if (!Array.isArray(stored) || stored.length === 0) return DEFAULT_PROGRAMS;
  const map = new Map<string, TrainingProgram>(DEFAULT_PROGRAMS.map((p) => [p.id, p]));
  for (const p of stored) {
    if (p && p.id) map.set(p.id, p);
  }
  return Array.from(map.values());
}

export class KineticStorageService {
  private adapter: KeyValueStorageAdapter;
  private lastDiagnostic: StorageDiagnostic;

  constructor(adapter?: KeyValueStorageAdapter) {
    this.adapter = adapter ?? new BrowserLocalStorageAdapter();
    this.lastDiagnostic = {
      schemaVersion: KINETIC_SCHEMA_VERSION,
      migratedFromLegacy: false,
      corruptedKeysRecovered: [],
      workoutsCount: 0,
      exercisesCount: DEFAULT_EXERCISES.length,
      programsCount: DEFAULT_PROGRAMS.length,
      lastSavedAt: new Date().toISOString(),
    };
  }

  getActiveScope(): SessionStorageScope {
    const raw = this.adapter.getItem(KINETIC_STORAGE_KEYS.SESSION_MODE);
    return raw === 'guest' ? 'guest' : 'personal';
  }

  setActiveScope(scope: SessionStorageScope): void {
    this.adapter.setItem(KINETIC_STORAGE_KEYS.SESSION_MODE, scope);
  }

  private getSnapshotKeyForScope(scope: SessionStorageScope): string {
    return scope === 'guest' ? KINETIC_STORAGE_KEYS.GUEST_SNAPSHOT : KINETIC_STORAGE_KEYS.SNAPSHOT;
  }

  private getActiveWorkoutKeyForScope(scope: SessionStorageScope): string {
    return scope === 'guest'
      ? KINETIC_STORAGE_KEYS.GUEST_ACTIVE_WORKOUT
      : KINETIC_STORAGE_KEYS.ACTIVE_WORKOUT;
  }

  createDefaultSnapshot(): KineticPersistedSnapshot {
    const nowIso = new Date().toISOString();
    return {
      schemaVersion: KINETIC_SCHEMA_VERSION,
      updatedAt: nowIso,
      authSession: createDefaultAuthSession(DEFAULT_USER_SETTINGS.name, false),
      settings: { ...DEFAULT_USER_SETTINGS },
      exercises: [...DEFAULT_EXERCISES],
      workouts: [],
      activeWorkout: null,
      personalRecords: [],
      templates: [...DEFAULT_TEMPLATES],
      programs: [...DEFAULT_PROGRAMS],
      weeklySchedule: { ...DEFAULT_WEEKLY_SCHEDULE, updatedAt: nowIso },
      plannedWorkouts: [],
      dayRecords: [],
      bodyMetrics: [],
      activities: [],
      favoriteExerciseIds: [],
    };
  }

  private safeReadJson<T>(
    key: string,
    corruptedKeys: string[]
  ): { found: boolean; value: T | null } {
    const raw = this.adapter.getItem(key);
    if (raw === null) return { found: false, value: null };
    try {
      return { found: true, value: JSON.parse(raw) as T };
    } catch {
      corruptedKeys.push(key);
      this.adapter.setItem(
        `${KINETIC_STORAGE_KEYS.CORRUPT_BACKUP_PREFIX}${Date.now()}_${key}`,
        raw
      );
      this.adapter.removeItem(key);
      return { found: false, value: null };
    }
  }

  private hydrateSnapshotObject(
    raw: Partial<KineticPersistedSnapshot>,
    activeRawValue: unknown,
    isGuest: boolean
  ): KineticPersistedSnapshot {
    const defaults = isGuest ? buildGuestDemoSnapshot() : this.createDefaultSnapshot();
    const mergedSettings: UserSettings = {
      ...defaults.settings,
      ...(raw.settings || {}),
      theme: 'dark',
    };

    const workouts = deduplicateById(
      Array.isArray(raw.workouts)
        ? raw.workouts.filter(Boolean).map((w) => ({
            ...w,
            status: w.status || ('completed' as const),
            unit: w.unit || mergedSettings.preferredUnit,
            exercises: Array.isArray(w.exercises)
              ? w.exercises.filter(Boolean).map((ex, i) => sanitizeWorkoutExercise(ex, i))
              : [],
          }))
        : []
    );

    const exercises = mergeCatalogWithCustom(
      Array.isArray(raw.exercises) ? raw.exercises : defaults.exercises
    );

    const recoveredActive = activeRawValue
      ? recoverInterruptedSession(activeRawValue)
      : recoverInterruptedSession(raw.activeWorkout);

    const legacyFavoriteKey = `kinetic.exercise-favorites.${isGuest ? 'guest' : 'personal'}`;
    let favoriteExerciseIds: string[] = Array.isArray(raw.favoriteExerciseIds)
      ? Array.from(new Set(raw.favoriteExerciseIds.filter((id): id is string => typeof id === 'string' && Boolean(id))))
      : [];
    if (favoriteExerciseIds.length === 0) {
      const legacyFavRaw = this.adapter.getItem(legacyFavoriteKey);
      if (legacyFavRaw) {
        try {
          const parsed = JSON.parse(legacyFavRaw);
          if (Array.isArray(parsed)) {
            favoriteExerciseIds = Array.from(
              new Set(parsed.filter((id): id is string => typeof id === 'string' && Boolean(id)))
            );
          }
        } catch {
          // Ignore malformed legacy favorite cache
        }
      }
    }

    return {
      schemaVersion: KINETIC_SCHEMA_VERSION,
      updatedAt: raw.updatedAt || defaults.updatedAt,
      authSession:
        raw.authSession ||
        (isGuest
          ? defaults.authSession
          : createDefaultAuthSession(
              mergedSettings.name,
              Boolean(mergedSettings.hasCompletedOnboarding)
            )),
      settings: mergedSettings,
      exercises,
      workouts,
      activeWorkout: recoveredActive,
      personalRecords: calculateAllPRs(workouts, mergedSettings.preferredUnit),
      templates: mergeTemplates(raw.templates || []),
      programs: mergePrograms(raw.programs || []),
      weeklySchedule: raw.weeklySchedule || defaults.weeklySchedule,
      plannedWorkouts: deduplicateById(raw.plannedWorkouts || []),
      dayRecords: deduplicateById(raw.dayRecords || []),
      bodyMetrics: deduplicateById(raw.bodyMetrics || []),
      activities: deduplicateById(raw.activities || []),
      favoriteExerciseIds,
    };
  }

  /**
   * Loads snapshot for either the explicit `scope` or currently persisted active scope.
   * Guest data uses `kinetic_guest_snapshot_v2` so personal user data is never touched.
   */
  loadSnapshot(scope?: SessionStorageScope): {
    snapshot: KineticPersistedSnapshot;
    diagnostic: StorageDiagnostic;
  } {
    const resolvedScope = scope ?? this.getActiveScope();
    if (scope) {
      this.setActiveScope(scope);
    }

    const corruptedKeys: string[] = [];
    const snapKey = this.getSnapshotKeyForScope(resolvedScope);
    const activeKey = this.getActiveWorkoutKeyForScope(resolvedScope);

    const storedSnap = this.safeReadJson<Partial<KineticPersistedSnapshot>>(snapKey, corruptedKeys);
    const activeRaw = this.safeReadJson<unknown>(activeKey, corruptedKeys);

    let migratedFromLegacy = false;
    let snapshot: KineticPersistedSnapshot;

    if (resolvedScope === 'guest') {
      if (storedSnap.found && storedSnap.value && typeof storedSnap.value === 'object') {
        snapshot = this.hydrateSnapshotObject(storedSnap.value, activeRaw.value, true);
      } else {
        snapshot = buildGuestDemoSnapshot();
        this.saveSnapshot(snapshot, 'guest');
      }
    } else if (storedSnap.found && storedSnap.value && typeof storedSnap.value === 'object') {
      snapshot = this.hydrateSnapshotObject(storedSnap.value, activeRaw.value, false);
    } else if (this.hasLegacyData()) {
      migratedFromLegacy = true;
      snapshot = this.migrateLegacyApexfit(corruptedKeys);
      this.saveSnapshot(snapshot, 'personal');
    } else {
      snapshot = this.createDefaultSnapshot();
      if (activeRaw.found) {
        snapshot.activeWorkout = recoverInterruptedSession(activeRaw.value);
      }
      this.saveSnapshot(snapshot, 'personal');
    }

    this.lastDiagnostic = {
      schemaVersion: KINETIC_SCHEMA_VERSION,
      migratedFromLegacy,
      corruptedKeysRecovered: corruptedKeys,
      workoutsCount: snapshot.workouts.length,
      exercisesCount: snapshot.exercises.length,
      programsCount: snapshot.programs.length,
      lastSavedAt: snapshot.updatedAt,
    };

    return { snapshot, diagnostic: this.lastDiagnostic };
  }

  /** Resets only the isolated guest demo environment to fresh deterministic seed data. */
  resetGuestDemoSnapshot(): KineticPersistedSnapshot {
    this.setActiveScope('guest');
    this.adapter.removeItem(KINETIC_STORAGE_KEYS.GUEST_ACTIVE_WORKOUT);
    const freshGuest = buildGuestDemoSnapshot();
    this.saveSnapshot(freshGuest, 'guest');
    return freshGuest;
  }

  private hasLegacyData(): boolean {
    return Object.values(LEGACY_APEXFIT_KEYS).some((k) => this.adapter.getItem(k) !== null);
  }

  private migrateLegacyApexfit(corruptedKeys: string[]): KineticPersistedSnapshot {
    const defaults = this.createDefaultSnapshot();

    const readLegacy = <T>(key: string, fallback: T): T => {
      const res = this.safeReadJson<T>(key, corruptedKeys);
      return res.found && res.value !== null ? res.value : fallback;
    };

    const legacySettings = readLegacy<Partial<UserSettings>>(LEGACY_APEXFIT_KEYS.SETTINGS, {});
    const settings: UserSettings = {
      ...defaults.settings,
      ...legacySettings,
      hasCompletedOnboarding: legacySettings.hasCompletedOnboarding ?? true,
      theme: 'dark',
    };

    const rawWorkouts = readLegacy<Partial<Workout>[]>(LEGACY_APEXFIT_KEYS.WORKOUTS, []);
    const workouts: Workout[] = deduplicateById(
      (Array.isArray(rawWorkouts) ? rawWorkouts : [])
        .filter((w): w is Workout => Boolean(w && w.id && w.date))
        .map((w) => ({
          ...w,
          name: w.name || 'Workout',
          startTime: w.startTime || `${w.date}T09:00:00.000Z`,
          status: w.status || 'completed',
          unit: w.unit || settings.preferredUnit,
          duration: Math.max(0, w.duration || 0),
          exercises: Array.isArray(w.exercises)
            ? w.exercises.filter(Boolean).map((ex, idx) => sanitizeWorkoutExercise(ex, idx))
            : [],
          totalSets: Math.max(0, w.totalSets || 0),
          totalReps: Math.max(0, w.totalReps || 0),
          totalVolume: Math.max(0, w.totalVolume || 0),
          cardioDuration: Math.max(0, w.cardioDuration || 0),
          coreDuration: Math.max(0, w.coreDuration || 0),
        }))
    );

    const legacyExercises = readLegacy<Exercise[]>(LEGACY_APEXFIT_KEYS.EXERCISES, []);
    const exercises = mergeCatalogWithCustom(legacyExercises);
    const legacyTemplates = readLegacy<WorkoutTemplate[]>(LEGACY_APEXFIT_KEYS.TEMPLATES, []);
    const legacySchedule = readLegacy<WeeklySchedule>(
      LEGACY_APEXFIT_KEYS.WEEKLY_SCHEDULE,
      defaults.weeklySchedule
    );
    const legacyActive = readLegacy<unknown>(LEGACY_APEXFIT_KEYS.ACTIVE_WORKOUT, null);

    return {
      schemaVersion: KINETIC_SCHEMA_VERSION,
      updatedAt: new Date().toISOString(),
      authSession: createDefaultAuthSession(settings.name, true),
      settings,
      exercises,
      workouts,
      activeWorkout: recoverInterruptedSession(legacyActive),
      personalRecords: calculateAllPRs(workouts, settings.preferredUnit),
      templates: mergeTemplates(legacyTemplates),
      programs: defaults.programs,
      weeklySchedule: legacySchedule,
      plannedWorkouts: deduplicateById(readLegacy(LEGACY_APEXFIT_KEYS.PLANNED_WORKOUTS, [])),
      dayRecords: deduplicateById(readLegacy(LEGACY_APEXFIT_KEYS.DAY_RECORDS, [])),
      bodyMetrics: deduplicateById(readLegacy(LEGACY_APEXFIT_KEYS.BODY_METRICS, [])),
      activities: deduplicateById(readLegacy(LEGACY_APEXFIT_KEYS.ACTIVITIES, [])),
    };
  }

  saveSnapshot(snapshot: KineticPersistedSnapshot, scopeOverride?: SessionStorageScope): void {
    const scope = scopeOverride ?? (snapshot.authSession?.mode === 'guest' ? 'guest' : 'personal');
    const snapKey = this.getSnapshotKeyForScope(scope);
    const stamped: KineticPersistedSnapshot = {
      ...snapshot,
      schemaVersion: KINETIC_SCHEMA_VERSION,
      updatedAt: new Date().toISOString(),
      activeWorkout: null,
    };
    this.adapter.setItem(snapKey, JSON.stringify(stamped));
    if (snapshot.activeWorkout !== undefined) {
      this.saveActiveWorkout(snapshot.activeWorkout, scope);
    }
  }

  loadActiveWorkout(scopeOverride?: SessionStorageScope): ActiveWorkoutState | null {
    const scope = scopeOverride ?? this.getActiveScope();
    const corruptedKeys: string[] = [];
    const activeRaw = this.safeReadJson<unknown>(
      this.getActiveWorkoutKeyForScope(scope),
      corruptedKeys
    );
    return activeRaw.found ? recoverInterruptedSession(activeRaw.value) : null;
  }

  saveActiveWorkout(
    activeWorkout: ActiveWorkoutState | null,
    scopeOverride?: SessionStorageScope
  ): void {
    const scope = scopeOverride ?? this.getActiveScope();
    const key = this.getActiveWorkoutKeyForScope(scope);
    if (!activeWorkout) {
      this.adapter.removeItem(key);
    } else {
      this.adapter.setItem(key, JSON.stringify(activeWorkout));
    }
  }

  exportSnapshotJson(snapshot: KineticPersistedSnapshot): string {
    return JSON.stringify(
      {
        ...snapshot,
        schemaVersion: KINETIC_SCHEMA_VERSION,
        exportedAt: new Date().toISOString(),
      },
      null,
      2
    );
  }

  validateImportJson(rawJson: string): ImportValidationResult {
    return validateImportedPayload(rawJson, {
      settings: DEFAULT_USER_SETTINGS,
      exercises: DEFAULT_EXERCISES,
      templates: DEFAULT_TEMPLATES,
      programs: DEFAULT_PROGRAMS,
      weeklySchedule: DEFAULT_WEEKLY_SCHEDULE,
    });
  }

  importSnapshotJson(rawJson: string): ImportValidationResult {
    const validation = this.validateImportJson(rawJson);
    if (!validation.valid || !validation.snapshot) {
      return validation;
    }
    const recomputed: KineticPersistedSnapshot = {
      ...validation.snapshot,
      exercises: mergeCatalogWithCustom(validation.snapshot.exercises),
      templates: mergeTemplates(validation.snapshot.templates),
      programs: mergePrograms(validation.snapshot.programs),
      personalRecords: calculateAllPRs(
        validation.snapshot.workouts,
        validation.snapshot.settings.preferredUnit
      ),
    };
    this.setActiveScope('personal');
    this.saveSnapshot(recomputed, 'personal');
    return { valid: true, errors: [], warnings: validation.warnings, snapshot: recomputed };
  }

  clearAll(): KineticPersistedSnapshot {
    this.adapter.removeItem(KINETIC_STORAGE_KEYS.SNAPSHOT);
    this.adapter.removeItem(KINETIC_STORAGE_KEYS.ACTIVE_WORKOUT);
    this.adapter.removeItem(KINETIC_STORAGE_KEYS.GUEST_SNAPSHOT);
    this.adapter.removeItem(KINETIC_STORAGE_KEYS.GUEST_ACTIVE_WORKOUT);
    this.setActiveScope('personal');
    Object.values(LEGACY_APEXFIT_KEYS).forEach((k) => this.adapter.removeItem(k));
    const fresh = this.createDefaultSnapshot();
    this.saveSnapshot(fresh, 'personal');
    return fresh;
  }

  getDiagnostic(): StorageDiagnostic {
    return this.lastDiagnostic;
  }
}

export const kineticStorage = new KineticStorageService();
