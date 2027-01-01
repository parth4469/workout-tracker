import {
  CalendarDayRecord,
  CalendarDayStatus,
  CalendarStatistics,
  DayOfWeek,
  PlannedWorkout,
  WeeklySchedule,
  Workout,
} from '../models/workout';
import {
  addDaysToDateKey,
  getTodayDateString,
  parseLocalDateKey,
  toLocalDateKey,
} from '../../utils/formatters';

const DAYS_OF_WEEK: DayOfWeek[] = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export interface ResolvedDayStatus {
  date: string;
  status: CalendarDayStatus;
  workout?: Workout;
  plannedWorkout?: PlannedWorkout;
  dayRecord?: CalendarDayRecord;
  isScheduledRest?: boolean;
  isScheduledRecovery?: boolean;
  scheduledTemplateId?: string;
  scheduledTemplateName?: string;
}

export interface CalendarGridCell {
  date: string;
  dayNumber: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  resolved: ResolvedDayStatus;
}

export function getDayOfWeekFromDateKey(dateStr: string): DayOfWeek {
  const dt = parseLocalDateKey(dateStr);
  return DAYS_OF_WEEK[dt.getDay()];
}

export function isPastDateKey(dateStr: string, referenceToday: string = getTodayDateString()): boolean {
  return dateStr < referenceToday;
}

/**
 * Resolves authoritative day status while keeping planned vs completed strictly separate.
 * A day is only classified as `missed` when:
 * 1. A workout was planned (or explicitly marked missed), AND
 * 2. The day is strictly prior to `referenceToday`, AND
 * 3. No completed workout exists on that day.
 */
export function resolveCalendarDayStatus(
  dateStr: string,
  workouts: Workout[] = [],
  plannedWorkouts: PlannedWorkout[] = [],
  dayRecords: CalendarDayRecord[] = [],
  schedule?: WeeklySchedule,
  referenceToday: string = getTodayDateString()
): ResolvedDayStatus {
  const completedWorkout = (workouts || []).find(
    (w) => w && w.date === dateStr && w.status !== 'cancelled'
  );
  const dayRecord = (dayRecords || []).find((r) => r && r.date === dateStr);
  const planned = (plannedWorkouts || []).find(
    (p) => p && p.date === dateStr && p.status !== 'cancelled' && p.status !== 'rescheduled'
  );

  const dayOfWeek = getDayOfWeekFromDateKey(dateStr);
  const scheduleDay = schedule?.enabled ? schedule.days[dayOfWeek] : undefined;
  const isPast = isPastDateKey(dateStr, referenceToday);

  if (dayRecord) {
    if (dayRecord.status === 'rest') {
      return { date: dateStr, status: 'rest', dayRecord };
    }
    if (dayRecord.status === 'recovery') {
      return { date: dateStr, status: 'recovery', dayRecord };
    }
    if (dayRecord.status === 'missed') {
      return { date: dateStr, status: 'missed', dayRecord, plannedWorkout: planned };
    }
    if (dayRecord.status === 'partial') {
      return { date: dateStr, status: 'partial', workout: completedWorkout, dayRecord };
    }
  }

  if (completedWorkout) {
    return {
      date: dateStr,
      status: 'completed',
      workout: completedWorkout,
      dayRecord,
      plannedWorkout: planned,
    };
  }

  let hasPlannedWorkout = Boolean(planned);
  let plannedName = planned?.workoutName;
  let plannedTemplateId = planned?.templateId;

  if (
    !hasPlannedWorkout &&
    scheduleDay &&
    (scheduleDay.action === 'template' || scheduleDay.action === 'custom_workout')
  ) {
    hasPlannedWorkout = true;
    plannedName = scheduleDay.templateName || scheduleDay.customWorkoutName || 'Scheduled Workout';
    plannedTemplateId = scheduleDay.templateId;
  }

  if (!hasPlannedWorkout && scheduleDay) {
    if (scheduleDay.action === 'rest') {
      return { date: dateStr, status: 'rest', isScheduledRest: true };
    }
    if (scheduleDay.action === 'recovery') {
      return { date: dateStr, status: 'recovery', isScheduledRecovery: true };
    }
  }

  if (hasPlannedWorkout && isPast) {
    return {
      date: dateStr,
      status: 'missed',
      plannedWorkout: planned || {
        id: `auto-missed-${dateStr}`,
        date: dateStr,
        workoutName: plannedName || 'Planned Workout',
        templateId: plannedTemplateId,
        status: 'missed',
      },
      dayRecord,
    };
  }

  if (hasPlannedWorkout) {
    return {
      date: dateStr,
      status: 'scheduled',
      plannedWorkout: planned,
      scheduledTemplateId: plannedTemplateId,
      scheduledTemplateName: plannedName,
    };
  }

  return { date: dateStr, status: 'unplanned' };
}

/**
 * Generates a full Monday-first (default) or Sunday-first month matrix handling month boundaries safely.
 */
export function buildCalendarMonthGrid(
  year: number,
  monthZeroIndexed: number,
  workouts: Workout[],
  plannedWorkouts: PlannedWorkout[],
  dayRecords: CalendarDayRecord[],
  schedule?: WeeklySchedule,
  weekStartsOnMonday: boolean = true,
  referenceToday: string = getTodayDateString()
): CalendarGridCell[] {
  const firstOfMonth = new Date(year, monthZeroIndexed, 1);
  const firstDayDow = firstOfMonth.getDay(); // 0=Sun..6=Sat
  const offset = weekStartsOnMonday ? (firstDayDow === 0 ? 6 : firstDayDow - 1) : firstDayDow;

  const gridStartDate = new Date(year, monthZeroIndexed, 1 - offset);
  const daysInMonth = new Date(year, monthZeroIndexed + 1, 0).getDate();
  const totalCells = offset + daysInMonth > 35 ? 42 : 35;

  const cells: CalendarGridCell[] = [];
  for (let i = 0; i < totalCells; i++) {
    const dt = new Date(gridStartDate);
    dt.setDate(gridStartDate.getDate() + i);
    const dateKey = toLocalDateKey(dt);
    cells.push({
      date: dateKey,
      dayNumber: dt.getDate(),
      inCurrentMonth: dt.getMonth() === monthZeroIndexed && dt.getFullYear() === year,
      isToday: dateKey === referenceToday,
      resolved: resolveCalendarDayStatus(
        dateKey,
        workouts,
        plannedWorkouts,
        dayRecords,
        schedule,
        referenceToday
      ),
    });
  }
  return cells;
}

/**
 * Computes workout and consistency streaks (timezone-safe local date keys).
 */
export function calculateTrainingStreaks(
  workouts: Workout[],
  referenceToday: string = getTodayDateString()
): { currentWorkoutStreak: number; longestWorkoutStreak: number } {
  const validDates = Array.from(
    new Set(
      (workouts || [])
        .filter((w) => w && w.status !== 'cancelled' && w.date)
        .map((w) => w.date)
    )
  ).sort();

  if (validDates.length === 0) {
    return { currentWorkoutStreak: 0, longestWorkoutStreak: 0 };
  }

  let longest = 1;
  let running = 1;
  for (let i = 1; i < validDates.length; i++) {
    if (addDaysToDateKey(validDates[i - 1], 1) === validDates[i]) {
      running += 1;
      if (running > longest) longest = running;
    } else {
      running = 1;
    }
  }

  const yesterday = addDaysToDateKey(referenceToday, -1);
  const lastDate = validDates[validDates.length - 1];
  const current = lastDate === referenceToday || lastDate === yesterday ? running : 0;

  return { currentWorkoutStreak: current, longestWorkoutStreak: longest };
}

/**
 * Calculates adherence and status counts over `[startDate, endDate]`.
 * Excludes rest/recovery days from the consistency denominator.
 */
export function calculateCalendarStatistics(
  workouts: Workout[],
  plannedWorkouts: PlannedWorkout[],
  dayRecords: CalendarDayRecord[],
  schedule?: WeeklySchedule,
  startDate?: string,
  endDate?: string,
  referenceToday: string = getTodayDateString()
): CalendarStatistics {
  const allDates = [
    ...(workouts || []).map((w) => w.date),
    ...(plannedWorkouts || []).map((p) => p.date),
    ...(dayRecords || []).map((r) => r.date),
  ]
    .filter(Boolean)
    .sort();

  const resolvedStart =
    startDate ||
    (allDates.length > 0 && allDates[0] < referenceToday
      ? allDates[0]
      : addDaysToDateKey(referenceToday, -29));
  const resolvedEnd = endDate || referenceToday;

  let planned = 0;
  let completed = 0;
  let missed = 0;
  let rest = 0;
  let recovery = 0;
  let partial = 0;
  let completedOnPlanned = 0;
  let consistencyStreak = 0;

  let cursor = resolvedStart;
  let safetyCounter = 0;

  while (cursor <= resolvedEnd && safetyCounter < 4000) {
    safetyCounter += 1;
    const res = resolveCalendarDayStatus(
      cursor,
      workouts,
      plannedWorkouts,
      dayRecords,
      schedule,
      referenceToday
    );

    const dayAction = schedule?.enabled ? schedule.days[getDayOfWeekFromDateKey(cursor)]?.action : undefined;
    const wasPlannedDay =
      Boolean(res.plannedWorkout) ||
      dayAction === 'template' ||
      dayAction === 'custom_workout';

    if (res.status === 'completed') {
      completed += 1;
      if (wasPlannedDay) {
        planned += 1;
        completedOnPlanned += 1;
        consistencyStreak += 1;
      }
    } else if (res.status === 'partial') {
      partial += 1;
      planned += 1;
      consistencyStreak = 0;
    } else if (res.status === 'missed') {
      missed += 1;
      planned += 1;
      consistencyStreak = 0;
    } else if (res.status === 'rest') {
      rest += 1;
    } else if (res.status === 'recovery') {
      recovery += 1;
    }

    cursor = addDaysToDateKey(cursor, 1);
  }

  const consistency = planned > 0 ? Math.round((completedOnPlanned / planned) * 100) : 100;
  const streaks = calculateTrainingStreaks(workouts, referenceToday);

  return {
    planned,
    completed,
    missed,
    rest,
    recovery,
    partial,
    consistency,
    currentWorkoutStreak: streaks.currentWorkoutStreak,
    longestWorkoutStreak: streaks.longestWorkoutStreak,
    currentConsistencyStreak: consistencyStreak,
  };
}

/**
 * Reschedules a planned workout to a new date while leaving a clear audit trail.
 */
export function reschedulePlannedWorkout(
  plannedWorkouts: PlannedWorkout[],
  plannedWorkoutId: string,
  newDate: string
): PlannedWorkout[] {
  const existing = plannedWorkouts.find((p) => p.id === plannedWorkoutId);
  if (!existing) return plannedWorkouts;

  const updatedOriginal: PlannedWorkout = {
    ...existing,
    status: 'rescheduled',
  };

  const movedCopy: PlannedWorkout = {
    ...existing,
    id: `${existing.id}-moved-${newDate}`,
    date: newDate,
    status: 'planned',
    rescheduledFrom: existing.date,
  };

  return plannedWorkouts
    .map((p) => (p.id === plannedWorkoutId ? updatedOriginal : p))
    .concat(movedCopy);
}
