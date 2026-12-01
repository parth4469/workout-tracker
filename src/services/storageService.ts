import {
  Workout,
  Exercise,
  PersonalRecord,
  UserSettings,
  ActiveWorkoutState,
  WorkoutTemplate,
  WeeklySchedule,
  PlannedWorkout,
  CalendarDayRecord,
  BodyMetric,
} from '../types/workout';
import { DEFAULT_EXERCISES } from '../data/defaultExercises';
import { DEFAULT_TEMPLATES, DEFAULT_WEEKLY_SCHEDULE } from '../data/defaultTemplates';

const STORAGE_KEYS = {
  WORKOUTS: 'apexfit_workouts',
  EXERCISES: 'apexfit_exercises',
  PRS: 'apexfit_prs',
  SETTINGS: 'apexfit_settings',
  ACTIVE_WORKOUT: 'apexfit_active_workout',
  TEMPLATES: 'apexfit_templates',
  WEEKLY_SCHEDULE: 'apexfit_weekly_schedule',
  PLANNED_WORKOUTS: 'apexfit_planned_workouts',
  DAY_RECORDS: 'apexfit_calendar_day_records',
  BODY_METRICS: 'apexfit_body_metrics',
};

const DEFAULT_SETTINGS: UserSettings = {
  name: 'Athlete',
  age: 28,
  height: 175,
  weight: 70,
  preferredUnit: 'kg',
  defaultRestTime: 60,
  defaultWorkoutDuration: 45,
  theme: 'dark',
  soundEnabled: true,
};

export class StorageService {
  // --- SETTINGS ---
  getActivities(): import('../types/workout').ActivityRecord[] {
    try { return JSON.parse(localStorage.getItem('apexfit_activities') || '[]'); } catch { return []; }
  }

  saveActivity(activity: import('../types/workout').ActivityRecord): void {
    const activities = this.getActivities().filter(item => item.id !== activity.id);
    localStorage.setItem('apexfit_activities', JSON.stringify([activity, ...activities]));
    window.dispatchEvent(new Event('apexfit_activities_updated'));
  }

  deleteActivity(id: string): void {
    localStorage.setItem('apexfit_activities', JSON.stringify(this.getActivities().filter(item => item.id !== id)));
    window.dispatchEvent(new Event('apexfit_activities_updated'));
  }

  getSettings(): UserSettings {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (data) return JSON.parse(data);
    } catch {
      // fallback
    }
    return DEFAULT_SETTINGS;
  }

  saveSettings(settings: UserSettings): void {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    window.dispatchEvent(new Event('apexfit_settings_updated'));
  }

  // --- EXERCISES ---
  getExercises(): Exercise[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.EXERCISES);
      if (data) {
        const stored: Exercise[] = JSON.parse(data);
        const custom = stored.filter(e => e.isCustom);
        const defaultsMap = new Map(DEFAULT_EXERCISES.map(e => [e.id, e]));
        stored.forEach(e => {
          if (!e.isCustom && defaultsMap.has(e.id)) {
            defaultsMap.set(e.id, { ...defaultsMap.get(e.id)!, ...e });
          }
        });
        return [...Array.from(defaultsMap.values()), ...custom];
      }
    } catch {
      // fallback
    }
    this.saveExercises(DEFAULT_EXERCISES);
    return DEFAULT_EXERCISES;
  }

  saveExercises(exercises: Exercise[]): void {
    localStorage.setItem(STORAGE_KEYS.EXERCISES, JSON.stringify(exercises));
    window.dispatchEvent(new Event('apexfit_exercises_updated'));
  }

  addCustomExercise(exercise: Omit<Exercise, 'id' | 'isCustom'>): Exercise {
    const exercises = this.getExercises();
    const id = `custom-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const newExercise: Exercise = {
      ...exercise,
      id,
      isCustom: true,
    };
    const updated = [...exercises, newExercise];
    this.saveExercises(updated);
    return newExercise;
  }

  updateExercise(id: string, updates: Partial<Exercise>): Exercise | null {
    const exercises = this.getExercises();
    const idx = exercises.findIndex(e => e.id === id);
    if (idx === -1) return null;
    exercises[idx] = { ...exercises[idx], ...updates };
    this.saveExercises(exercises);
    return exercises[idx];
  }

  deleteExercise(id: string): boolean {
    const exercises = this.getExercises();
    const filtered = exercises.filter(e => e.id !== id);
    if (filtered.length !== exercises.length) {
      this.saveExercises(filtered);
      return true;
    }
    return false;
  }

  // --- WORKOUTS ---
  getWorkouts(): Workout[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.WORKOUTS);
      if (data) {
        const workouts: Workout[] = JSON.parse(data);
        return workouts.sort((a, b) => new Date(b.date + 'T' + (b.startTime ? b.startTime.split('T')[1] || '00:00:00' : '00:00:00')).getTime() - 
                                      new Date(a.date + 'T' + (a.startTime ? a.startTime.split('T')[1] || '00:00:00' : '00:00:00')).getTime());
      }
    } catch {
      // fallback
    }
    return [];
  }

  saveWorkout(workout: Workout): void {
    const workouts = this.getWorkouts();
    const existingIndex = workouts.findIndex(w => w.id === workout.id);
    let updated: Workout[];
    if (existingIndex >= 0) {
      updated = [...workouts];
      updated[existingIndex] = workout;
    } else {
      updated = [workout, ...workouts];
    }
    localStorage.setItem(STORAGE_KEYS.WORKOUTS, JSON.stringify(updated));
    window.dispatchEvent(new Event('apexfit_workouts_updated'));
  }

  deleteWorkout(workoutId: string): void {
    const workouts = this.getWorkouts().filter(w => w.id !== workoutId);
    localStorage.setItem(STORAGE_KEYS.WORKOUTS, JSON.stringify(workouts));
    window.dispatchEvent(new Event('apexfit_workouts_updated'));
  }

  // --- ACTIVE WORKOUT STATE (Crash & Refresh Resilience) ---
  getActiveWorkout(): ActiveWorkoutState | null {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.ACTIVE_WORKOUT);
      if (data) return JSON.parse(data);
    } catch {
      // fallback
    }
    return null;
  }

  saveActiveWorkout(state: ActiveWorkoutState | null): void {
    if (!state) {
      localStorage.removeItem(STORAGE_KEYS.ACTIVE_WORKOUT);
    } else {
      localStorage.setItem(STORAGE_KEYS.ACTIVE_WORKOUT, JSON.stringify(state));
    }
  }

  // --- PERSONAL RECORDS ---
  getPersonalRecords(): PersonalRecord[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.PRS);
      if (data) return JSON.parse(data);
    } catch {
      // fallback
    }
    return [];
  }

  savePersonalRecords(prs: PersonalRecord[]): void {
    localStorage.setItem(STORAGE_KEYS.PRS, JSON.stringify(prs));
    window.dispatchEvent(new Event('apexfit_prs_updated'));
  }

  // ==========================================
  // WORKOUT TEMPLATES (Requirement 8)
  // ==========================================
  getTemplates(): WorkoutTemplate[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.TEMPLATES);
      if (data) {
        const stored: WorkoutTemplate[] = JSON.parse(data);
        if (stored.length > 0) return stored;
      }
    } catch {
      // fallback
    }
    this.saveTemplates(DEFAULT_TEMPLATES);
    return DEFAULT_TEMPLATES;
  }

  saveTemplates(templates: WorkoutTemplate[]): void {
    localStorage.setItem(STORAGE_KEYS.TEMPLATES, JSON.stringify(templates));
    window.dispatchEvent(new Event('apexfit_templates_updated'));
  }

  saveTemplate(template: WorkoutTemplate): void {
    const list = this.getTemplates();
    const idx = list.findIndex(t => t.id === template.id);
    let updated: WorkoutTemplate[];
    if (idx >= 0) {
      updated = [...list];
      updated[idx] = template;
    } else {
      updated = [...list, template];
    }
    this.saveTemplates(updated);
  }

  deleteTemplate(templateId: string): void {
    const list = this.getTemplates().filter(t => t.id !== templateId);
    this.saveTemplates(list);
  }

  // ==========================================
  // WEEKLY TRAINING SCHEDULE (Requirement 7)
  // ==========================================
  getWeeklySchedule(): WeeklySchedule {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.WEEKLY_SCHEDULE);
      if (data) return JSON.parse(data);
    } catch {
      // fallback
    }
    this.saveWeeklySchedule(DEFAULT_WEEKLY_SCHEDULE);
    return DEFAULT_WEEKLY_SCHEDULE;
  }

  saveWeeklySchedule(schedule: WeeklySchedule): void {
    localStorage.setItem(STORAGE_KEYS.WEEKLY_SCHEDULE, JSON.stringify(schedule));
    window.dispatchEvent(new Event('apexfit_schedule_updated'));
  }

  // ==========================================
  // PLANNED WORKOUTS (Requirement 2 & 3)
  // ==========================================
  getPlannedWorkouts(): PlannedWorkout[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.PLANNED_WORKOUTS);
      if (data) return JSON.parse(data);
    } catch {
      // fallback
    }
    return [];
  }

  savePlannedWorkouts(planned: PlannedWorkout[]): void {
    localStorage.setItem(STORAGE_KEYS.PLANNED_WORKOUTS, JSON.stringify(planned));
    window.dispatchEvent(new Event('apexfit_planned_updated'));
  }

  savePlannedWorkout(workout: PlannedWorkout): void {
    const list = this.getPlannedWorkouts();
    const idx = list.findIndex(p => p.id === workout.id || p.date === workout.date);
    let updated: PlannedWorkout[];
    if (idx >= 0) {
      updated = [...list];
      updated[idx] = workout;
    } else {
      updated = [...list, workout];
    }
    this.savePlannedWorkouts(updated);
  }

  deletePlannedWorkout(id: string): void {
    const list = this.getPlannedWorkouts().filter(p => p.id !== id);
    this.savePlannedWorkouts(list);
  }

  // ==========================================
  // CALENDAR DAY RECORDS (Rest / Recovery / Missed Reasons)
  // ==========================================
  getDayRecords(): CalendarDayRecord[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.DAY_RECORDS);
      if (data) return JSON.parse(data);
    } catch {
      // fallback
    }
    return [];
  }

  saveDayRecords(records: CalendarDayRecord[]): void {
    localStorage.setItem(STORAGE_KEYS.DAY_RECORDS, JSON.stringify(records));
    window.dispatchEvent(new Event('apexfit_day_records_updated'));
  }

  saveDayRecord(record: CalendarDayRecord): void {
    const list = this.getDayRecords();
    const idx = list.findIndex(r => r.date === record.date);
    let updated: CalendarDayRecord[];
    if (idx >= 0) {
      updated = [...list];
      updated[idx] = record;
    } else {
      updated = [...list, record];
    }
    this.saveDayRecords(updated);
  }

  deleteDayRecord(date: string): void {
    const list = this.getDayRecords().filter(r => r.date !== date);
    this.saveDayRecords(list);
  }

  // ==========================================
  // BODY METRICS TRACKING (Requirement 11 & 12)
  // ==========================================
  getBodyMetrics(): BodyMetric[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.BODY_METRICS);
      if (data) {
        const metrics: BodyMetric[] = JSON.parse(data);
        return metrics.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
      }
    } catch {
      // fallback
    }
    return [];
  }

  saveBodyMetrics(metrics: BodyMetric[]): void {
    localStorage.setItem(STORAGE_KEYS.BODY_METRICS, JSON.stringify(metrics));
    window.dispatchEvent(new Event('apexfit_body_metrics_updated'));
  }

  saveBodyMetric(metric: BodyMetric): void {
    const list = this.getBodyMetrics();
    const idx = list.findIndex(m => m.id === metric.id || m.date === metric.date);
    let updated: BodyMetric[];
    if (idx >= 0) {
      updated = [...list];
      updated[idx] = metric;
    } else {
      updated = [...list, metric];
    }
    this.saveBodyMetrics(updated);
  }

  deleteBodyMetric(id: string): void {
    const list = this.getBodyMetrics().filter(m => m.id !== id);
    this.saveBodyMetrics(list);
  }

  // --- EXPORT & IMPORT (Requirement 19) ---
  exportToJson(): string {
    const data = {
      exportVersion: '2.0',
      exportedAt: new Date().toISOString(),
      settings: this.getSettings(),
      exercises: this.getExercises(),
      workouts: this.getWorkouts(),
      personalRecords: this.getPersonalRecords(),
      templates: this.getTemplates(),
      weeklySchedule: this.getWeeklySchedule(),
      plannedWorkouts: this.getPlannedWorkouts(),
      calendarDayRecords: this.getDayRecords(),
      bodyMetrics: this.getBodyMetrics(),
      activities: this.getActivities(),
    };
    return JSON.stringify(data, null, 2);
  }

  exportToCsv(): string {
    const workouts = this.getWorkouts();
    const rows = [
      [
        'Workout ID',
        'Date',
        'Workout Name',
        'Total Duration (min)',
        'RPE',
        'Energy',
        'Mood',
        'Soreness',
        'Exercise Name',
        'Muscle Group',
        'Set Number',
        'Weight (kg/lb)',
        'Reps',
        'Duration (sec)',
        'Rest (sec)',
        'Set Notes',
        'Workout Notes',
      ].join(','),
    ];

    workouts.forEach(w => {
      w.exercises.forEach(e => {
        e.sets.forEach(s => {
          const row = [
            `"${w.id}"`,
            `"${w.date}"`,
            `"${w.name.replace(/"/g, '""')}"`,
            Math.round(w.duration / 60),
            w.rpe || '',
            w.energy || '',
            w.mood || '',
            w.soreness || '',
            `"${e.exerciseName.replace(/"/g, '""')}"`,
            `"${e.muscleGroup}"`,
            s.setNumber,
            s.weight !== undefined ? s.weight : '',
            s.reps !== undefined ? s.reps : '',
            s.duration !== undefined ? s.duration : '',
            s.restDuration !== undefined ? s.restDuration : '',
            `"${(s.notes || '').replace(/"/g, '""')}"`,
            `"${(w.notes || '').replace(/"/g, '""')}"`,
          ];
          rows.push(row.join(','));
        });
      });
    });

    return rows.join('\n');
  }

  importFromJson(jsonString: string): { success: boolean; message: string; count?: number } {
    try {
      const data = JSON.parse(jsonString);
      if (!data || !Array.isArray(data.workouts)) {
        return { success: false, message: 'Invalid format: missing workouts array.' };
      }

      if (data.settings) {
        this.saveSettings(data.settings);
      }
      if (Array.isArray(data.exercises) && data.exercises.length > 0) {
        this.saveExercises(data.exercises);
      }
      if (Array.isArray(data.workouts)) {
        localStorage.setItem(STORAGE_KEYS.WORKOUTS, JSON.stringify(data.workouts));
        window.dispatchEvent(new Event('apexfit_workouts_updated'));
      }
      if (Array.isArray(data.personalRecords)) {
        this.savePersonalRecords(data.personalRecords);
      }
      if (Array.isArray(data.templates) && data.templates.length > 0) {
        this.saveTemplates(data.templates);
      }
      if (data.weeklySchedule) {
        this.saveWeeklySchedule(data.weeklySchedule);
      }
      if (Array.isArray(data.plannedWorkouts)) {
        this.savePlannedWorkouts(data.plannedWorkouts);
      }
      if (Array.isArray(data.calendarDayRecords)) {
        this.saveDayRecords(data.calendarDayRecords);
      }
      if (Array.isArray(data.bodyMetrics)) {
        this.saveBodyMetrics(data.bodyMetrics);
      }
      if (Array.isArray(data.activities)) {
        localStorage.setItem('apexfit_activities', JSON.stringify(data.activities));
        window.dispatchEvent(new Event('apexfit_activities_updated'));
      }

      return {
        success: true,
        message: `Successfully imported ${data.workouts.length} workouts, ${data.templates?.length || 0} templates, and ${data.bodyMetrics?.length || 0} metrics records!`,
        count: data.workouts.length,
      };
    } catch (err: unknown) {
      return { success: false, message: (err as Error).message || 'Failed to parse JSON file.' };
    }
  }

  // --- CLEAR ALL DATA (Ensure zero fake data initially) ---
  clearAllWorkoutData(): void {
    localStorage.removeItem(STORAGE_KEYS.WORKOUTS);
    localStorage.removeItem(STORAGE_KEYS.PRS);
    localStorage.removeItem(STORAGE_KEYS.ACTIVE_WORKOUT);
    localStorage.removeItem(STORAGE_KEYS.PLANNED_WORKOUTS);
    localStorage.removeItem(STORAGE_KEYS.DAY_RECORDS);
    localStorage.removeItem(STORAGE_KEYS.BODY_METRICS);
    localStorage.removeItem('apexfit_activities');
    window.dispatchEvent(new Event('apexfit_workouts_updated'));
    window.dispatchEvent(new Event('apexfit_prs_updated'));
    window.dispatchEvent(new Event('apexfit_planned_updated'));
    window.dispatchEvent(new Event('apexfit_day_records_updated'));
    window.dispatchEvent(new Event('apexfit_body_metrics_updated'));
    window.dispatchEvent(new Event('apexfit_activities_updated'));
  }

  // --- DEMO DATA LOADER (Optional for test demonstration) ---
  loadDemoData(): void {
    const today = new Date();
    const d1 = new Date(today);
    d1.setDate(today.getDate() - 6);
    const d2 = new Date(today);
    d2.setDate(today.getDate() - 4);
    const d3 = new Date(today);
    d3.setDate(today.getDate() - 2);
    const dMissed = new Date(today);
    dMissed.setDate(today.getDate() - 1);

    const fmt = (d: Date) => d.toISOString().split('T')[0];

    const demoWorkouts: Workout[] = [
      {
        id: 'demo-workout-1',
        name: 'FULL BODY A',
        date: fmt(d1),
        startTime: `${fmt(d1)}T09:00:00.000Z`,
        endTime: `${fmt(d1)}T09:45:00.000Z`,
        duration: 2700,
        rpe: 7,
        energy: 8,
        mood: 8,
        soreness: 3,
        notes: 'Great opening session on Full Body A template.',
        totalSets: 12,
        totalReps: 168,
        totalVolume: 675,
        cardioDuration: 180,
        coreDuration: 300,
        exercises: [
          {
            id: 'demo-ex-1',
            exerciseId: 'squats',
            exerciseName: 'Squats',
            muscleGroup: 'Legs',
            trackingMethod: 'reps',
            requiresWeight: false,
            requiresReps: true,
            requiresDuration: false,
            hasTimer: false,
            sets: [
              { id: 's1', setNumber: 1, reps: 20, completed: true, restDuration: 60 },
              { id: 's2', setNumber: 2, reps: 20, completed: true, restDuration: 60 },
              { id: 's3', setNumber: 3, reps: 20, completed: true, restDuration: 60 },
            ],
          },
          {
            id: 'demo-ex-2',
            exerciseId: 'normal-push-ups',
            exerciseName: 'Normal Push-ups',
            muscleGroup: 'Chest',
            trackingMethod: 'reps',
            requiresWeight: false,
            requiresReps: true,
            requiresDuration: false,
            hasTimer: false,
            sets: [
              { id: 's4', setNumber: 1, reps: 15, completed: true, restDuration: 60 },
              { id: 's5', setNumber: 2, reps: 15, completed: true, restDuration: 60 },
              { id: 's6', setNumber: 3, reps: 16, completed: true, restDuration: 60 },
            ],
          },
          {
            id: 'demo-ex-3',
            exerciseId: 'bicep-curls',
            exerciseName: 'Bicep Curls',
            muscleGroup: 'Biceps',
            trackingMethod: 'weight_reps',
            requiresWeight: true,
            requiresReps: true,
            requiresDuration: false,
            hasTimer: false,
            sets: [
              { id: 's7', setNumber: 1, weight: 5, reps: 15, completed: true, restDuration: 60 },
              { id: 's8', setNumber: 2, weight: 5, reps: 15, completed: true, restDuration: 60 },
              { id: 's9', setNumber: 3, weight: 5, reps: 15, completed: true, restDuration: 60 },
            ],
          },
          {
            id: 'demo-ex-4',
            exerciseId: 'normal-plank',
            exerciseName: 'Normal Plank',
            muscleGroup: 'Core',
            trackingMethod: 'duration',
            requiresWeight: false,
            requiresReps: false,
            requiresDuration: true,
            hasTimer: true,
            sets: [
              { id: 's10', setNumber: 1, duration: 60, completed: true, restDuration: 60 },
              { id: 's11', setNumber: 2, duration: 60, completed: true, restDuration: 60 },
            ],
          },
        ],
      },
      {
        id: 'demo-workout-2',
        name: 'FULL BODY B',
        date: fmt(d2),
        startTime: `${fmt(d2)}T10:15:00.000Z`,
        endTime: `${fmt(d2)}T10:55:00.000Z`,
        duration: 2400,
        rpe: 8,
        energy: 8,
        mood: 9,
        soreness: 4,
        notes: 'Wall sits burning. Strong mind-muscle connection.',
        totalSets: 11,
        totalReps: 140,
        totalVolume: 225,
        cardioDuration: 120,
        coreDuration: 240,
        exercises: [
          {
            id: 'demo-ex-5',
            exerciseId: 'wall-sit',
            exerciseName: 'Wall Sit / Invisible Chair',
            muscleGroup: 'Legs',
            trackingMethod: 'duration',
            requiresWeight: false,
            requiresReps: false,
            requiresDuration: true,
            hasTimer: true,
            sets: [
              { id: 's12', setNumber: 1, duration: 60, completed: true, restDuration: 60 },
              { id: 's13', setNumber: 2, duration: 65, completed: true, restDuration: 60 },
            ],
          },
          {
            id: 'demo-ex-6',
            exerciseId: 'bicep-curls',
            exerciseName: 'Bicep Curls',
            muscleGroup: 'Biceps',
            trackingMethod: 'weight_reps',
            requiresWeight: true,
            requiresReps: true,
            requiresDuration: false,
            hasTimer: false,
            sets: [
              { id: 's14', setNumber: 1, weight: 5, reps: 15, completed: true, restDuration: 60 },
              { id: 's15', setNumber: 2, weight: 5, reps: 15, completed: true, restDuration: 60 },
              { id: 's16', setNumber: 3, weight: 5, reps: 15, completed: true, restDuration: 60 },
            ],
          },
        ],
      },
      {
        id: 'demo-workout-3',
        name: 'FULL BODY A',
        date: fmt(d3),
        startTime: `${fmt(d3)}T16:00:00.000Z`,
        endTime: `${fmt(d3)}T16:48:00.000Z`,
        duration: 2880,
        rpe: 8,
        energy: 9,
        mood: 9,
        soreness: 5,
        notes: 'Tried 6kg on Bicep Curls set 3 and hit 12 reps! New PR!',
        totalSets: 14,
        totalReps: 185,
        totalVolume: 792,
        cardioDuration: 240,
        coreDuration: 360,
        exercises: [
          {
            id: 'demo-ex-7',
            exerciseId: 'wide-push-ups',
            exerciseName: 'Wide Push-ups',
            muscleGroup: 'Chest',
            trackingMethod: 'reps',
            requiresWeight: false,
            requiresReps: true,
            requiresDuration: false,
            hasTimer: false,
            sets: [
              { id: 's17', setNumber: 1, reps: 20, completed: true, restDuration: 60 },
              { id: 's18', setNumber: 2, reps: 20, completed: true, restDuration: 60 },
            ],
          },
          {
            id: 'demo-ex-8',
            exerciseId: 'bicep-curls',
            exerciseName: 'Bicep Curls',
            muscleGroup: 'Biceps',
            trackingMethod: 'weight_reps',
            requiresWeight: true,
            requiresReps: true,
            requiresDuration: false,
            hasTimer: false,
            sets: [
              { id: 's19', setNumber: 1, weight: 5, reps: 15, completed: true, restDuration: 60 },
              { id: 's20', setNumber: 2, weight: 6, reps: 12, completed: true, restDuration: 60 },
            ],
          },
        ],
      },
    ];

    // Demo Planned Workouts & Missed Days
    const demoPlanned: PlannedWorkout[] = [
      {
        id: 'p-1',
        date: fmt(d1),
        workoutName: 'FULL BODY A',
        templateId: 'template-full-body-a',
        status: 'completed',
        completedWorkoutId: 'demo-workout-1',
      },
      {
        id: 'p-2',
        date: fmt(d2),
        workoutName: 'FULL BODY B',
        templateId: 'template-full-body-b',
        status: 'completed',
        completedWorkoutId: 'demo-workout-2',
      },
      {
        id: 'p-3',
        date: fmt(d3),
        workoutName: 'FULL BODY A',
        templateId: 'template-full-body-a',
        status: 'completed',
        completedWorkoutId: 'demo-workout-3',
      },
      {
        id: 'p-4',
        date: fmt(dMissed),
        workoutName: 'FULL BODY B',
        templateId: 'template-full-body-b',
        status: 'missed',
        missedReason: 'College',
        missedNotes: 'Final exam study session ran late.',
      },
    ];

    // Demo Day Records
    const dRest = new Date(today);
    dRest.setDate(today.getDate() - 3);
    const dRecov = new Date(today);
    dRecov.setDate(today.getDate() - 5);

    const demoDayRecords: CalendarDayRecord[] = [
      {
        id: 'dr-1',
        date: fmt(dRest),
        status: 'rest',
        restReason: 'Planned rest',
        restNotes: 'Rest scheduled between Full Body A and B.',
      },
      {
        id: 'dr-2',
        date: fmt(dRecov),
        status: 'recovery',
        recoveryNotes: 'Light 45-minute walk and mobility stretching.',
      },
      {
        id: 'dr-3',
        date: fmt(dMissed),
        status: 'missed',
        missedReason: 'College',
        missedNotes: 'Exam preparation and lab submissions.',
      },
    ];

    // Demo Body Metrics (Starting 59.0kg -> 60.2kg, exactly matching Requirement 12 example!)
    const bm1Date = new Date(today);
    bm1Date.setDate(today.getDate() - 28);
    const bm2Date = new Date(today);
    bm2Date.setDate(today.getDate() - 14);
    const bm3Date = new Date(today);

    const demoBodyMetrics: BodyMetric[] = [
      {
        id: 'bm-1',
        date: fmt(bm1Date),
        weight: 59.0,
        waist: 76,
        chest: 94,
        arms: 31,
        thighs: 52,
        notes: 'Starting baseline measurement',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'bm-2',
        date: fmt(bm2Date),
        weight: 59.6,
        waist: 75.5,
        chest: 95,
        arms: 31.8,
        thighs: 53,
        notes: 'Mid-month check-in, energy high',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'bm-3',
        date: fmt(bm3Date),
        weight: 60.2,
        waist: 75.0,
        chest: 96.5,
        arms: 32.5,
        thighs: 54,
        notes: 'Current weight: steady clean lean mass gain (+1.2kg)',
        createdAt: new Date().toISOString(),
      },
    ];

    localStorage.setItem(STORAGE_KEYS.WORKOUTS, JSON.stringify(demoWorkouts));
    localStorage.setItem(STORAGE_KEYS.PLANNED_WORKOUTS, JSON.stringify(demoPlanned));
    localStorage.setItem(STORAGE_KEYS.DAY_RECORDS, JSON.stringify(demoDayRecords));
    localStorage.setItem(STORAGE_KEYS.BODY_METRICS, JSON.stringify(demoBodyMetrics));

    window.dispatchEvent(new Event('apexfit_workouts_updated'));
    window.dispatchEvent(new Event('apexfit_planned_updated'));
    window.dispatchEvent(new Event('apexfit_day_records_updated'));
    window.dispatchEvent(new Event('apexfit_body_metrics_updated'));
  }
}

export const storageService = new StorageService();
