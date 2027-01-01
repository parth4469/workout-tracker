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

export type SyncTableName =
  | 'profiles'
  | 'exercises'
  | 'exercise_favorites'
  | 'workouts'
  | 'workout_templates'
  | 'training_programs'
  | 'weekly_schedules'
  | 'planned_workouts'
  | 'calendar_day_records'
  | 'body_metrics';

export type SyncCursorMap = Partial<Record<SyncTableName, string>>;

export interface SoftDeleteEntry {
  table: Exclude<SyncTableName, 'profiles' | 'weekly_schedules'>;
  id: string;
  deletedAt: string;
}

export interface RemoteActiveWorkout {
  userId: string;
  deviceId: string;
  deviceLabel: string | null;
  state: ActiveWorkoutState;
  lastUpdatedAt: string;
  updatedAt: string;
}

export interface DeviceRegistration {
  id: string;
  platform: 'web' | 'android' | 'ios';
  deviceLabel: string;
  lastSeenAt: string;
  lastSyncedAt?: string | null;
}

export interface DeltaPullResult {
  cursors: SyncCursorMap;
  profile: { settings: Partial<UserSettings>; updatedAt: string } | null;
  exercises: { upserted: Exercise[]; deletedIds: string[] };
  favorites: { upsertedIds: string[]; deletedIds: string[] };
  workouts: { upserted: Workout[]; deletedIds: string[] };
  templates: { upserted: WorkoutTemplate[]; deletedIds: string[] };
  programs: { upserted: TrainingProgram[]; deletedIds: string[] };
  weeklySchedule: WeeklySchedule | null;
  plannedWorkouts: { upserted: PlannedWorkout[]; deletedIds: string[] };
  dayRecords: { upserted: CalendarDayRecord[]; deletedIds: string[] };
  bodyMetrics: { upserted: BodyMetric[]; deletedIds: string[] };
  hasChanges: boolean;
}

export interface RelationalSyncProvider {
  isConfigured(): boolean;
  pushSnapshotToTables(params: {
    userId: string;
    email?: string;
    snapshot: KineticPersistedSnapshot;
    favoriteExerciseIds: string[];
    tombstones: SoftDeleteEntry[];
    device?: DeviceRegistration;
  }): Promise<{ ok: true; syncedAt: string } | { ok: false; error: string }>;
  pullDelta(params: {
    userId: string;
    cursors: SyncCursorMap;
  }): Promise<DeltaPullResult>;
  upsertActiveWorkout(params: {
    userId: string;
    deviceId: string;
    deviceLabel: string;
    state: ActiveWorkoutState;
  }): Promise<void>;
  fetchActiveWorkout(userId: string): Promise<RemoteActiveWorkout | null>;
  clearActiveWorkout(userId: string): Promise<void>;
  subscribeToRealtime?(userId: string, onChange: () => void): () => void;
}
