import { KINETIC_SCHEMA_VERSION, KineticPersistedSnapshot } from '../../domain/models/storage';
import { ActivityDaySummary, UserSettings } from '../../domain/models/workout';
import { ActivitySessionRecord } from '../activity/activitySessionTypes';
import {
  getSupabaseClient,
  isSupabaseConfigured,
  type ProfileRow,
  type UserSnapshotRow,
} from '../supabaseClient';
import type {
  CloudProfileRecord,
  CloudPushResult,
  CloudSnapshotRecord,
  CloudSyncProvider,
} from './syncTypes';

function mapSnapshotRow(row: UserSnapshotRow): CloudSnapshotRecord {
  return {
    userId: row.user_id,
    schemaVersion: row.schema_version ?? KINETIC_SCHEMA_VERSION,
    revision: row.revision ?? 1,
    snapshot: row.snapshot,
    updatedAt: row.updated_at,
  };
}

function mapProfileRow(row: ProfileRow): CloudProfileRecord {
  return {
    id: row.id,
    displayName: row.display_name || 'Athlete',
    email: row.email || '',
    unit: row.unit === 'lb' ? 'lb' : 'kg',
    age: row.age ?? null,
    heightCm: row.height_cm ?? null,
    weight: row.weight ?? null,
    experience: row.experience ?? null,
    goal: row.goal ?? null,
    weeklyTarget: row.weekly_target ?? null,
    equipment: Array.isArray(row.equipment) ? row.equipment : [],
    onboardingCompleted: Boolean(row.onboarding_completed),
    updatedAt: row.updated_at,
  };
}

function sanitizeForCloud(snapshot: KineticPersistedSnapshot): KineticPersistedSnapshot {
  return {
    ...snapshot,
    schemaVersion: KINETIC_SCHEMA_VERSION,
    activeWorkout: null,
  };
}

/**
 * Supabase implementation of CloudSyncProvider targeting live tables:
 * public.profiles, public.user_snapshots, public.daily_activities, public.activity_sessions.
 */
export class SupabaseCloudSyncProvider implements CloudSyncProvider {
  isConfigured(): boolean {
    return isSupabaseConfigured();
  }

  async pullSnapshot(userId: string): Promise<CloudSnapshotRecord | null> {
    const client = getSupabaseClient();
    if (!client) {
      throw new Error('Cloud sync is not configured.');
    }

    const { data, error } = await client
      .from('user_snapshots')
      .select('user_id, schema_version, revision, snapshot, updated_at')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) {
      throw new Error(error.message);
    }
    if (!data) return null;
    return mapSnapshotRow(data as UserSnapshotRow);
  }

  async pushSnapshot(params: {
    userId: string;
    snapshot: KineticPersistedSnapshot;
    expectedRevision: number;
  }): Promise<CloudPushResult> {
    const client = getSupabaseClient();
    if (!client) {
      return { ok: false, conflict: false, error: 'Cloud sync is not configured.' };
    }

    const payload = sanitizeForCloud(params.snapshot);
    const nowIso = new Date().toISOString();

    try {
      if (params.expectedRevision <= 0) {
        const { data, error } = await client
          .from('user_snapshots')
          .insert({
            user_id: params.userId,
            schema_version: KINETIC_SCHEMA_VERSION,
            revision: 1,
            snapshot: payload,
            updated_at: nowIso,
          })
          .select('revision, updated_at')
          .single();

        if (!error && data) {
          return {
            ok: true,
            revision: (data as { revision: number }).revision ?? 1,
            updatedAt: (data as { updated_at: string }).updated_at ?? nowIso,
          };
        }

        // Unique violation means another device already created revision 1+
        if (error && (error.code === '23505' || error.message.toLowerCase().includes('duplicate'))) {
          const remote = await this.pullSnapshot(params.userId);
          if (remote) {
            return { ok: false, conflict: true, remote };
          }
        }

        return { ok: false, conflict: false, error: error?.message || 'Failed to save cloud snapshot.' };
      }

      const nextRevision = params.expectedRevision + 1;
      const { data, error } = await client
        .from('user_snapshots')
        .update({
          schema_version: KINETIC_SCHEMA_VERSION,
          revision: nextRevision,
          snapshot: payload,
          updated_at: nowIso,
        })
        .eq('user_id', params.userId)
        .eq('revision', params.expectedRevision)
        .select('revision, updated_at');

      if (error) {
        return { ok: false, conflict: false, error: error.message };
      }

      if (Array.isArray(data) && data.length > 0) {
        const row = data[0] as { revision: number; updated_at: string };
        return {
          ok: true,
          revision: row.revision ?? nextRevision,
          updatedAt: row.updated_at ?? nowIso,
        };
      }

      // 0 rows matched -> optimistic concurrency conflict; fetch latest remote state
      const remote = await this.pullSnapshot(params.userId);
      if (remote) {
        return { ok: false, conflict: true, remote };
      }

      // Remote row was deleted in the meantime; retry insert as revision 1
      return this.pushSnapshot({
        userId: params.userId,
        snapshot: payload,
        expectedRevision: 0,
      });
    } catch (err) {
      return {
        ok: false,
        conflict: false,
        error: err instanceof Error ? err.message : 'Network error during cloud sync.',
      };
    }
  }

  async fetchProfile(userId: string): Promise<CloudProfileRecord | null> {
    const client = getSupabaseClient();
    if (!client) return null;

    const { data, error } = await client
      .from('profiles')
      .select(
        'id, display_name, email, unit, age, height_cm, weight, experience, goal, weekly_target, equipment, onboarding_completed, created_at, updated_at'
      )
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      throw new Error(error.message);
    }
    if (!data) return null;
    return mapProfileRow(data as ProfileRow);
  }

  async upsertProfile(params: {
    userId: string;
    settings: UserSettings;
    email?: string;
    onboardingCompleted?: boolean;
  }): Promise<void> {
    const client = getSupabaseClient();
    if (!client) {
      throw new Error('Cloud sync is not configured.');
    }

    const { settings, userId, email, onboardingCompleted } = params;
    const { error } = await client.from('profiles').upsert(
      {
        id: userId,
        display_name: settings.name?.trim() || 'Athlete',
        email: email?.trim().toLowerCase() ?? '',
        unit: settings.preferredUnit === 'lb' ? 'lb' : 'kg',
        age: typeof settings.age === 'number' ? Math.round(settings.age) : null,
        height_cm: typeof settings.height === 'number' ? settings.height : null,
        weight: typeof settings.weight === 'number' ? settings.weight : null,
        experience: settings.experienceLevel ?? null,
        goal: settings.fitnessGoals?.[0] ?? null,
        weekly_target:
          typeof settings.weeklyWorkoutTarget === 'number'
            ? Math.round(settings.weeklyWorkoutTarget)
            : null,
        equipment: Array.isArray(settings.availableEquipment) ? settings.availableEquipment : [],
        onboarding_completed:
          onboardingCompleted !== undefined
            ? onboardingCompleted
            : Boolean(settings.hasCompletedOnboarding),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );

    if (error) {
      throw new Error(error.message);
    }
  }

  async upsertDailyActivity(params: {
    userId: string;
    summary: ActivityDaySummary;
  }): Promise<void> {
    const client = getSupabaseClient();
    if (!client) {
      throw new Error('Cloud sync is not configured.');
    }

    const { userId, summary } = params;
    const { error } = await client.from('daily_activities').upsert(
      {
        user_id: userId,
        date_key: summary.date,
        steps: Math.max(0, Math.round(summary.steps ?? 0)),
        distance_m: Math.max(0, summary.distance ?? 0),
        active_calories: Math.max(0, summary.activeCalories ?? 0),
        source: summary.source === 'none' ? 'web' : summary.source,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,date_key' }
    );

    if (error) {
      throw new Error(error.message);
    }
  }

  async upsertActivitySession(params: {
    userId: string;
    session: ActivitySessionRecord;
  }): Promise<void> {
    const client = getSupabaseClient();
    if (!client) {
      throw new Error('Cloud sync is not configured.');
    }

    const { userId, session } = params;
    const { error } = await client.from('activity_sessions').upsert(
      {
        user_id: userId,
        client_session_id: session.clientSessionId,
        activity_type: session.activityType,
        date_key: session.dateKey,
        started_at: session.startedAt,
        ended_at: session.endedAt,
        duration_sec: Math.max(0, Math.round(session.durationSec)),
        distance_m: Math.max(0, session.distanceM),
        avg_pace_sec_per_km:
          session.avgPaceSecPerKm !== null && Number.isFinite(session.avgPaceSecPerKm)
            ? Math.round(session.avgPaceSecPerKm)
            : null,
        calories: Math.max(0, session.calories),
        steps:
          typeof session.steps === 'number' && Number.isFinite(session.steps)
            ? Math.max(0, Math.round(session.steps))
            : null,
        route_geojson: session.routeGeoJson,
        source: session.source,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,client_session_id' }
    );

    if (error) {
      throw new Error(error.message);
    }
  }
}
