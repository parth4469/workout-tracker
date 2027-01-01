import type { KineticPersistedSnapshot } from '../../domain/models/storage';
import type {
  ActiveWorkoutState,
  BodyMetric,
  CalendarDayRecord,
  Exercise,
  PlannedWorkout,
  TrainingProgram,
  UserSettings,
  WeeklySchedule,
  Workout,
  WorkoutTemplate,
} from '../../domain/models/workout';
import type {
  DeltaPullResult,
  DeviceRegistration,
  RelationalSyncProvider,
  RemoteActiveWorkout,
  SoftDeleteEntry,
  SyncCursorMap,
} from './relationalSyncTypes';

interface VersionedRow<T> {
  value: T;
  updatedAt: string;
  deletedAt: string | null;
}

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

/**
 * Deterministic in-memory mirror of SupabaseRelationalSyncProvider for M7 tests.
 * Uses a monotonic server timestamp clock to test delta cursor pulls & tombstones reliably.
 */
export class InMemoryRelationalSyncProvider implements RelationalSyncProvider {
  public simulateOffline = false;
  private tickMs = Date.parse('2027-01-01T00:00:00.000Z');

  public profiles = new Map<string, VersionedRow<Partial<UserSettings>>>();
  public exercises = new Map<string, VersionedRow<Exercise>>();
  public favorites = new Map<string, VersionedRow<string>>();
  public workouts = new Map<string, VersionedRow<Workout>>();
  public templates = new Map<string, VersionedRow<WorkoutTemplate>>();
  public programs = new Map<string, VersionedRow<TrainingProgram>>();
  public schedules = new Map<string, VersionedRow<WeeklySchedule>>();
  public plannedWorkouts = new Map<string, VersionedRow<PlannedWorkout>>();
  public dayRecords = new Map<string, VersionedRow<CalendarDayRecord>>();
  public bodyMetrics = new Map<string, VersionedRow<BodyMetric>>();
  public activeWorkouts = new Map<string, RemoteActiveWorkout>();
  public devices = new Map<string, DeviceRegistration>();

  public callCounts = {
    pushSnapshotToTables: 0,
    pullDelta: 0,
    upsertActiveWorkout: 0,
    fetchActiveWorkout: 0,
    clearActiveWorkout: 0,
  };

  get totalCalls(): number {
    return (
      this.callCounts.pushSnapshotToTables +
      this.callCounts.pullDelta +
      this.callCounts.upsertActiveWorkout +
      this.callCounts.fetchActiveWorkout +
      this.callCounts.clearActiveWorkout
    );
  }

  private nextIso(): string {
    this.tickMs += 1000;
    return new Date(this.tickMs).toISOString();
  }

  isConfigured(): boolean {
    return true;
  }

  async pushSnapshotToTables(params: {
    userId: string;
    email?: string;
    snapshot: KineticPersistedSnapshot;
    favoriteExerciseIds: string[];
    tombstones: SoftDeleteEntry[];
    device?: DeviceRegistration;
  }): Promise<{ ok: true; syncedAt: string } | { ok: false; error: string }> {
    this.callCounts.pushSnapshotToTables += 1;
    if (this.simulateOffline) return { ok: false, error: 'Network offline.' };

    const { userId, snapshot, favoriteExerciseIds, tombstones, device } = params;
    const ts = this.nextIso();

    this.profiles.set(userId, {
      value: clone(snapshot.settings),
      updatedAt: ts,
      deletedAt: null,
    });

    for (const ex of snapshot.exercises || []) {
      if (ex?.isCustom) {
        this.exercises.set(`${userId}:${ex.id}`, { value: clone(ex), updatedAt: ts, deletedAt: null });
      }
    }

    const deletedFavs = new Set(tombstones.filter((t) => t.table === 'exercise_favorites').map((t) => t.id));
    for (const favId of favoriteExerciseIds || []) {
      if (!deletedFavs.has(favId)) {
        this.favorites.set(`${userId}:${favId}`, { value: favId, updatedAt: ts, deletedAt: null });
      }
    }

    const deletedW = new Set(tombstones.filter((t) => t.table === 'workouts').map((t) => t.id));
    for (const w of snapshot.workouts || []) {
      if (w?.id && !deletedW.has(w.id)) {
        this.workouts.set(`${userId}:${w.id}`, { value: clone(w), updatedAt: ts, deletedAt: null });
      }
    }

    for (const t of snapshot.templates || []) {
      if (t?.id) this.templates.set(`${userId}:${t.id}`, { value: clone(t), updatedAt: ts, deletedAt: null });
    }
    for (const p of snapshot.programs || []) {
      if (p?.id) this.programs.set(`${userId}:${p.id}`, { value: clone(p), updatedAt: ts, deletedAt: null });
    }
    if (snapshot.weeklySchedule) {
      this.schedules.set(userId, { value: { ...clone(snapshot.weeklySchedule), updatedAt: ts }, updatedAt: ts, deletedAt: null });
    }
    for (const pw of snapshot.plannedWorkouts || []) {
      if (pw?.id) this.plannedWorkouts.set(`${userId}:${pw.id}`, { value: clone(pw), updatedAt: ts, deletedAt: null });
    }
    for (const dr of snapshot.dayRecords || []) {
      if (dr?.id) this.dayRecords.set(`${userId}:${dr.id}`, { value: clone(dr), updatedAt: ts, deletedAt: null });
    }
    const deletedBm = new Set(tombstones.filter((t) => t.table === 'body_metrics').map((t) => t.id));
    for (const bm of snapshot.bodyMetrics || []) {
      if (bm?.id && !deletedBm.has(bm.id)) {
        this.bodyMetrics.set(`${userId}:${bm.id}`, { value: clone(bm), updatedAt: ts, deletedAt: null });
      }
    }

    for (const entry of tombstones) {
      const key = `${userId}:${entry.id}`;
      const mapRef = (
        entry.table === 'workouts'
          ? this.workouts
          : entry.table === 'exercises'
            ? this.exercises
            : entry.table === 'exercise_favorites'
              ? this.favorites
              : entry.table === 'workout_templates'
                ? this.templates
                : entry.table === 'training_programs'
                  ? this.programs
                  : entry.table === 'planned_workouts'
                    ? this.plannedWorkouts
                    : entry.table === 'calendar_day_records'
                      ? this.dayRecords
                      : this.bodyMetrics
      ) as Map<string, VersionedRow<unknown>>;
      const existing = mapRef.get(key);
      if (existing) {
        mapRef.set(key, { ...existing, updatedAt: ts, deletedAt: entry.deletedAt || ts });
      } else {
        mapRef.set(key, {
          value: entry.id,
          updatedAt: ts,
          deletedAt: entry.deletedAt || ts,
        });
      }
    }

    if (device) {
      this.devices.set(`${userId}:${device.id}`, { ...device, lastSyncedAt: ts });
    }

    return { ok: true, syncedAt: ts };
  }

  async pullDelta(params: {
    userId: string;
    cursors: SyncCursorMap;
  }): Promise<DeltaPullResult> {
    this.callCounts.pullDelta += 1;
    if (this.simulateOffline) throw new Error('Network offline.');

    const { userId, cursors } = params;
    const nextCursors: SyncCursorMap = { ...cursors };
    let hasChanges = false;

    const after = (cursor: string | undefined, ts: string) =>
      !cursor || Date.parse(ts) > Date.parse(cursor);

    const bump = (table: keyof SyncCursorMap, ts: string) => {
      if (!nextCursors[table] || Date.parse(ts) > Date.parse(nextCursors[table]!)) {
        nextCursors[table] = ts;
      }
      hasChanges = true;
    };

    const collect = <T extends { id: string }>(
      map: Map<string, VersionedRow<T>>,
      table: keyof SyncCursorMap
    ) => {
      const upserted: T[] = [];
      const deletedIds: string[] = [];
      const prefix = `${userId}:`;
      for (const [k, row] of map.entries()) {
        if (!k.startsWith(prefix)) continue;
        if (!after(cursors[table], row.updatedAt)) continue;
        bump(table, row.updatedAt);
        if (row.deletedAt) deletedIds.push(k.slice(prefix.length));
        else upserted.push(clone(row.value));
      }
      return { upserted, deletedIds };
    };

    let profile: DeltaPullResult['profile'] = null;
    const profRow = this.profiles.get(userId);
    if (profRow && after(cursors.profiles, profRow.updatedAt)) {
      bump('profiles', profRow.updatedAt);
      profile = { settings: clone(profRow.value), updatedAt: profRow.updatedAt };
    }

    let weeklySchedule: WeeklySchedule | null = null;
    const schedRow = this.schedules.get(userId);
    if (schedRow && after(cursors.weekly_schedules, schedRow.updatedAt)) {
      bump('weekly_schedules', schedRow.updatedAt);
      weeklySchedule = clone(schedRow.value);
    }

    const favUpserted: string[] = [];
    const favDeleted: string[] = [];
    const favPrefix = `${userId}:`;
    for (const [k, row] of this.favorites.entries()) {
      if (!k.startsWith(favPrefix)) continue;
      if (!after(cursors.exercise_favorites, row.updatedAt)) continue;
      bump('exercise_favorites', row.updatedAt);
      if (row.deletedAt) favDeleted.push(k.slice(favPrefix.length));
      else favUpserted.push(row.value);
    }

    return {
      cursors: nextCursors,
      profile,
      exercises: collect(this.exercises, 'exercises'),
      favorites: { upsertedIds: favUpserted, deletedIds: favDeleted },
      workouts: collect(this.workouts, 'workouts'),
      templates: collect(this.templates, 'workout_templates'),
      programs: collect(this.programs, 'training_programs'),
      weeklySchedule,
      plannedWorkouts: collect(this.plannedWorkouts, 'planned_workouts'),
      dayRecords: collect(this.dayRecords, 'calendar_day_records'),
      bodyMetrics: collect(this.bodyMetrics, 'body_metrics'),
      hasChanges,
    };
  }

  async upsertActiveWorkout(params: {
    userId: string;
    deviceId: string;
    deviceLabel: string;
    state: ActiveWorkoutState;
  }): Promise<void> {
    this.callCounts.upsertActiveWorkout += 1;
    if (this.simulateOffline) return;
    const ts = this.nextIso();
    this.activeWorkouts.set(params.userId, {
      userId: params.userId,
      deviceId: params.deviceId,
      deviceLabel: params.deviceLabel,
      state: clone(params.state),
      lastUpdatedAt: params.state.lastUpdatedAt || ts,
      updatedAt: ts,
    });
  }

  async fetchActiveWorkout(userId: string): Promise<RemoteActiveWorkout | null> {
    this.callCounts.fetchActiveWorkout += 1;
    if (this.simulateOffline) return null;
    const found = this.activeWorkouts.get(userId);
    return found ? clone(found) : null;
  }

  async clearActiveWorkout(userId: string): Promise<void> {
    this.callCounts.clearActiveWorkout += 1;
    this.activeWorkouts.delete(userId);
  }
}
