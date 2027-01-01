import {
  CalendarDayRecord,
  MuscleGroup,
  PersonalRecord,
  PlannedWorkout,
  WeeklySchedule,
  WeightUnit,
  Workout,
} from '../models/workout';
import {
  calculateEstimated1RM,
  calculateNormalizedWorkoutVolume,
  convertWeight,
  roundTo,
} from '../calculations/unitsAndMetrics';
import {
  addDaysToDateKey,
  getTodayDateString,
  parseLocalDateKey,
} from '../../utils/formatters';
import { calculateCalendarStatistics, resolveCalendarDayStatus } from './calendarEngine';

export interface DailyVolumePoint {
  date: string;
  dayLabel: string;
  volume: number;
  sets: number;
  sessions: number;
  durationMinutes: number;
}

export interface ExerciseProgressionPoint {
  date: string;
  workoutId: string;
  maxWeight: number;
  estimated1RM: number | null;
  totalVolume: number;
  maxReps: number;
}

export interface PeriodComparison {
  currentSessions: number;
  previousSessions: number;
  sessionsDelta: number;
  currentVolume: number;
  previousVolume: number;
  volumeDeltaPercent: number;
  currentMinutes: number;
  previousMinutes: number;
}

export interface DashboardSnapshot {
  todayDate: string;
  todayStatus: ReturnType<typeof resolveCalendarDayStatus>;
  weeklyVolume: number;
  weeklySessions: number;
  weeklySets: number;
  weeklyMinutes: number;
  adherencePercent: number;
  currentStreak: number;
  longestStreak: number;
  dailyBars: DailyVolumePoint[];
  recentWorkouts: Workout[];
}

const SHORT_DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function getWeeklyVolumeSeries(
  workouts: Workout[],
  targetUnit: WeightUnit = 'kg',
  endDate: string = getTodayDateString(),
  daysCount: number = 7
): DailyVolumePoint[] {
  const startDate = addDaysToDateKey(endDate, -(daysCount - 1));
  const points: DailyVolumePoint[] = [];

  for (let i = 0; i < daysCount; i++) {
    const dateKey = addDaysToDateKey(startDate, i);
    const dayWorkouts = (workouts || []).filter(
      (w) => w && w.status !== 'cancelled' && w.date === dateKey
    );

    const volume = dayWorkouts.reduce(
      (acc, w) => acc + calculateNormalizedWorkoutVolume(w, targetUnit),
      0
    );
    const sets = dayWorkouts.reduce((acc, w) => acc + (w.totalSets || 0), 0);
    const durationMinutes = Math.round(
      dayWorkouts.reduce((acc, w) => acc + (w.duration || 0), 0) / 60
    );
    const dt = parseLocalDateKey(dateKey);

    points.push({
      date: dateKey,
      dayLabel: SHORT_DAYS[dt.getDay()],
      volume: roundTo(volume, 1),
      sets,
      sessions: dayWorkouts.length,
      durationMinutes,
    });
  }

  return points;
}

export function getMuscleGroupVolumeDistribution(
  workouts: Workout[],
  targetUnit: WeightUnit = 'kg'
): Array<{ muscleGroup: MuscleGroup; sets: number; volume: number; sharePercent: number }> {
  const buckets = new Map<MuscleGroup, { sets: number; volume: number }>();

  for (const w of workouts || []) {
    if (!w || w.status === 'cancelled') continue;
    const fromUnit = w.unit || 'kg';

    for (const ex of w.exercises || []) {
      if (!ex) continue;
      const entry = buckets.get(ex.muscleGroup) || { sets: 0, volume: 0 };

      for (const s of ex.sets || []) {
        if (!s || !s.completed) continue;
        entry.sets += 1;
        if (s.weight && s.reps) {
          entry.volume += convertWeight(s.weight, fromUnit, targetUnit, 1) * s.reps;
        }
      }
      buckets.set(ex.muscleGroup, entry);
    }
  }

  const totalSets = Array.from(buckets.values()).reduce((sum, item) => sum + item.sets, 0);

  return Array.from(buckets.entries())
    .map(([muscleGroup, stats]) => ({
      muscleGroup,
      sets: stats.sets,
      volume: roundTo(stats.volume, 1),
      sharePercent: totalSets > 0 ? Math.round((stats.sets / totalSets) * 100) : 0,
    }))
    .sort((a, b) => b.sets - a.sets || b.volume - a.volume);
}

export function getExerciseProgressionSeries(
  exerciseId: string,
  workouts: Workout[],
  targetUnit: WeightUnit = 'kg'
): ExerciseProgressionPoint[] {
  const sorted = [...(workouts || [])]
    .filter((w) => w && w.status !== 'cancelled')
    .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));

  const series: ExerciseProgressionPoint[] = [];

  for (const w of sorted) {
    const matched = (w.exercises || []).filter((e) => e && e.exerciseId === exerciseId);
    if (matched.length === 0) continue;

    const fromUnit = w.unit || 'kg';
    let maxWeight = 0;
    let maxReps = 0;
    let totalVolume = 0;
    let bestE1RM: number | null = null;

    for (const ex of matched) {
      for (const s of ex.sets || []) {
        if (!s || !s.completed) continue;
        const wConv = s.weight && s.weight > 0 ? convertWeight(s.weight, fromUnit, targetUnit, 1) : 0;
        if (s.type !== 'warmup' && wConv > maxWeight) maxWeight = wConv;
        if (s.reps && s.reps > maxReps) maxReps = s.reps;
        if (wConv > 0 && s.reps) totalVolume += wConv * s.reps;
        if (s.type !== 'warmup' && wConv > 0 && s.reps) {
          const e1rm = calculateEstimated1RM(wConv, s.reps, 'epley');
          if (e1rm !== null && (bestE1RM === null || e1rm > bestE1RM)) {
            bestE1RM = e1rm;
          }
        }
      }
    }

    series.push({
      date: w.date,
      workoutId: w.id,
      maxWeight: roundTo(maxWeight, 1),
      estimated1RM: bestE1RM,
      totalVolume: roundTo(totalVolume, 1),
      maxReps,
    });
  }

  return series;
}

export function compareWorkoutPeriods(
  workouts: Workout[],
  currentStart: string,
  currentEnd: string,
  previousStart: string,
  previousEnd: string,
  targetUnit: WeightUnit = 'kg'
): PeriodComparison {
  const summarize = (start: string, end: string) => {
    const slice = (workouts || []).filter(
      (w) => w && w.status !== 'cancelled' && w.date >= start && w.date <= end
    );
    const volume = slice.reduce(
      (acc, w) => acc + calculateNormalizedWorkoutVolume(w, targetUnit),
      0
    );
    const minutes = Math.round(slice.reduce((acc, w) => acc + (w.duration || 0), 0) / 60);
    return { sessions: slice.length, volume: roundTo(volume, 1), minutes };
  };

  const curr = summarize(currentStart, currentEnd);
  const prev = summarize(previousStart, previousEnd);
  const volumeDeltaPercent =
    prev.volume > 0 ? Math.round(((curr.volume - prev.volume) / prev.volume) * 100) : curr.volume > 0 ? 100 : 0;

  return {
    currentSessions: curr.sessions,
    previousSessions: prev.sessions,
    sessionsDelta: curr.sessions - prev.sessions,
    currentVolume: curr.volume,
    previousVolume: prev.volume,
    volumeDeltaPercent,
    currentMinutes: curr.minutes,
    previousMinutes: prev.minutes,
  };
}

export interface WeeklyAdherenceMetrics {
  weeklyTarget: number;
  completedThisWeek: number;
  plannedThisWeek: number;
  completedPlannedThisWeek: number;
  missedThisWeek: number;
  adherencePercent: number;
  targetProgressPercent: number;
}

/**
 * Computes Monday–Sunday weekly adherence strictly honoring:
 * future scheduled days are neither missed nor completed.
 */
export function getWeeklyAdherence(params: {
  workouts: Workout[];
  plannedWorkouts: PlannedWorkout[];
  dayRecords: CalendarDayRecord[];
  schedule: WeeklySchedule;
  weeklyTarget?: number;
  referenceToday?: string;
}): WeeklyAdherenceMetrics {
  const today = params.referenceToday || getTodayDateString();
  const dt = parseLocalDateKey(today);
  const dow = dt.getDay(); // 0=Sun..6=Sat
  const offsetToMonday = dow === 0 ? 6 : dow - 1;
  const weekStart = addDaysToDateKey(today, -offsetToMonday);

  let completedThisWeek = 0;
  let plannedThisWeek = 0;
  let completedPlannedThisWeek = 0;
  let missedThisWeek = 0;

  for (let i = 0; i < 7; i++) {
    const dateKey = addDaysToDateKey(weekStart, i);
    const resolved = resolveCalendarDayStatus(
      dateKey,
      params.workouts,
      params.plannedWorkouts,
      params.dayRecords,
      params.schedule,
      today
    );

    const hasSchedulePlan = Boolean(
      resolved.scheduledTemplateName ||
        resolved.plannedWorkout ||
        resolved.status === 'scheduled' ||
        resolved.status === 'missed'
    );

    if (resolved.status === 'completed') {
      completedThisWeek += 1;
      if (hasSchedulePlan) {
        plannedThisWeek += 1;
        completedPlannedThisWeek += 1;
      }
    } else if (resolved.status === 'missed') {
      plannedThisWeek += 1;
      missedThisWeek += 1;
    } else if (resolved.status === 'scheduled') {
      plannedThisWeek += 1;
    }
  }

  const target = Math.max(1, params.weeklyTarget ?? 3);
  const pastOrTodayPlanned = completedPlannedThisWeek + missedThisWeek;
  const adherencePercent =
    pastOrTodayPlanned > 0
      ? Math.round((completedPlannedThisWeek / pastOrTodayPlanned) * 100)
      : completedThisWeek > 0
        ? 100
        : 0;
  const targetProgressPercent = Math.min(100, Math.round((completedThisWeek / target) * 100));

  return {
    weeklyTarget: target,
    completedThisWeek,
    plannedThisWeek,
    completedPlannedThisWeek,
    missedThisWeek,
    adherencePercent,
    targetProgressPercent,
  };
}

export function buildDashboardSnapshot(params: {
  workouts: Workout[];
  plannedWorkouts: PlannedWorkout[];
  dayRecords: CalendarDayRecord[];
  schedule: WeeklySchedule;
  personalRecords: PersonalRecord[];
  targetUnit: WeightUnit;
  todayDate?: string;
}): DashboardSnapshot {
  const todayDate = params.todayDate || getTodayDateString();
  const dailyBars = getWeeklyVolumeSeries(params.workouts, params.targetUnit, todayDate, 7);

  const weeklyVolume = roundTo(
    dailyBars.reduce((acc, b) => acc + b.volume, 0),
    1
  );
  const weeklySessions = dailyBars.reduce((acc, b) => acc + b.sessions, 0);
  const weeklySets = dailyBars.reduce((acc, b) => acc + b.sets, 0);
  const weeklyMinutes = dailyBars.reduce((acc, b) => acc + b.durationMinutes, 0);

  const calStats = calculateCalendarStatistics(
    params.workouts,
    params.plannedWorkouts,
    params.dayRecords,
    params.schedule,
    undefined,
    todayDate,
    todayDate
  );

  const todayStatus = resolveCalendarDayStatus(
    todayDate,
    params.workouts,
    params.plannedWorkouts,
    params.dayRecords,
    params.schedule,
    todayDate
  );

  const recentWorkouts = [...(params.workouts || [])]
    .filter((w) => w && w.status !== 'cancelled')
    .sort((a, b) => b.date.localeCompare(a.date) || b.startTime.localeCompare(a.startTime))
    .slice(0, 5);

  return {
    todayDate,
    todayStatus,
    weeklyVolume,
    weeklySessions,
    weeklySets,
    weeklyMinutes,
    adherencePercent: calStats.consistency,
    currentStreak: calStats.currentWorkoutStreak,
    longestStreak: calStats.longestWorkoutStreak,
    dailyBars,
    recentWorkouts,
  };
}
