import {
  ActivityRecord,
  ActiveWorkoutState,
  AuthSession,
  BodyMetric,
  CalendarDayRecord,
  Exercise,
  PersonalRecord,
  PlannedWorkout,
  TrainingProgram,
  UserSettings,
  WeeklySchedule,
  Workout,
  WorkoutTemplate,
} from './workout';

export const KINETIC_SCHEMA_VERSION = 2;

export interface KineticPersistedSnapshot {
  schemaVersion: number;
  updatedAt: string;
  authSession: AuthSession;
  settings: UserSettings;
  exercises: Exercise[];
  workouts: Workout[];
  activeWorkout: ActiveWorkoutState | null;
  personalRecords: PersonalRecord[];
  templates: WorkoutTemplate[];
  programs: TrainingProgram[];
  weeklySchedule: WeeklySchedule;
  plannedWorkouts: PlannedWorkout[];
  dayRecords: CalendarDayRecord[];
  bodyMetrics: BodyMetric[];
  activities: ActivityRecord[];
  favoriteExerciseIds?: string[];
}

export interface StorageDiagnostic {
  schemaVersion: number;
  migratedFromLegacy: boolean;
  corruptedKeysRecovered: string[];
  workoutsCount: number;
  exercisesCount: number;
  programsCount: number;
  lastSavedAt: string;
}

export interface ImportValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  snapshot?: KineticPersistedSnapshot;
}
