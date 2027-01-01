// ============================================================================
// KINETIC UNIFIED DOMAIN MODELS
// Pure TypeScript contracts shared across engines, storage, store, and UI.
// ============================================================================

export type WeightUnit = 'kg' | 'lb';
export type DistanceUnit = 'm' | 'km' | 'mi';

export type MuscleGroup =
  | 'Chest'
  | 'Back'
  | 'Shoulders'
  | 'Biceps'
  | 'Triceps'
  | 'Legs'
  | 'Core'
  | 'Cardio'
  | 'Full Body';

export type ExerciseType = 'bodyweight' | 'weighted' | 'timed' | 'hybrid' | 'cardio';
export type TrackingMethod =
  | 'reps'
  | 'weight_reps'
  | 'duration'
  | 'duration_reps'
  | 'distance_duration';

export type MovementPattern =
  | 'push'
  | 'pull'
  | 'squat'
  | 'hinge'
  | 'lunge'
  | 'carry'
  | 'isolation'
  | 'cardio';

export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';

export type AnatomicalMuscle =
  // Anterior / Front View
  | 'chest'
  | 'front_delts'
  | 'biceps'
  | 'forearms'
  | 'abs'
  | 'obliques'
  | 'quads'
  | 'calves_front'
  // Posterior / Back View
  | 'traps'
  | 'rear_delts'
  | 'lats'
  | 'triceps'
  | 'lower_back'
  | 'glutes'
  | 'hamstrings'
  | 'calves_back';

export type MuscleIntensity = 'high' | 'medium' | 'low';

export interface ExerciseAnatomyMapping {
  primaryMuscles: AnatomicalMuscle[];
  secondaryMuscles: AnatomicalMuscle[];
  movementPattern?: MovementPattern;
}

// ----------------------------------------------------------------------------
// Exercise Library
// ----------------------------------------------------------------------------

export interface Exercise {
  id: string;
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
  primaryMuscles?: AnatomicalMuscle[];
  secondaryMuscles?: AnatomicalMuscle[];
  instructions?: string[];
  variations?: string[];
  substitutions?: string[]; // Alternative exercise IDs
  defaultRestSeconds?: number;
  requiresWeight: boolean;
  requiresReps: boolean;
  requiresDuration: boolean;
  requiresDistance?: boolean;
  hasTimer: boolean;
  isCustom?: boolean;
  notes?: string;
}

// ----------------------------------------------------------------------------
// Workouts & Active Session State Machine
// ----------------------------------------------------------------------------

export type WorkoutSetType = 'warmup' | 'working' | 'dropset' | 'failure';

export interface WorkoutSet {
  id: string;
  setNumber: number;
  type: WorkoutSetType;
  weight?: number; // Stored in workout's unit (default kg or user's unit)
  reps?: number;
  duration?: number; // Seconds
  distance?: number; // Meters
  rpe?: number; // 1 - 10 Rate of Perceived Exertion
  completed: boolean;
  completedAt?: string;
  restDuration?: number; // Planned/taken rest in seconds
  notes?: string;
  isPR?: boolean;
  prBadges?: string[];
}

export interface WorkoutExercise {
  id: string;
  exerciseId: string;
  exerciseName: string;
  muscleGroup: MuscleGroup;
  trackingMethod: TrackingMethod;
  requiresWeight: boolean;
  requiresReps: boolean;
  requiresDuration: boolean;
  requiresDistance?: boolean;
  hasTimer: boolean;
  sets: WorkoutSet[];
  notes?: string;
  substitutedFromId?: string;
}

export type WorkoutStatus = 'in_progress' | 'completed' | 'cancelled';

export interface WorkoutHighlights {
  newPRs: number;
  mostRepsExercise?: string;
  longestHoldExercise?: string;
  highestVolumeExercise?: string;
  highestVolumeValue?: number;
}

export interface Workout {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD local date key
  startTime: string; // ISO timestamp
  endTime?: string; // ISO timestamp
  status: WorkoutStatus;
  unit: WeightUnit; // Authoritative weight unit at time of logging
  duration: number; // Net active seconds
  exercises: WorkoutExercise[];
  totalSets: number; // Completed sets count
  totalReps: number;
  totalVolume: number; // Total tonnage in workout.unit
  totalDistance?: number; // Meters
  cardioDuration: number; // Seconds
  coreDuration: number; // Seconds
  rpe?: number;
  energy?: number;
  mood?: number;
  soreness?: number;
  notes?: string;
  templateId?: string;
  programId?: string;
  plannedWorkoutId?: string;
  highlights?: WorkoutHighlights;
}

export interface ActiveRestTimer {
  startedAt: string; // ISO timestamp
  durationSeconds: number;
  exerciseId?: string;
}

export interface ActiveWorkoutState {
  workout: Workout;
  currentExerciseIndex: number;
  isPaused: boolean;
  pausedDuration: number; // Accumulated pause seconds
  lastPauseTimestamp?: number; // Epoch ms when paused
  restTimer?: ActiveRestTimer;
  lastUpdatedAt: string; // ISO timestamp for crash/refresh recovery checks
}

// ----------------------------------------------------------------------------
// Personal Records
// ----------------------------------------------------------------------------

export type PersonalRecordType =
  | 'weight'
  | 'reps'
  | 'total_reps'
  | 'estimated_1rm'
  | 'volume'
  | 'duration'
  | 'distance';

export interface PersonalRecord {
  id: string;
  exerciseId: string;
  exerciseName: string;
  muscleGroup: MuscleGroup;
  type: PersonalRecordType;
  value: number;
  unit: string;
  workoutId: string;
  date: string;
  achievedAt: string;
  previousValue?: number;
  repsAtRecord?: number;
  weightAtRecord?: number;
  formula?: 'epley' | 'brzycki';
}

// ----------------------------------------------------------------------------
// Interactive Anatomy & Fatigue Modeling
// ----------------------------------------------------------------------------

export interface MuscleActivationLevel {
  muscle: AnatomicalMuscle;
  label: string;
  view: 'front' | 'back';
  level: MuscleIntensity;
  score: number; // 0 - 100
  setsCount: number;
  volumeLoad: number;
  isPrimary: boolean;
}

export interface WorkoutAnatomySummary {
  primaryMuscles: AnatomicalMuscle[];
  secondaryMuscles: AnatomicalMuscle[];
  activationMap: Record<AnatomicalMuscle, MuscleActivationLevel>;
  topMuscles: MuscleActivationLevel[];
  frontActivationCount: number;
  backActivationCount: number;
  totalVolume: number;
  estimatedCalories: number;
  sessionInsight: string;
}

export interface MusclePeriodStatus {
  muscle: AnatomicalMuscle;
  label: string;
  view: 'front' | 'back';
  weeklySets: number;
  weeklyVolume: number;
  frequencySessions: number;
  lastTrainedDate: string | null;
  daysSinceLastTrained: number | null;
  fatigueLevel: 'fresh' | 'recovering' | 'fatigued';
  readinessScore: number; // 0 - 100
}

// ----------------------------------------------------------------------------
// Templates, Training Programs & Calendar Planning
// ----------------------------------------------------------------------------

export interface WorkoutTemplateExercise {
  exerciseId: string;
  exerciseName: string;
  muscleGroup: MuscleGroup;
  targetSets: number;
  targetReps?: number;
  targetWeight?: number;
  targetDuration?: number;
  targetDistance?: number;
  restTime?: number;
  notes?: string;
}

export interface WorkoutTemplate {
  id: string;
  name: string;
  description?: string;
  category?: 'full_body' | 'upper' | 'lower' | 'cardio' | 'custom';
  exercises: WorkoutTemplateExercise[];
  estimatedDurationMinutes?: number;
  isDefault?: boolean;
}

export type DayOfWeek =
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday'
  | 'Sunday';

export type ScheduleActionType =
  | 'template'
  | 'custom_workout'
  | 'rest'
  | 'recovery'
  | 'optional'
  | 'none';

export interface DayScheduleConfig {
  dayOfWeek: DayOfWeek;
  action: ScheduleActionType;
  templateId?: string;
  templateName?: string;
  customWorkoutName?: string;
  notes?: string;
}

export interface WeeklySchedule {
  enabled: boolean;
  repeatWeekly: boolean;
  days: Record<DayOfWeek, DayScheduleConfig>;
  updatedAt: string;
}

export type ProgramGoal =
  | 'strength'
  | 'hypertrophy'
  | 'endurance'
  | 'fat_loss'
  | 'general_fitness';

export interface TrainingProgram {
  id: string;
  name: string;
  description: string;
  goal: ProgramGoal;
  level: DifficultyLevel;
  durationWeeks: number;
  daysPerWeek: number;
  templateIds: string[];
  weeklySplit: Record<DayOfWeek, DayScheduleConfig>;
  currentWeek: number;
  startedAt?: string;
  isActive?: boolean;
  isDefault?: boolean;
}

export type CalendarDayStatus =
  | 'completed'
  | 'rest'
  | 'recovery'
  | 'partial'
  | 'missed'
  | 'scheduled'
  | 'unplanned';

export type MissedReason =
  | 'Busy'
  | 'College'
  | 'Work'
  | 'Travel'
  | 'Tired'
  | 'Sore'
  | 'Sick'
  | 'No time'
  | 'Motivation'
  | 'Other';

export type RestReason = 'Recovery' | 'Planned rest' | 'Personal' | 'Other';

export interface CalendarDayRecord {
  id: string;
  date: string; // YYYY-MM-DD
  status: CalendarDayStatus;
  plannedWorkoutName?: string;
  plannedWorkoutId?: string;
  rescheduledFrom?: string; // Original YYYY-MM-DD if moved
  rescheduledTo?: string;
  missedReason?: MissedReason;
  missedNotes?: string;
  restReason?: RestReason;
  restNotes?: string;
  recoveryNotes?: string;
  notes?: string;
}

export interface PlannedWorkout {
  id: string;
  date: string;
  workoutName: string;
  templateId?: string;
  programId?: string;
  exercises?: WorkoutTemplateExercise[];
  notes?: string;
  status: 'planned' | 'completed' | 'missed' | 'cancelled' | 'rescheduled';
  rescheduledFrom?: string;
  missedReason?: MissedReason;
  missedNotes?: string;
  completedWorkoutId?: string;
}

export interface CalendarStatistics {
  planned: number;
  completed: number;
  missed: number;
  rest: number;
  recovery: number;
  partial: number;
  consistency: number;
  currentWorkoutStreak: number;
  longestWorkoutStreak: number;
  currentConsistencyStreak: number;
}

// ----------------------------------------------------------------------------
// Body Metrics & Activity Tracking
// ----------------------------------------------------------------------------

export interface BodyMetric {
  id: string;
  date: string; // YYYY-MM-DD
  weight: number;
  unit?: WeightUnit;
  waist?: number;
  chest?: number;
  arms?: number;
  thighs?: number;
  bodyFatPercent?: number;
  notes?: string;
  createdAt: string;
}

export type ActivityType = 'walking' | 'running' | 'cycling' | 'steps';
export type ActivitySource = 'manual' | 'web' | 'health-connect' | 'native';

export interface RoutePoint {
  latitude: number;
  longitude: number;
  timestamp: string;
  accuracy?: number;
}

export interface ActivityRecord {
  id: string;
  date: string; // YYYY-MM-DD
  type: ActivityType;
  startTime: string;
  endTime: string;
  duration: number; // Seconds
  distance: number; // Meters
  steps?: number;
  activeCalories?: number;
  totalCalories?: number;
  averagePace?: number; // sec/km
  averageSpeed?: number; // km/h
  route: RoutePoint[];
  source: ActivitySource;
  metadata?: Record<string, unknown>;
}

export type HealthDataState =
  | 'connected'
  | 'not-connected'
  | 'permission-required'
  | 'unavailable';

export interface ActivityDaySummary {
  date: string;
  steps?: number;
  activeMinutes?: number;
  activeCalories?: number;
  totalCalories?: number;
  distance?: number;
  walkingDistance?: number;
  runningDistance?: number;
  cyclingDistance?: number;
  workoutMinutes?: number;
  workoutSessions?: number;
  averagePace?: number;
  averageSpeed?: number;
  heartRate?: number;
  source: ActivitySource | 'none';
}

// ----------------------------------------------------------------------------
// Athlete Profile, Preferences & Auth Contracts
// ----------------------------------------------------------------------------

export interface UserSettings {
  name: string;
  age?: number;
  height?: number; // cm
  weight?: number; // kg
  preferredUnit: WeightUnit;
  defaultRestTime: number; // seconds
  defaultWorkoutDuration: number; // minutes
  weeklyWorkoutTarget: number; // days per week
  theme: 'dark';
  soundEnabled: boolean;
  reducedMotionPreference: 'system' | 'reduce' | 'full';
  hasCompletedOnboarding: boolean;
  fitnessGoals: string[];
  experienceLevel: DifficultyLevel;
  trainingStyle: string;
  availableEquipment: string[];
  weekStartsOnMonday?: boolean;
}

export interface AuthSession {
  userId: string;
  mode: 'local' | 'guest' | 'cloud';
  provider?: 'email' | 'google' | 'google-prototype' | 'guest';
  displayName: string;
  email?: string;
  /** Non-reversible local credential verifier (never stores plaintext passwords) */
  credentialDigest?: string;
  isAuthenticated: boolean;
  createdAt: string;
  lastActiveAt: string;
}
