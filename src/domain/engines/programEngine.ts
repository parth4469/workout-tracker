import {
  DayOfWeek,
  DayScheduleConfig,
  Exercise,
  TrainingProgram,
  WeeklySchedule,
  Workout,
  WorkoutTemplate,
} from '../models/workout';
import { addDaysToDateKey, getTodayDateString } from '../../utils/formatters';
import { resolveCalendarDayStatus } from './calendarEngine';

export interface ProgramAdherenceSummary {
  programId: string;
  programName: string;
  targetSessionsPerWeek: number;
  completedLast7Days: number;
  adherencePercent: number;
  currentWeek: number;
  totalWeeks: number;
}

export function activateTrainingProgram(
  programs: TrainingProgram[],
  programId: string,
  currentSchedule: WeeklySchedule,
  referenceDate: string = getTodayDateString()
): { programs: TrainingProgram[]; weeklySchedule: WeeklySchedule } {
  const target = programs.find((p) => p.id === programId);
  if (!target) return { programs, weeklySchedule: currentSchedule };

  const updatedPrograms = programs.map((p) => ({
    ...p,
    isActive: p.id === programId,
    startedAt: p.id === programId ? p.startedAt || referenceDate : p.startedAt,
  }));

  const updatedSchedule: WeeklySchedule = {
    ...currentSchedule,
    enabled: true,
    days: { ...target.weeklySplit },
    updatedAt: new Date().toISOString(),
  };

  return { programs: updatedPrograms, weeklySchedule: updatedSchedule };
}

export function updateProgramSplitDay(
  programs: TrainingProgram[],
  programId: string,
  day: DayOfWeek,
  config: DayScheduleConfig
): TrainingProgram[] {
  return programs.map((p) => {
    if (p.id !== programId) return p;
    return {
      ...p,
      weeklySplit: {
        ...p.weeklySplit,
        [day]: config,
      },
    };
  });
}

export function substituteExerciseInTemplate(
  template: WorkoutTemplate,
  targetExerciseId: string,
  replacement: Exercise
): WorkoutTemplate {
  return {
    ...template,
    exercises: template.exercises.map((item) => {
      if (item.exerciseId !== targetExerciseId) return item;
      return {
        ...item,
        exerciseId: replacement.id,
        exerciseName: replacement.name,
        muscleGroup: replacement.muscleGroup,
        restTime: replacement.defaultRestSeconds ?? item.restTime,
      };
    }),
  };
}

export function calculateProgramAdherence(
  program: TrainingProgram,
  workouts: Workout[],
  referenceToday: string = getTodayDateString()
): ProgramAdherenceSummary {
  const startKey = addDaysToDateKey(referenceToday, -6);
  const schedule: WeeklySchedule = {
    enabled: true,
    repeatWeekly: true,
    days: program.weeklySplit,
    updatedAt: new Date().toISOString(),
  };

  let completedLast7Days = 0;
  let cursor = startKey;
  for (let i = 0; i < 7; i++) {
    const status = resolveCalendarDayStatus(cursor, workouts, [], [], schedule, referenceToday);
    if (status.status === 'completed') completedLast7Days += 1;
    cursor = addDaysToDateKey(cursor, 1);
  }

  const target = Math.max(1, program.daysPerWeek);
  const adherencePercent = Math.min(100, Math.round((completedLast7Days / target) * 100));

  return {
    programId: program.id,
    programName: program.name,
    targetSessionsPerWeek: target,
    completedLast7Days,
    adherencePercent,
    currentWeek: program.currentWeek,
    totalWeeks: program.durationWeeks,
  };
}
