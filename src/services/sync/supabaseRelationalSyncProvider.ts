import type { KineticPersistedSnapshot } from '../../domain/models/storage';
import type {
  ActiveWorkoutState,
  AnatomicalMuscle,
  CalendarDayRecord,
  DifficultyLevel,
  ExerciseType,
  MovementPattern,
  MuscleGroup,
  PlannedWorkout,
  ProgramGoal,
  TrackingMethod,
  TrainingProgram,
  UserSettings,
  WeeklySchedule,
  Workout,
  WorkoutExercise,
  WorkoutSet,
  WorkoutSetType,
  WorkoutTemplate,
} from '../../domain/models/workout';
import { getSupabaseClient, isSupabaseConfigured } from '../supabaseClient';
import type {
  DeltaPullResult,
  DeviceRegistration,
  RelationalSyncProvider,
  RemoteActiveWorkout,
  SoftDeleteEntry,
  SyncCursorMap,
  SyncTableName,
} from './relationalSyncTypes';

function maxIso(current: string | undefined, candidate: unknown): string | undefined {
  if (typeof candidate !== 'string' || !candidate) return current;
  if (!current) return candidate;
  return Date.parse(candidate) > Date.parse(current) ? candidate : current;
}

function emptyDelta(cursors: SyncCursorMap): DeltaPullResult {
  return {
    cursors: { ...cursors },
    profile: null,
    exercises: { upserted: [], deletedIds: [] },
    favorites: { upsertedIds: [], deletedIds: [] },
    workouts: { upserted: [], deletedIds: [] },
    templates: { upserted: [], deletedIds: [] },
    programs: { upserted: [], deletedIds: [] },
    weeklySchedule: null,
    plannedWorkouts: { upserted: [], deletedIds: [] },
    dayRecords: { upserted: [], deletedIds: [] },
    bodyMetrics: { upserted: [], deletedIds: [] },
    hasChanges: false,
  };
}

/**
 * Supabase relational sync provider implementing Phase 2–4 of plan.md:
 * - Idempotent upserts across all normalized tables (offline-safe client IDs)
 * - Server updated_at delta pulls including deleted_at tombstones
 * - Expanded profiles preferences & exercise_favorites sync
 * - Optional active_workouts cross-device handoff & Realtime change notifications
 */
export class SupabaseRelationalSyncProvider implements RelationalSyncProvider {
  isConfigured(): boolean {
    return isSupabaseConfigured();
  }

  async pushSnapshotToTables(params: {
    userId: string;
    email?: string;
    snapshot: KineticPersistedSnapshot;
    favoriteExerciseIds: string[];
    tombstones: SoftDeleteEntry[];
    device?: DeviceRegistration;
  }): Promise<{ ok: true; syncedAt: string } | { ok: false; error: string }> {
    const client = getSupabaseClient();
    if (!client) return { ok: false, error: 'Cloud sync is not configured.' };

    const { userId, email, snapshot, favoriteExerciseIds, tombstones, device } = params;
    const nowIso = new Date().toISOString();
    const s = snapshot.settings;

    try {
      // 1. Expanded profiles row
      const { error: profErr } = await client.from('profiles').upsert(
        {
          id: userId,
          display_name: s.name?.trim() || 'Athlete',
          email: email?.trim().toLowerCase() ?? '',
          unit: s.preferredUnit === 'lb' ? 'lb' : 'kg',
          age: typeof s.age === 'number' ? Math.round(s.age) : null,
          height_cm: typeof s.height === 'number' ? s.height : null,
          weight: typeof s.weight === 'number' ? s.weight : null,
          experience: s.experienceLevel ?? null,
          goal: s.fitnessGoals?.[0] ?? null,
          fitness_goals: Array.isArray(s.fitnessGoals) ? s.fitnessGoals : [],
          weekly_target: typeof s.weeklyWorkoutTarget === 'number' ? Math.round(s.weeklyWorkoutTarget) : null,
          equipment: Array.isArray(s.availableEquipment) ? s.availableEquipment : [],
          default_rest_time: typeof s.defaultRestTime === 'number' ? Math.round(s.defaultRestTime) : 60,
          default_workout_duration:
            typeof s.defaultWorkoutDuration === 'number' ? Math.round(s.defaultWorkoutDuration) : 45,
          training_style: s.trainingStyle || 'Full Body / Strength',
          sound_enabled: Boolean(s.soundEnabled ?? true),
          reduced_motion_preference: s.reducedMotionPreference || 'system',
          week_starts_on_monday: s.weekStartsOnMonday !== false,
          onboarding_completed: Boolean(s.hasCompletedOnboarding),
          updated_at: nowIso,
        },
        { onConflict: 'id' }
      );
      if (profErr) return { ok: false, error: profErr.message };

      // 2. Custom exercises
      const customExercises = (snapshot.exercises || []).filter((ex) => ex && ex.isCustom);
      if (customExercises.length > 0) {
        const { error } = await client.from('exercises').upsert(
          customExercises.map((ex) => ({
            owner_scope: userId,
            user_id: userId,
            id: ex.id,
            name: ex.name,
            description: ex.description ?? null,
            muscle_group: ex.muscleGroup,
            type: ex.type,
            tracking_method: ex.trackingMethod,
            equipment: ex.equipment || 'Bodyweight',
            difficulty: ex.difficulty ?? null,
            movement_pattern: ex.movementPattern ?? null,
            popularity_rank: ex.popularityRank ?? null,
            aliases: ex.aliases ?? [],
            primary_muscles: ex.primaryMuscles ?? [],
            secondary_muscles: ex.secondaryMuscles ?? [],
            instructions: ex.instructions ?? [],
            variations: ex.variations ?? [],
            substitutions: ex.substitutions ?? [],
            default_rest_seconds: ex.defaultRestSeconds ?? null,
            requires_weight: Boolean(ex.requiresWeight),
            requires_reps: Boolean(ex.requiresReps),
            requires_duration: Boolean(ex.requiresDuration),
            requires_distance: Boolean(ex.requiresDistance),
            has_timer: Boolean(ex.hasTimer),
            is_custom: true,
            notes: ex.notes ?? null,
            deleted_at: null,
            updated_at: nowIso,
          })),
          { onConflict: 'owner_scope,id' }
        );
        if (error) return { ok: false, error: error.message };
      }

      // 3. Exercise favorites
      const deletedFavIds = new Set(
        tombstones.filter((t) => t.table === 'exercise_favorites').map((t) => t.id)
      );
      const favRows = favoriteExerciseIds
        .filter((id) => Boolean(id) && !deletedFavIds.has(id))
        .map((exerciseId) => ({
          user_id: userId,
          exercise_id: exerciseId,
          deleted_at: null,
          updated_at: nowIso,
        }));
      if (favRows.length > 0) {
        const { error } = await client
          .from('exercise_favorites')
          .upsert(favRows, { onConflict: 'user_id,exercise_id' });
        if (error) return { ok: false, error: error.message };
      }

      // 4. Workouts + workout_exercises + workout_sets
      const deletedWorkoutIds = new Set(
        tombstones.filter((t) => t.table === 'workouts').map((t) => t.id)
      );
      const liveWorkouts = (snapshot.workouts || []).filter(
        (w) => w && w.id && !deletedWorkoutIds.has(w.id)
      );

      if (liveWorkouts.length > 0) {
        const { error: wErr } = await client.from('workouts').upsert(
          liveWorkouts.map((w) => ({
            user_id: userId,
            id: w.id,
            name: w.name,
            date_key: w.date,
            start_time: w.startTime,
            end_time: w.endTime ?? null,
            status: w.status || 'completed',
            unit: w.unit === 'lb' ? 'lb' : 'kg',
            duration_sec: Math.max(0, Math.round(w.duration || 0)),
            total_sets: Math.max(0, Math.round(w.totalSets || 0)),
            total_reps: Math.max(0, Math.round(w.totalReps || 0)),
            total_volume: Math.max(0, Number(w.totalVolume || 0)),
            total_distance: typeof w.totalDistance === 'number' ? w.totalDistance : null,
            cardio_duration_sec: Math.max(0, Math.round(w.cardioDuration || 0)),
            core_duration_sec: Math.max(0, Math.round(w.coreDuration || 0)),
            rpe: typeof w.rpe === 'number' ? w.rpe : null,
            energy: typeof w.energy === 'number' ? w.energy : null,
            mood: typeof w.mood === 'number' ? w.mood : null,
            soreness: typeof w.soreness === 'number' ? w.soreness : null,
            notes: w.notes ?? null,
            template_id: w.templateId ?? null,
            program_id: w.programId ?? null,
            planned_workout_id: w.plannedWorkoutId ?? null,
            highlights: w.highlights ?? null,
            deleted_at: null,
            updated_at: nowIso,
          })),
          { onConflict: 'user_id,id' }
        );
        if (wErr) return { ok: false, error: wErr.message };

        const weRows = liveWorkouts.flatMap((w) =>
          (w.exercises || []).map((ex, idx) => ({
            user_id: userId,
            id: ex.id,
            workout_id: w.id,
            position: idx,
            exercise_id: ex.exerciseId,
            exercise_name: ex.exerciseName,
            muscle_group: ex.muscleGroup,
            tracking_method: ex.trackingMethod,
            requires_weight: Boolean(ex.requiresWeight),
            requires_reps: Boolean(ex.requiresReps),
            requires_duration: Boolean(ex.requiresDuration),
            requires_distance: Boolean(ex.requiresDistance),
            has_timer: Boolean(ex.hasTimer),
            notes: ex.notes ?? null,
            substituted_from_id: ex.substitutedFromId ?? null,
            deleted_at: null,
            updated_at: nowIso,
          }))
        );
        if (weRows.length > 0) {
          const { error: weErr } = await client
            .from('workout_exercises')
            .upsert(weRows, { onConflict: 'user_id,id' });
          if (weErr) return { ok: false, error: weErr.message };
        }

        const setRows = liveWorkouts.flatMap((w) =>
          (w.exercises || []).flatMap((ex) =>
            (ex.sets || []).map((set) => ({
              user_id: userId,
              id: set.id,
              workout_id: w.id,
              workout_exercise_id: ex.id,
              set_number: Math.max(1, Math.round(set.setNumber || 1)),
              set_type: set.type || 'working',
              weight: typeof set.weight === 'number' ? set.weight : null,
              reps: typeof set.reps === 'number' ? Math.round(set.reps) : null,
              duration_sec: typeof set.duration === 'number' ? Math.round(set.duration) : null,
              distance_m: typeof set.distance === 'number' ? set.distance : null,
              rpe: typeof set.rpe === 'number' ? set.rpe : null,
              completed: Boolean(set.completed),
              completed_at: set.completedAt ?? null,
              rest_duration_sec:
                typeof set.restDuration === 'number' ? Math.round(set.restDuration) : null,
              notes: set.notes ?? null,
              is_pr: Boolean(set.isPR),
              pr_badges: set.prBadges ?? null,
              deleted_at: null,
              updated_at: nowIso,
            }))
          )
        );
        if (setRows.length > 0) {
          const { error: setErr } = await client
            .from('workout_sets')
            .upsert(setRows, { onConflict: 'user_id,id' });
          if (setErr) return { ok: false, error: setErr.message };
        }
      }

      // 5. Templates (save custom + edited defaults)
      const deletedTemplateIds = new Set(
        tombstones.filter((t) => t.table === 'workout_templates').map((t) => t.id)
      );
      const templates = (snapshot.templates || []).filter(
        (t) => t && t.id && !deletedTemplateIds.has(t.id)
      );
      if (templates.length > 0) {
        const { error } = await client.from('workout_templates').upsert(
          templates.map((t) => ({
            user_id: userId,
            id: t.id,
            name: t.name,
            description: t.description ?? null,
            category: t.category ?? null,
            estimated_duration_minutes: t.estimatedDurationMinutes ?? null,
            is_default: Boolean(t.isDefault),
            exercises: t.exercises ?? [],
            deleted_at: null,
            updated_at: nowIso,
          })),
          { onConflict: 'user_id,id' }
        );
        if (error) return { ok: false, error: error.message };
      }

      // 6. Training programs
      const programs = (snapshot.programs || []).filter((p) => p && p.id);
      if (programs.length > 0) {
        const { error } = await client.from('training_programs').upsert(
          programs.map((p) => ({
            user_id: userId,
            id: p.id,
            name: p.name,
            description: p.description ?? null,
            goal: p.goal,
            level: p.level,
            duration_weeks: p.durationWeeks,
            days_per_week: p.daysPerWeek,
            template_ids: p.templateIds ?? [],
            weekly_split: p.weeklySplit ?? {},
            current_week: p.currentWeek ?? 1,
            started_at: p.startedAt ?? null,
            is_active: Boolean(p.isActive),
            is_default: Boolean(p.isDefault),
            deleted_at: null,
            updated_at: nowIso,
          })),
          { onConflict: 'user_id,id' }
        );
        if (error) return { ok: false, error: error.message };
      }

      // 7. Weekly schedule
      if (snapshot.weeklySchedule) {
        const { error } = await client.from('weekly_schedules').upsert(
          {
            user_id: userId,
            enabled: Boolean(snapshot.weeklySchedule.enabled),
            repeat_weekly: Boolean(snapshot.weeklySchedule.repeatWeekly),
            days: snapshot.weeklySchedule.days ?? {},
            updated_at: nowIso,
          },
          { onConflict: 'user_id' }
        );
        if (error) return { ok: false, error: error.message };
      }

      // 8. Planned workouts
      const planned = (snapshot.plannedWorkouts || []).filter((p) => p && p.id);
      if (planned.length > 0) {
        const { error } = await client.from('planned_workouts').upsert(
          planned.map((p) => ({
            user_id: userId,
            id: p.id,
            date_key: p.date,
            workout_name: p.workoutName,
            template_id: p.templateId ?? null,
            program_id: p.programId ?? null,
            completed_workout_id: p.completedWorkoutId ?? null,
            exercises: p.exercises ?? null,
            notes: p.notes ?? null,
            status: p.status || 'planned',
            rescheduled_from: p.rescheduledFrom ?? null,
            missed_reason: p.missedReason ?? null,
            missed_notes: p.missedNotes ?? null,
            deleted_at: null,
            updated_at: nowIso,
          })),
          { onConflict: 'user_id,id' }
        );
        if (error) return { ok: false, error: error.message };
      }

      // 9. Calendar day records
      const dayRecords = (snapshot.dayRecords || []).filter((d) => d && d.id && d.date);
      if (dayRecords.length > 0) {
        const { error } = await client.from('calendar_day_records').upsert(
          dayRecords.map((d) => ({
            user_id: userId,
            id: d.id,
            date_key: d.date,
            status: d.status,
            planned_workout_name: d.plannedWorkoutName ?? null,
            planned_workout_id: d.plannedWorkoutId ?? null,
            rescheduled_from: d.rescheduledFrom ?? null,
            rescheduled_to: d.rescheduledTo ?? null,
            missed_reason: d.missedReason ?? null,
            missed_notes: d.missedNotes ?? null,
            rest_reason: d.restReason ?? null,
            rest_notes: d.restNotes ?? null,
            recovery_notes: d.recoveryNotes ?? null,
            notes: d.notes ?? null,
            deleted_at: null,
            updated_at: nowIso,
          })),
          { onConflict: 'user_id,date_key' }
        );
        if (error) return { ok: false, error: error.message };
      }

      // 10. Body metrics
      const deletedMetricIds = new Set(
        tombstones.filter((t) => t.table === 'body_metrics').map((t) => t.id)
      );
      const metrics = (snapshot.bodyMetrics || []).filter(
        (m) => m && m.id && !deletedMetricIds.has(m.id)
      );
      if (metrics.length > 0) {
        const { error } = await client.from('body_metrics').upsert(
          metrics.map((m) => ({
            user_id: userId,
            id: m.id,
            date_key: m.date,
            weight: m.weight,
            unit: m.unit === 'lb' ? 'lb' : 'kg',
            waist: typeof m.waist === 'number' ? m.waist : null,
            chest: typeof m.chest === 'number' ? m.chest : null,
            arms: typeof m.arms === 'number' ? m.arms : null,
            thighs: typeof m.thighs === 'number' ? m.thighs : null,
            body_fat_percent: typeof m.bodyFatPercent === 'number' ? m.bodyFatPercent : null,
            notes: m.notes ?? null,
            created_at: m.createdAt || nowIso,
            deleted_at: null,
            updated_at: nowIso,
          })),
          { onConflict: 'user_id,id' }
        );
        if (error) return { ok: false, error: error.message };
      }

      // 11. Propagate soft-delete tombstones so other devices remove deleted items cleanly
      for (const entry of tombstones) {
        const deleteIso = entry.deletedAt || nowIso;
        if (entry.table === 'exercise_favorites') {
          await client
            .from('exercise_favorites')
            .upsert(
              {
                user_id: userId,
                exercise_id: entry.id,
                deleted_at: deleteIso,
                updated_at: nowIso,
              },
              { onConflict: 'user_id,exercise_id' }
            );
        } else if (entry.table === 'exercises') {
          await client
            .from('exercises')
            .update({ deleted_at: deleteIso, updated_at: nowIso })
            .eq('owner_scope', userId)
            .eq('id', entry.id);
        } else {
          await client
            .from(entry.table)
            .update({ deleted_at: deleteIso, updated_at: nowIso })
            .eq('user_id', userId)
            .eq('id', entry.id);
        }
      }

      // 12. Device sync heartbeat
      if (device) {
        await client.from('user_devices').upsert(
          {
            user_id: userId,
            id: device.id,
            platform: device.platform,
            device_label: device.deviceLabel,
            last_seen_at: device.lastSeenAt,
            last_synced_at: nowIso,
            updated_at: nowIso,
          },
          { onConflict: 'user_id,id' }
        );
      }

      return { ok: true, syncedAt: nowIso };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Relational sync failed.',
      };
    }
  }

  async pullDelta(params: {
    userId: string;
    cursors: SyncCursorMap;
  }): Promise<DeltaPullResult> {
    const client = getSupabaseClient();
    if (!client) throw new Error('Cloud sync is not configured.');

    const { userId, cursors } = params;
    const out = emptyDelta(cursors);

    const applyCursor = (table: SyncTableName, ts: unknown) => {
      out.cursors[table] = maxIso(out.cursors[table], ts);
    };

    // 1. Profile delta
    {
      let q = client.from('profiles').select('*').eq('id', userId);
      if (cursors.profiles) q = q.gt('updated_at', cursors.profiles);
      const { data } = await q.maybeSingle();
      if (data) {
        const row = data as Record<string, unknown>;
        const goals = Array.isArray(row.fitness_goals) && row.fitness_goals.length > 0
          ? (row.fitness_goals as string[])
          : typeof row.goal === 'string' && row.goal
            ? [row.goal]
            : undefined;
        out.profile = {
          updatedAt: String(row.updated_at),
          settings: {
            ...(typeof row.display_name === 'string' && row.display_name ? { name: row.display_name } : {}),
            preferredUnit: row.unit === 'lb' ? 'lb' : 'kg',
            ...(typeof row.age === 'number' ? { age: row.age } : {}),
            ...(row.height_cm !== null && row.height_cm !== undefined ? { height: Number(row.height_cm) } : {}),
            ...(row.weight !== null && row.weight !== undefined ? { weight: Number(row.weight) } : {}),
            ...(typeof row.experience === 'string' ? { experienceLevel: row.experience as DifficultyLevel } : {}),
            ...(goals ? { fitnessGoals: goals } : {}),
            ...(typeof row.weekly_target === 'number' ? { weeklyWorkoutTarget: row.weekly_target } : {}),
            ...(Array.isArray(row.equipment) ? { availableEquipment: row.equipment as string[] } : {}),
            ...(typeof row.default_rest_time === 'number' ? { defaultRestTime: row.default_rest_time } : {}),
            ...(typeof row.default_workout_duration === 'number'
              ? { defaultWorkoutDuration: row.default_workout_duration }
              : {}),
            ...(typeof row.training_style === 'string' ? { trainingStyle: row.training_style } : {}),
            ...(typeof row.sound_enabled === 'boolean' ? { soundEnabled: row.sound_enabled } : {}),
            ...(typeof row.reduced_motion_preference === 'string'
              ? { reducedMotionPreference: row.reduced_motion_preference as UserSettings['reducedMotionPreference'] }
              : {}),
            ...(typeof row.week_starts_on_monday === 'boolean'
              ? { weekStartsOnMonday: row.week_starts_on_monday }
              : {}),
            hasCompletedOnboarding: Boolean(row.onboarding_completed),
          },
        };
        applyCursor('profiles', row.updated_at);
        out.hasChanges = true;
      }
    }

    // 2. Custom exercises delta
    {
      let q = client.from('exercises').select('*').eq('owner_scope', userId);
      if (cursors.exercises) q = q.gt('updated_at', cursors.exercises);
      const { data } = await q;
      for (const raw of (data || []) as Array<Record<string, unknown>>) {
        applyCursor('exercises', raw.updated_at);
        out.hasChanges = true;
        if (raw.deleted_at) {
          out.exercises.deletedIds.push(String(raw.id));
        } else {
          out.exercises.upserted.push({
            id: String(raw.id),
            name: String(raw.name),
            description: raw.description ? String(raw.description) : undefined,
            muscleGroup: raw.muscle_group as MuscleGroup,
            type: raw.type as ExerciseType,
            trackingMethod: raw.tracking_method as TrackingMethod,
            equipment: String(raw.equipment || 'Bodyweight'),
            difficulty: raw.difficulty ? (raw.difficulty as DifficultyLevel) : undefined,
            movementPattern: raw.movement_pattern ? (raw.movement_pattern as MovementPattern) : undefined,
            popularityRank: raw.popularity_rank as 1 | 2 | 3 | undefined,
            aliases: Array.isArray(raw.aliases) ? (raw.aliases as string[]) : undefined,
            primaryMuscles: Array.isArray(raw.primary_muscles)
              ? (raw.primary_muscles as AnatomicalMuscle[])
              : undefined,
            secondaryMuscles: Array.isArray(raw.secondary_muscles)
              ? (raw.secondary_muscles as AnatomicalMuscle[])
              : undefined,
            instructions: Array.isArray(raw.instructions) ? (raw.instructions as string[]) : undefined,
            variations: Array.isArray(raw.variations) ? (raw.variations as string[]) : undefined,
            substitutions: Array.isArray(raw.substitutions) ? (raw.substitutions as string[]) : undefined,
            defaultRestSeconds:
              typeof raw.default_rest_seconds === 'number' ? raw.default_rest_seconds : undefined,
            requiresWeight: Boolean(raw.requires_weight),
            requiresReps: Boolean(raw.requires_reps),
            requiresDuration: Boolean(raw.requires_duration),
            requiresDistance: Boolean(raw.requires_distance),
            hasTimer: Boolean(raw.has_timer),
            isCustom: Boolean(raw.is_custom),
            notes: raw.notes ? String(raw.notes) : undefined,
          });
        }
      }
    }

    // 3. Favorites delta
    {
      let q = client.from('exercise_favorites').select('*').eq('user_id', userId);
      if (cursors.exercise_favorites) q = q.gt('updated_at', cursors.exercise_favorites);
      const { data } = await q;
      for (const raw of (data || []) as Array<Record<string, unknown>>) {
        applyCursor('exercise_favorites', raw.updated_at);
        out.hasChanges = true;
        if (raw.deleted_at) {
          out.favorites.deletedIds.push(String(raw.exercise_id));
        } else {
          out.favorites.upsertedIds.push(String(raw.exercise_id));
        }
      }
    }

    // 4. Workouts delta (+ nested exercises & sets for changed workouts)
    {
      let q = client.from('workouts').select('*').eq('user_id', userId);
      if (cursors.workouts) q = q.gt('updated_at', cursors.workouts);
      const { data } = await q;
      const changedLiveIds: string[] = [];
      const workoutRows = (data || []) as Array<Record<string, unknown>>;

      for (const raw of workoutRows) {
        applyCursor('workouts', raw.updated_at);
        out.hasChanges = true;
        if (raw.deleted_at) {
          out.workouts.deletedIds.push(String(raw.id));
        } else {
          changedLiveIds.push(String(raw.id));
        }
      }

      if (changedLiveIds.length > 0) {
        const [{ data: weData }, { data: setData }] = await Promise.all([
          client
            .from('workout_exercises')
            .select('*')
            .eq('user_id', userId)
            .in('workout_id', changedLiveIds)
            .is('deleted_at', null)
            .order('position', { ascending: true }),
          client
            .from('workout_sets')
            .select('*')
            .eq('user_id', userId)
            .in('workout_id', changedLiveIds)
            .is('deleted_at', null)
            .order('set_number', { ascending: true }),
        ]);

        const setsByEx = new Map<string, WorkoutSet[]>();
        for (const sr of (setData || []) as Array<Record<string, unknown>>) {
          const key = String(sr.workout_exercise_id);
          const list = setsByEx.get(key) || [];
          list.push({
            id: String(sr.id),
            setNumber: Number(sr.set_number),
            type: (sr.set_type || 'working') as WorkoutSetType,
            weight: sr.weight !== null && sr.weight !== undefined ? Number(sr.weight) : undefined,
            reps: sr.reps !== null && sr.reps !== undefined ? Number(sr.reps) : undefined,
            duration: sr.duration_sec !== null && sr.duration_sec !== undefined ? Number(sr.duration_sec) : undefined,
            distance: sr.distance_m !== null && sr.distance_m !== undefined ? Number(sr.distance_m) : undefined,
            rpe: sr.rpe !== null && sr.rpe !== undefined ? Number(sr.rpe) : undefined,
            completed: Boolean(sr.completed),
            completedAt: sr.completed_at ? String(sr.completed_at) : undefined,
            restDuration:
              sr.rest_duration_sec !== null && sr.rest_duration_sec !== undefined
                ? Number(sr.rest_duration_sec)
                : undefined,
            notes: sr.notes ? String(sr.notes) : undefined,
            isPR: Boolean(sr.is_pr),
            prBadges: Array.isArray(sr.pr_badges) ? (sr.pr_badges as string[]) : undefined,
          });
          setsByEx.set(key, list);
        }

        const exByWorkout = new Map<string, WorkoutExercise[]>();
        for (const er of (weData || []) as Array<Record<string, unknown>>) {
          const key = String(er.workout_id);
          const list = exByWorkout.get(key) || [];
          list.push({
            id: String(er.id),
            exerciseId: String(er.exercise_id),
            exerciseName: String(er.exercise_name),
            muscleGroup: er.muscle_group as MuscleGroup,
            trackingMethod: er.tracking_method as TrackingMethod,
            requiresWeight: Boolean(er.requires_weight),
            requiresReps: Boolean(er.requires_reps),
            requiresDuration: Boolean(er.requires_duration),
            requiresDistance: Boolean(er.requires_distance),
            hasTimer: Boolean(er.has_timer),
            notes: er.notes ? String(er.notes) : undefined,
            substitutedFromId: er.substituted_from_id ? String(er.substituted_from_id) : undefined,
            sets: setsByEx.get(String(er.id)) || [],
          });
          exByWorkout.set(key, list);
        }

        for (const raw of workoutRows) {
          if (raw.deleted_at) continue;
          const id = String(raw.id);
          out.workouts.upserted.push({
            id,
            name: String(raw.name),
            date: String(raw.date_key),
            startTime: String(raw.start_time),
            endTime: raw.end_time ? String(raw.end_time) : undefined,
            status: (raw.status || 'completed') as Workout['status'],
            unit: raw.unit === 'lb' ? 'lb' : 'kg',
            duration: Number(raw.duration_sec || 0),
            exercises: exByWorkout.get(id) || [],
            totalSets: Number(raw.total_sets || 0),
            totalReps: Number(raw.total_reps || 0),
            totalVolume: Number(raw.total_volume || 0),
            totalDistance:
              raw.total_distance !== null && raw.total_distance !== undefined
                ? Number(raw.total_distance)
                : undefined,
            cardioDuration: Number(raw.cardio_duration_sec || 0),
            coreDuration: Number(raw.core_duration_sec || 0),
            rpe: raw.rpe !== null && raw.rpe !== undefined ? Number(raw.rpe) : undefined,
            energy: raw.energy !== null && raw.energy !== undefined ? Number(raw.energy) : undefined,
            mood: raw.mood !== null && raw.mood !== undefined ? Number(raw.mood) : undefined,
            soreness: raw.soreness !== null && raw.soreness !== undefined ? Number(raw.soreness) : undefined,
            notes: raw.notes ? String(raw.notes) : undefined,
            templateId: raw.template_id ? String(raw.template_id) : undefined,
            programId: raw.program_id ? String(raw.program_id) : undefined,
            plannedWorkoutId: raw.planned_workout_id ? String(raw.planned_workout_id) : undefined,
            highlights: (raw.highlights as Workout['highlights']) ?? undefined,
          });
        }
      }
    }

    // 5. Templates delta
    {
      let q = client.from('workout_templates').select('*').eq('user_id', userId);
      if (cursors.workout_templates) q = q.gt('updated_at', cursors.workout_templates);
      const { data } = await q;
      for (const raw of (data || []) as Array<Record<string, unknown>>) {
        applyCursor('workout_templates', raw.updated_at);
        out.hasChanges = true;
        if (raw.deleted_at) {
          out.templates.deletedIds.push(String(raw.id));
        } else {
          out.templates.upserted.push({
            id: String(raw.id),
            name: String(raw.name),
            description: raw.description ? String(raw.description) : undefined,
            category: raw.category ? (raw.category as WorkoutTemplate['category']) : undefined,
            estimatedDurationMinutes:
              typeof raw.estimated_duration_minutes === 'number'
                ? raw.estimated_duration_minutes
                : undefined,
            isDefault: Boolean(raw.is_default),
            exercises: Array.isArray(raw.exercises)
              ? (raw.exercises as WorkoutTemplate['exercises'])
              : [],
          });
        }
      }
    }

    // 6. Training programs delta
    {
      let q = client.from('training_programs').select('*').eq('user_id', userId);
      if (cursors.training_programs) q = q.gt('updated_at', cursors.training_programs);
      const { data } = await q;
      for (const raw of (data || []) as Array<Record<string, unknown>>) {
        applyCursor('training_programs', raw.updated_at);
        out.hasChanges = true;
        if (raw.deleted_at) {
          out.programs.deletedIds.push(String(raw.id));
        } else {
          out.programs.upserted.push({
            id: String(raw.id),
            name: String(raw.name),
            description: String(raw.description || ''),
            goal: raw.goal as ProgramGoal,
            level: raw.level as DifficultyLevel,
            durationWeeks: Number(raw.duration_weeks || 8),
            daysPerWeek: Number(raw.days_per_week || 3),
            templateIds: Array.isArray(raw.template_ids) ? (raw.template_ids as string[]) : [],
            weeklySplit: (raw.weekly_split || {}) as TrainingProgram['weeklySplit'],
            currentWeek: Number(raw.current_week || 1),
            startedAt: raw.started_at ? String(raw.started_at) : undefined,
            isActive: Boolean(raw.is_active),
            isDefault: Boolean(raw.is_default),
          });
        }
      }
    }

    // 7. Weekly schedule delta
    {
      let q = client.from('weekly_schedules').select('*').eq('user_id', userId);
      if (cursors.weekly_schedules) q = q.gt('updated_at', cursors.weekly_schedules);
      const { data } = await q.maybeSingle();
      if (data) {
        const raw = data as Record<string, unknown>;
        applyCursor('weekly_schedules', raw.updated_at);
        out.hasChanges = true;
        out.weeklySchedule = {
          enabled: Boolean(raw.enabled),
          repeatWeekly: Boolean(raw.repeat_weekly),
          days: (raw.days || {}) as WeeklySchedule['days'],
          updatedAt: String(raw.updated_at),
        };
      }
    }

    // 8. Planned workouts delta
    {
      let q = client.from('planned_workouts').select('*').eq('user_id', userId);
      if (cursors.planned_workouts) q = q.gt('updated_at', cursors.planned_workouts);
      const { data } = await q;
      for (const raw of (data || []) as Array<Record<string, unknown>>) {
        applyCursor('planned_workouts', raw.updated_at);
        out.hasChanges = true;
        if (raw.deleted_at) {
          out.plannedWorkouts.deletedIds.push(String(raw.id));
        } else {
          out.plannedWorkouts.upserted.push({
            id: String(raw.id),
            date: String(raw.date_key),
            workoutName: String(raw.workout_name),
            templateId: raw.template_id ? String(raw.template_id) : undefined,
            programId: raw.program_id ? String(raw.program_id) : undefined,
            completedWorkoutId: raw.completed_workout_id ? String(raw.completed_workout_id) : undefined,
            exercises: Array.isArray(raw.exercises)
              ? (raw.exercises as PlannedWorkout['exercises'])
              : undefined,
            notes: raw.notes ? String(raw.notes) : undefined,
            status: (raw.status || 'planned') as PlannedWorkout['status'],
            rescheduledFrom: raw.rescheduled_from ? String(raw.rescheduled_from) : undefined,
            missedReason: raw.missed_reason ? (raw.missed_reason as PlannedWorkout['missedReason']) : undefined,
            missedNotes: raw.missed_notes ? String(raw.missed_notes) : undefined,
          });
        }
      }
    }

    // 9. Calendar day records delta
    {
      let q = client.from('calendar_day_records').select('*').eq('user_id', userId);
      if (cursors.calendar_day_records) q = q.gt('updated_at', cursors.calendar_day_records);
      const { data } = await q;
      for (const raw of (data || []) as Array<Record<string, unknown>>) {
        applyCursor('calendar_day_records', raw.updated_at);
        out.hasChanges = true;
        if (raw.deleted_at) {
          out.dayRecords.deletedIds.push(String(raw.id));
        } else {
          out.dayRecords.upserted.push({
            id: String(raw.id),
            date: String(raw.date_key),
            status: raw.status as CalendarDayRecord['status'],
            plannedWorkoutName: raw.planned_workout_name ? String(raw.planned_workout_name) : undefined,
            plannedWorkoutId: raw.planned_workout_id ? String(raw.planned_workout_id) : undefined,
            rescheduledFrom: raw.rescheduled_from ? String(raw.rescheduled_from) : undefined,
            rescheduledTo: raw.rescheduled_to ? String(raw.rescheduled_to) : undefined,
            missedReason: raw.missed_reason ? (raw.missed_reason as CalendarDayRecord['missedReason']) : undefined,
            missedNotes: raw.missed_notes ? String(raw.missed_notes) : undefined,
            restReason: raw.rest_reason ? (raw.rest_reason as CalendarDayRecord['restReason']) : undefined,
            restNotes: raw.rest_notes ? String(raw.rest_notes) : undefined,
            recoveryNotes: raw.recovery_notes ? String(raw.recovery_notes) : undefined,
            notes: raw.notes ? String(raw.notes) : undefined,
          });
        }
      }
    }

    // 10. Body metrics delta
    {
      let q = client.from('body_metrics').select('*').eq('user_id', userId);
      if (cursors.body_metrics) q = q.gt('updated_at', cursors.body_metrics);
      const { data } = await q;
      for (const raw of (data || []) as Array<Record<string, unknown>>) {
        applyCursor('body_metrics', raw.updated_at);
        out.hasChanges = true;
        if (raw.deleted_at) {
          out.bodyMetrics.deletedIds.push(String(raw.id));
        } else {
          out.bodyMetrics.upserted.push({
            id: String(raw.id),
            date: String(raw.date_key),
            weight: Number(raw.weight),
            unit: raw.unit === 'lb' ? 'lb' : 'kg',
            waist: raw.waist !== null && raw.waist !== undefined ? Number(raw.waist) : undefined,
            chest: raw.chest !== null && raw.chest !== undefined ? Number(raw.chest) : undefined,
            arms: raw.arms !== null && raw.arms !== undefined ? Number(raw.arms) : undefined,
            thighs: raw.thighs !== null && raw.thighs !== undefined ? Number(raw.thighs) : undefined,
            bodyFatPercent:
              raw.body_fat_percent !== null && raw.body_fat_percent !== undefined
                ? Number(raw.body_fat_percent)
                : undefined,
            notes: raw.notes ? String(raw.notes) : undefined,
            createdAt: String(raw.created_at || raw.updated_at),
          });
        }
      }
    }

    return out;
  }

  async upsertActiveWorkout(params: {
    userId: string;
    deviceId: string;
    deviceLabel: string;
    state: ActiveWorkoutState;
  }): Promise<void> {
    const client = getSupabaseClient();
    if (!client) return;
    const nowIso = new Date().toISOString();
    await client.from('active_workouts').upsert(
      {
        user_id: params.userId,
        device_id: params.deviceId,
        device_label: params.deviceLabel,
        state: params.state,
        last_updated_at: params.state.lastUpdatedAt || nowIso,
        updated_at: nowIso,
      },
      { onConflict: 'user_id' }
    );
  }

  async fetchActiveWorkout(userId: string): Promise<RemoteActiveWorkout | null> {
    const client = getSupabaseClient();
    if (!client) return null;
    const { data, error } = await client
      .from('active_workouts')
      .select('user_id, device_id, device_label, state, last_updated_at, updated_at')
      .eq('user_id', userId)
      .maybeSingle();
    if (error || !data) return null;
    const row = data as Record<string, unknown>;
    return {
      userId: String(row.user_id),
      deviceId: String(row.device_id),
      deviceLabel: row.device_label ? String(row.device_label) : null,
      state: row.state as ActiveWorkoutState,
      lastUpdatedAt: String(row.last_updated_at),
      updatedAt: String(row.updated_at),
    };
  }

  async clearActiveWorkout(userId: string): Promise<void> {
    const client = getSupabaseClient();
    if (!client) return;
    await client.from('active_workouts').delete().eq('user_id', userId);
  }

  subscribeToRealtime(userId: string, onChange: () => void): () => void {
    const client = getSupabaseClient();
    if (!client) return () => {};
    const channel = client
      .channel(`kinetic-sync-${userId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'workouts', filter: `user_id=eq.${userId}` },
        onChange
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'body_metrics', filter: `user_id=eq.${userId}` },
        onChange
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'planned_workouts', filter: `user_id=eq.${userId}` },
        onChange
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'exercise_favorites', filter: `user_id=eq.${userId}` },
        onChange
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'active_workouts', filter: `user_id=eq.${userId}` },
        onChange
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }
}
