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

export type TrackingMethod = 'reps' | 'weight_reps' | 'duration' | 'duration_reps';

export type ActivityType = 'walking' | 'running';
export type ActivitySource = 'manual' | 'web' | 'health-connect' | 'native';
export interface RoutePoint { latitude: number; longitude: number; timestamp: string; accuracy?: number; }
export interface ActivityRecord {
  id: string; date: string; type: ActivityType; startTime: string; endTime: string;
  duration: number; distance: number; steps?: number; activeCalories?: number;
  totalCalories?: number; averagePace?: number; averageSpeed?: number;
  route: RoutePoint[]; source: ActivitySource; metadata?: Record<string, unknown>;
}
export type HealthDataState = 'connected' | 'not-connected' | 'permission-required' | 'unavailable';
export interface ActivityDaySummary {
  date: string; steps?: number; activeMinutes?: number; activeCalories?: number;
  totalCalories?: number; distance?: number; walkingDistance?: number; runningDistance?: number;
  workoutMinutes?: number; workoutSessions?: number; averagePace?: number; averageSpeed?: number;
  heartRate?: number; source: ActivitySource | 'none';
}

export interface Exercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  type: ExerciseType;
  trackingMethod: TrackingMethod;
  equipment: string; // 'None', 'Dumbbells', 'Barbell', 'Pull-up Bar', 'Mat', 'Rope', etc.
  requiresWeight: boolean;
  requiresReps: boolean;
  requiresDuration: boolean;
  hasTimer: boolean;
  isCustom?: boolean;
  notes?: string;
}

export interface WorkoutSet {
  id: string;
  setNumber: number;
  weight?: number; // In user's preferred unit (kg or lb)
  reps?: number;
  duration?: number; // Duration in seconds
  completed: boolean;
  completedAt?: string;
  restDuration?: number; // Rest taken in seconds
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
  hasTimer: boolean;
  sets: WorkoutSet[];
  notes?: string;
}

export interface Workout {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD
  startTime: string; // ISO string
  endTime?: string;
  duration: number; // total duration in seconds
  exercises: WorkoutExercise[];
  totalSets: number;
  totalReps: number;
  totalVolume: number; // in kg/lbs (weight * reps for weighted sets)
  cardioDuration: number; // in seconds
  coreDuration: number; // in seconds
  rpe?: number; // Rate of Perceived Exertion: 1 - 10
  energy?: number; // 1 - 10
  mood?: number; // 1 - 10
  soreness?: number; // 1 - 10
  notes?: string;
  templateId?: string;
  plannedWorkoutId?: string;
  highlights?: {
    newPRs: number;
    mostRepsExercise?: string;
    longestHoldExercise?: string;
    highestVolumeExercise?: string;
  };
}

export interface PersonalRecord {
  id: string;
  exerciseId: string;
  exerciseName: string;
  muscleGroup: MuscleGroup;
  type: 'weight' | 'reps' | 'total_reps' | 'duration' | 'volume';
  value: number;
  unit: string;
  workoutId: string;
  date: string;
}

export interface UserSettings {
  name: string;
  age?: number;
  height?: number; // in cm
  weight?: number; // in kg
  preferredUnit: 'kg' | 'lb';
  defaultRestTime: number; // in seconds (e.g. 60)
  defaultWorkoutDuration: number; // in minutes (e.g. 45)
  theme: 'dark' | 'light';
  soundEnabled: boolean;
  hasCompletedOnboarding?: boolean;
  fitnessGoals?: string[];
  experienceLevel?: 'beginner' | 'intermediate' | 'advanced';
  trainingStyle?: string;
  availableEquipment?: string[];
}

// ==========================================
// BODY ANATOMY & MUSCLE ACTIVATION SYSTEM
// ==========================================

export type AnatomicalMuscle =
  // Front Body
  | 'chest'
  | 'front_delts'
  | 'biceps'
  | 'forearms'
  | 'abs'
  | 'obliques'
  | 'quads'
  | 'calves_front'
  // Back Body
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
  movementPattern?: 'push' | 'pull' | 'squat' | 'hinge' | 'lunge' | 'carry' | 'isolation' | 'cardio';
}

export interface MuscleActivationLevel {
  muscle: AnatomicalMuscle;
  label: string;
  view: 'front' | 'back';
  level: MuscleIntensity;
  score: number; // 0 - 100 percentage
  setsCount: number;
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

export interface ActiveWorkoutState {
  workout: Workout;
  currentExerciseIndex: number;
  isPaused: boolean;
  pausedDuration: number; // seconds accumulated in pause
  lastPauseTimestamp?: number;
}

// ==========================================
// NEW CALENDAR & PLANNING SYSTEM TYPES
// ==========================================

export type CalendarDayStatus =
  | 'completed'  // 🟢
  | 'rest'       // ⚪
  | 'recovery'   // 🔵
  | 'partial'    // 🟡
  | 'missed'     // 🔴
  | 'unplanned'; // ⚫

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

export type RestReason =
  | 'Recovery'
  | 'Planned rest'
  | 'Personal'
  | 'Other';

export interface CalendarDayRecord {
  id: string;
  date: string; // YYYY-MM-DD
  status: CalendarDayStatus;
  plannedWorkoutName?: string;
  plannedWorkoutId?: string;
  missedReason?: MissedReason;
  missedNotes?: string;
  restReason?: RestReason;
  restNotes?: string;
  recoveryNotes?: string;
  notes?: string;
}

export interface WorkoutTemplateExercise {
  exerciseId: string;
  exerciseName: string;
  muscleGroup: MuscleGroup;
  targetSets: number;
  targetReps?: number;
  targetWeight?: number;
  targetDuration?: number;
  restTime?: number; // in seconds
  notes?: string;
}

export interface WorkoutTemplate {
  id: string;
  name: string; // e.g. "FULL BODY A", "FULL BODY B", "UPPER BODY", "LOWER BODY", "CARDIO"
  description?: string;
  category?: 'full_body' | 'upper' | 'lower' | 'cardio' | 'custom';
  exercises: WorkoutTemplateExercise[];
  estimatedDurationMinutes?: number;
  isDefault?: boolean;
}

export type DayOfWeek = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';

export type ScheduleActionType = 'template' | 'custom_workout' | 'rest' | 'recovery' | 'optional' | 'none';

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

export interface PlannedWorkout {
  id: string;
  date: string; // YYYY-MM-DD
  workoutName: string;
  templateId?: string;
  exercises?: WorkoutTemplateExercise[];
  notes?: string;
  status: 'planned' | 'completed' | 'missed' | 'cancelled';
  missedReason?: MissedReason;
  missedNotes?: string;
  completedWorkoutId?: string;
}

export interface BodyMetric {
  id: string;
  date: string; // YYYY-MM-DD
  weight: number; // In preferredUnit (kg or lb)
  waist?: number; // in cm / in
  chest?: number;
  arms?: number;
  thighs?: number;
  notes?: string;
  createdAt: string;
}

export interface CalendarStatistics {
  planned: number;
  completed: number;
  missed: number;
  rest: number;
  recovery: number;
  partial: number;
  consistency: number; // Completed planned / total planned * 100
  currentWorkoutStreak: number;
  longestWorkoutStreak: number;
  currentConsistencyStreak: number;
}
