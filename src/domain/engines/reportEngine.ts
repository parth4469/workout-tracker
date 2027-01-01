import {
  BodyMetric,
  CalendarDayRecord,
  CalendarStatistics,
  Exercise,
  MusclePeriodStatus,
  PersonalRecord,
  PlannedWorkout,
  UserSettings,
  WeeklySchedule,
  Workout,
  WorkoutAnatomySummary,
} from '../models/workout';
import { calculateNormalizedWorkoutVolume, roundTo } from '../calculations/unitsAndMetrics';
import { calculatePeriodAnatomy, calculateWorkoutAnatomy } from './anatomyEngine';
import {
  AthleteBiometrics,
  calculateWorkoutCalories,
  resolveAthleteBiometrics,
  WorkoutCalorieBreakdown,
} from './calorieEngine';
import { calculateCalendarStatistics } from './calendarEngine';
import { getTodayDateString } from '../../utils/formatters';

export interface PerformanceReportPayload {
  generatedAt: string;
  athleteName: string;
  preferredUnit: 'kg' | 'lb';
  dateRange: { from: string; to: string };
  biometrics: AthleteBiometrics;
  summary: {
    totalWorkouts: number;
    totalSets: number;
    totalReps: number;
    totalVolume: number;
    totalDurationMinutes: number;
    totalCalories: number;
    averageCaloriesPerSession: number;
    estimatedBmr: number;
    averageRpe: number | null;
  };
  calendarStats: CalendarStatistics;
  personalRecords: PersonalRecord[];
  muscleReadiness: MusclePeriodStatus[];
  latestWorkoutAnatomy: WorkoutAnatomySummary | null;
  sessionBreakdowns: WorkoutCalorieBreakdown[];
  workouts: Workout[];
}

export function buildPerformanceReportPayload(input: {
  workouts: Workout[];
  exercises: Exercise[];
  personalRecords: PersonalRecord[];
  settings: UserSettings;
  bodyMetrics?: BodyMetric[];
  plannedWorkouts: PlannedWorkout[];
  dayRecords: CalendarDayRecord[];
  weeklySchedule: WeeklySchedule;
  dateRange?: { from?: string; to?: string };
  referenceToday?: string;
}): PerformanceReportPayload {
  const unit = input.settings.preferredUnit || 'kg';
  const today = input.referenceToday || getTodayDateString();
  const valid = (input.workouts || []).filter((w) => w && w.status !== 'cancelled');
  const biometrics = resolveAthleteBiometrics(input.settings, input.bodyMetrics);

  const filtered = valid
    .filter((w) => {
      if (input.dateRange?.from && w.date < input.dateRange.from) return false;
      if (input.dateRange?.to && w.date > input.dateRange.to) return false;
      return true;
    })
    .sort((a, b) => a.date.localeCompare(b.date));

  const totalVolume = roundTo(
    filtered.reduce((sum, w) => sum + calculateNormalizedWorkoutVolume(w, unit), 0),
    1
  );
  const totalSets = filtered.reduce((sum, w) => sum + (w.totalSets || 0), 0);
  const totalReps = filtered.reduce((sum, w) => sum + (w.totalReps || 0), 0);
  const totalDurationMinutes = Math.round(
    filtered.reduce((sum, w) => sum + (w.duration || 0), 0) / 60
  );

  const sessionBreakdowns = filtered.map((w) =>
    calculateWorkoutCalories(w, input.exercises, input.settings, input.bodyMetrics)
  );
  const totalCalories =
    sessionBreakdowns.reduce((sum, s) => sum + Math.round(s.totalCalories * 10), 0) / 10;
  const averageCaloriesPerSession =
    filtered.length > 0 ? roundTo(totalCalories / filtered.length, 1) : 0;

  const rpes = filtered.map((w) => w.rpe).filter((v): v is number => typeof v === 'number');
  const averageRpe =
    rpes.length > 0 ? roundTo(rpes.reduce((a, b) => a + b, 0) / rpes.length, 1) : null;

  const calendarStats = calculateCalendarStatistics(
    valid,
    input.plannedWorkouts,
    input.dayRecords,
    input.weeklySchedule,
    input.dateRange?.from,
    input.dateRange?.to || today,
    today
  );

  const periodAnatomy = calculatePeriodAnatomy(valid, {
    catalog: input.exercises,
    referenceDate: today,
    windowDays: 7,
    targetUnit: unit,
  });

  const latest = filtered.length > 0 ? filtered[filtered.length - 1] : null;
  const latestWorkoutAnatomy = latest
    ? calculateWorkoutAnatomy(latest, {
        catalog: input.exercises,
        settings: input.settings,
        bodyMetrics: input.bodyMetrics,
        targetUnit: unit,
      })
    : null;

  const fromDate = input.dateRange?.from || filtered[0]?.date || today;
  const toDate = input.dateRange?.to || filtered[filtered.length - 1]?.date || today;

  return {
    generatedAt: new Date().toISOString(),
    athleteName: input.settings.name || 'Athlete',
    preferredUnit: unit,
    dateRange: { from: fromDate, to: toDate },
    biometrics,
    summary: {
      totalWorkouts: filtered.length,
      totalSets,
      totalReps,
      totalVolume,
      totalDurationMinutes,
      totalCalories,
      averageCaloriesPerSession,
      estimatedBmr: biometrics.bmr,
      averageRpe,
    },
    calendarStats,
    personalRecords: input.personalRecords,
    muscleReadiness: Object.values(periodAnatomy),
    latestWorkoutAnatomy,
    sessionBreakdowns,
    workouts: filtered,
  };
}
