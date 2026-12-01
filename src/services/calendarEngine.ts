import {
  Workout,
  CalendarDayStatus,
  CalendarDayRecord,
  PlannedWorkout,
  WeeklySchedule,
  MissedReason,
  CalendarStatistics,
  DayOfWeek,
} from '../types/workout';
import { storageService } from './storageService';

export class CalendarEngine {
  // Convert JS Date to YYYY-MM-DD local string
  toDateKey(date: Date): string {
    const y = date.getFullYear();
    const m = (date.getMonth() + 1).toString().padStart(2, '0');
    const d = date.getDate().toString().padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  getDayOfWeek(dateStr: string): DayOfWeek {
    const d = new Date(dateStr + 'T00:00:00');
    const days: DayOfWeek[] = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[d.getDay()];
  }

  isPastDate(dateStr: string): boolean {
    const today = this.toDateKey(new Date());
    return dateStr < today;
  }

  isToday(dateStr: string): boolean {
    const today = this.toDateKey(new Date());
    return dateStr === today;
  }

  // Calculate day status according to strict rules in Requirements 1, 3, 5, 6
  getDayStatus(
    dateStr: string,
    workouts: Workout[] = [],
    plannedWorkouts: PlannedWorkout[] = [],
    dayRecords: CalendarDayRecord[] = [],
    schedule?: WeeklySchedule
  ): {
    status: CalendarDayStatus;
    workout?: Workout;
    plannedWorkout?: PlannedWorkout;
    dayRecord?: CalendarDayRecord;
    isScheduledRest?: boolean;
    isScheduledRecovery?: boolean;
    scheduledTemplateName?: string;
  } {
    const workout = (workouts || []).find(w => w.date === dateStr);
    const dayRecord = (dayRecords || []).find(r => r.date === dateStr);
    const planned = (plannedWorkouts || []).find(p => p.date === dateStr);
    const dayOfWeek = this.getDayOfWeek(dateStr);
    const scheduleDay = schedule && schedule.enabled ? schedule.days[dayOfWeek] : null;

    const isPast = this.isPastDate(dateStr);
    const isToday = this.isToday(dateStr);

    // 1. If explicit day record exists with completed/partial/rest/recovery/missed
    if (dayRecord) {
      if (dayRecord.status === 'rest') {
        return { status: 'rest', dayRecord };
      }
      if (dayRecord.status === 'recovery') {
        return { status: 'recovery', dayRecord };
      }
      if (dayRecord.status === 'missed') {
        return { status: 'missed', dayRecord, plannedWorkout: planned };
      }
      if (dayRecord.status === 'partial') {
        return { status: 'partial', workout, dayRecord };
      }
    }

    // 2. If workout is completed on this day
    if (workout) {
      return { status: 'completed', workout, dayRecord, plannedWorkout: planned };
    }

    // 3. Check if planned workout exists explicitly OR via weekly schedule
    let hasPlannedWorkout = !!planned && planned.status !== 'cancelled';
    let plannedWorkoutName = planned?.workoutName;

    if (!hasPlannedWorkout && scheduleDay && (scheduleDay.action === 'template' || scheduleDay.action === 'custom_workout')) {
      hasPlannedWorkout = true;
      plannedWorkoutName = scheduleDay.templateName || scheduleDay.customWorkoutName || 'Scheduled Workout';
    }

    // 4. Check if weekly schedule designates rest or recovery
    if (!hasPlannedWorkout && scheduleDay) {
      if (scheduleDay.action === 'rest') {
        return { status: 'rest', isScheduledRest: true };
      }
      if (scheduleDay.action === 'recovery') {
        return { status: 'recovery', isScheduledRecovery: true };
      }
    }

    // 5. REQUIREMENT 3: Only classify as MISSED when:
    //    1. A workout was planned for that day
    //    2. The day has passed (prior to today)
    //    3. No completed workout exists
    if (hasPlannedWorkout && isPast) {
      return {
        status: 'missed',
        plannedWorkout: planned || {
          id: `auto-planned-${dateStr}`,
          date: dateStr,
          workoutName: plannedWorkoutName || 'Planned Workout',
          status: 'missed',
          missedReason: dayRecord?.missedReason,
          missedNotes: dayRecord?.missedNotes,
        },
        dayRecord,
      };
    }

    // 6. If planned for today or future
    if (hasPlannedWorkout) {
      return {
        status: 'unplanned', // or displayed as scheduled
        scheduledTemplateName: plannedWorkoutName,
        plannedWorkout: planned,
      };
    }

    // 7. Otherwise, unplanned
    return { status: 'unplanned' };
  }

  // Calculate calendar statistics (Requirement 9)
  calculateStatistics(
    workouts: Workout[],
    plannedWorkouts: PlannedWorkout[],
    dayRecords: CalendarDayRecord[],
    schedule: WeeklySchedule,
    startDate?: string,
    endDate?: string
  ): CalendarStatistics {
    // If bounds are not provided, analyze from first record or past 60 days to today
    const today = this.toDateKey(new Date());
    let start = startDate;
    if (!start) {
      const dates = [
        ...workouts.map(w => w.date),
        ...plannedWorkouts.map(p => p.date),
        ...dayRecords.map(r => r.date),
      ].sort();
      if (dates.length > 0 && dates[0] < today) {
        start = dates[0];
      } else {
        const d = new Date();
        d.setDate(d.getDate() - 30);
        start = this.toDateKey(d);
      }
    }
    const end = endDate || today;

    let plannedCount = 0;
    let completedCount = 0;
    let missedCount = 0;
    let restCount = 0;
    let recoveryCount = 0;
    let partialCount = 0;

    // Iterate day by day from start to end
    const cur = new Date(start + 'T00:00:00');
    const stop = new Date(end + 'T00:00:00');

    while (cur <= stop) {
      const dateStr = this.toDateKey(cur);
      const res = this.getDayStatus(dateStr, workouts, plannedWorkouts, dayRecords, schedule);

      if (res.status === 'completed') {
        completedCount++;
        // If it was a planned day
        if (res.plannedWorkout || (schedule.enabled && (schedule.days[this.getDayOfWeek(dateStr)].action === 'template' || schedule.days[this.getDayOfWeek(dateStr)].action === 'custom_workout'))) {
          plannedCount++;
        }
      } else if (res.status === 'partial') {
        partialCount++;
        plannedCount++;
      } else if (res.status === 'missed') {
        missedCount++;
        plannedCount++;
      } else if (res.status === 'rest') {
        restCount++;
      } else if (res.status === 'recovery') {
        recoveryCount++;
      }

      cur.setDate(cur.getDate() + 1);
    }

    // REQUIREMENT 9: Consistency = Completed planned workouts / total planned workouts * 100
    // Do NOT include rest days in the denominator!
    const effectivePlanned = Math.max(plannedCount, completedCount + missedCount + partialCount);
    const consistency =
      effectivePlanned > 0
        ? Math.round(((completedCount + partialCount * 0.5) / effectivePlanned) * 1000) / 10
        : 100;

    // Calculate streaks (Requirement 10)
    const streaks = this.calculateStreaks(workouts, dayRecords, schedule);

    return {
      planned: effectivePlanned,
      completed: completedCount,
      missed: missedCount,
      rest: restCount,
      recovery: recoveryCount,
      partial: partialCount,
      consistency,
      currentWorkoutStreak: streaks.currentWorkoutStreak,
      longestWorkoutStreak: streaks.longestWorkoutStreak,
      currentConsistencyStreak: streaks.currentConsistencyStreak,
    };
  }

  // Calculate streaks with rest-day resilience (Requirement 10)
  calculateStreaks(
    workouts: Workout[] = [],
    dayRecords: CalendarDayRecord[] = [],
    schedule?: WeeklySchedule
  ): {
    currentWorkoutStreak: number;
    longestWorkoutStreak: number;
    currentConsistencyStreak: number;
  } {
    const workoutDates = new Set((workouts || []).map(w => w.date));
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // 1. Raw consecutive workout days streak
    const sortedDates = Array.from(workoutDates).sort();
    let currentWorkoutStreak = 0;
    let longestWorkoutStreak = 0;
    let tempStreak = 0;

    for (let i = 0; i < sortedDates.length; i++) {
      if (i === 0) {
        tempStreak = 1;
      } else {
        const prev = new Date(sortedDates[i - 1] + 'T00:00:00');
        const curr = new Date(sortedDates[i] + 'T00:00:00');
        const diff = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
        if (diff === 1) {
          tempStreak++;
        } else {
          tempStreak = 1;
        }
      }
      if (tempStreak > longestWorkoutStreak) longestWorkoutStreak = tempStreak;
    }

    if (sortedDates.length > 0) {
      const last = new Date(sortedDates[sortedDates.length - 1] + 'T00:00:00');
      const diff = Math.round((today.getTime() - last.getTime()) / (1000 * 60 * 60 * 24));
      if (diff <= 1) {
        currentWorkoutStreak = tempStreak;
      }
    }

    // 2. Consistency Streak (Planned Rest Days do NOT break streak! Requirement 10)
    let currentConsistencyStreak = 0;
    const checkDate = new Date(today);
    // If today has no workout yet, start checking from yesterday or today
    const todayKey = this.toDateKey(today);
    const hasTodayActivity = workoutDates.has(todayKey) || (dayRecords || []).some(r => r.date === todayKey && (r.status === 'rest' || r.status === 'recovery'));
    if (!hasTodayActivity) {
      checkDate.setDate(checkDate.getDate() - 1);
    }

    for (let i = 0; i < 365; i++) {
      const dateStr = this.toDateKey(checkDate);
      const hasWorkout = workoutDates.has(dateStr);
      const dayRec = (dayRecords || []).find(r => r.date === dateStr);
      const dayOfWeek = this.getDayOfWeek(dateStr);
      const isSchedRest = schedule && schedule.enabled && (schedule.days[dayOfWeek]?.action === 'rest' || schedule.days[dayOfWeek]?.action === 'recovery');
      const isRestOrRecovery = hasWorkout || (dayRec && (dayRec.status === 'rest' || dayRec.status === 'recovery')) || isSchedRest;

      if (isRestOrRecovery) {
        currentConsistencyStreak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }

    return {
      currentWorkoutStreak,
      longestWorkoutStreak: Math.max(longestWorkoutStreak, currentWorkoutStreak),
      currentConsistencyStreak,
    };
  }

  // Missed workout reason distribution (Requirement 14)
  getMissedWorkoutReasons(
    plannedWorkouts: PlannedWorkout[] = [],
    dayRecords: CalendarDayRecord[] = []
  ): Record<MissedReason, number> {
    const reasonsCount: Record<MissedReason, number> = {
      College: 0,
      Busy: 0,
      Work: 0,
      Travel: 0,
      Tired: 0,
      Sore: 0,
      Sick: 0,
      'No time': 0,
      Motivation: 0,
      Other: 0,
    };

    // Gather from explicit day records
    (dayRecords || []).forEach(r => {
      if (r.status === 'missed' && r.missedReason) {
        reasonsCount[r.missedReason] = (reasonsCount[r.missedReason] || 0) + 1;
      }
    });

    // Gather from planned workouts marked missed
    (plannedWorkouts || []).forEach(p => {
      if (p.status === 'missed' && p.missedReason && !(dayRecords || []).some(r => r.date === p.date)) {
        reasonsCount[p.missedReason] = (reasonsCount[p.missedReason] || 0) + 1;
      }
    });

    return reasonsCount;
  }

  // Yearly contribution heatmap generator (Requirement 15)
  generateYearlyHeatmap(
    workouts: Workout[] = [],
    plannedWorkouts: PlannedWorkout[] = [],
    dayRecords: CalendarDayRecord[] = [],
    schedule?: WeeklySchedule
  ): {
    weeks: {
      days: {
        date: string;
        dayOfWeek: number; // 0-6
        status: CalendarDayStatus;
        workoutCount: number;
        volume: number;
        durationMinutes: number;
        tooltip: string;
      }[];
    }[];
  } {
    const today = new Date();
    // 52 weeks back: 364 days
    const startDate = new Date(today);
    startDate.setDate(today.getDate() - 364);
    // Align to Sunday
    startDate.setDate(startDate.getDate() - startDate.getDay());

    const weeks: { days: any[] }[] = [];
    let currentWeek: any[] = [];
    const iter = new Date(startDate);

    while (iter <= today || currentWeek.length > 0) {
      const dateStr = this.toDateKey(iter);
      const res = this.getDayStatus(dateStr, workouts, plannedWorkouts, dayRecords, schedule);
      const dayWorkouts = workouts.filter(w => w.date === dateStr);
      const vol = dayWorkouts.reduce((s, w) => s + (w.totalVolume || 0), 0);
      const dur = Math.round(dayWorkouts.reduce((s, w) => s + (w.duration || 0), 0) / 60);

      let tooltip = `${dateStr}: ${res.status.toUpperCase()}`;
      if (dayWorkouts.length > 0) {
        tooltip += ` (${dayWorkouts.length} workout, ${vol}kg, ${dur}m)`;
      }

      currentWeek.push({
        date: dateStr,
        dayOfWeek: iter.getDay(),
        status: res.status,
        workoutCount: dayWorkouts.length,
        volume: vol,
        durationMinutes: dur,
        tooltip,
      });

      if (currentWeek.length === 7) {
        weeks.push({ days: currentWeek });
        currentWeek = [];
      }

      iter.setDate(iter.getDate() + 1);
      if (iter > today && currentWeek.length === 0) break;
    }

    return { weeks };
  }
}

export const calendarEngine = new CalendarEngine();
