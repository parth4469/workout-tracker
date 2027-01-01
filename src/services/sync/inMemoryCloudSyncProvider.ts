import { KINETIC_SCHEMA_VERSION, KineticPersistedSnapshot } from '../../domain/models/storage';
import { ActivityDaySummary, UserSettings } from '../../domain/models/workout';
import { ActivitySessionRecord } from '../activity/activitySessionTypes';
import type {
  CloudProfileRecord,
  CloudPushResult,
  CloudSnapshotRecord,
  CloudSyncProvider,
} from './syncTypes';

function cloneValue<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/**
 * Deterministic in-memory CloudSyncProvider mirroring optimistic revision locking
 * for automated Node tests (offline simulation + call counters).
 */
export class InMemoryCloudSyncProvider implements CloudSyncProvider {
  public simulateOffline = false;
  public snapshots = new Map<string, CloudSnapshotRecord>();
  public profiles = new Map<string, CloudProfileRecord>();
  public dailyActivities = new Map<string, ActivityDaySummary>();
  public activitySessions = new Map<string, ActivitySessionRecord>();

  public callCounts = {
    pullSnapshot: 0,
    pushSnapshot: 0,
    fetchProfile: 0,
    upsertProfile: 0,
    upsertDailyActivity: 0,
    upsertActivitySession: 0,
  };

  isConfigured(): boolean {
    return true;
  }

  get totalCalls(): number {
    return (
      this.callCounts.pullSnapshot +
      this.callCounts.pushSnapshot +
      this.callCounts.fetchProfile +
      this.callCounts.upsertProfile +
      this.callCounts.upsertDailyActivity +
      this.callCounts.upsertActivitySession
    );
  }

  async pullSnapshot(userId: string): Promise<CloudSnapshotRecord | null> {
    this.callCounts.pullSnapshot += 1;
    if (this.simulateOffline) {
      throw new Error('Network offline.');
    }
    const existing = this.snapshots.get(userId);
    return existing ? cloneValue(existing) : null;
  }

  async pushSnapshot(params: {
    userId: string;
    snapshot: KineticPersistedSnapshot;
    expectedRevision: number;
  }): Promise<CloudPushResult> {
    this.callCounts.pushSnapshot += 1;
    if (this.simulateOffline) {
      return { ok: false, conflict: false, error: 'Network offline.' };
    }

    const nowIso = new Date().toISOString();
    const existing = this.snapshots.get(params.userId);
    const sanitized: KineticPersistedSnapshot = {
      ...cloneValue(params.snapshot),
      schemaVersion: KINETIC_SCHEMA_VERSION,
      activeWorkout: null,
    };

    if (params.expectedRevision <= 0) {
      if (existing) {
        return { ok: false, conflict: true, remote: cloneValue(existing) };
      }
      const created: CloudSnapshotRecord = {
        userId: params.userId,
        schemaVersion: KINETIC_SCHEMA_VERSION,
        revision: 1,
        snapshot: sanitized,
        updatedAt: nowIso,
      };
      this.snapshots.set(params.userId, created);
      return { ok: true, revision: 1, updatedAt: nowIso };
    }

    if (!existing) {
      const created: CloudSnapshotRecord = {
        userId: params.userId,
        schemaVersion: KINETIC_SCHEMA_VERSION,
        revision: 1,
        snapshot: sanitized,
        updatedAt: nowIso,
      };
      this.snapshots.set(params.userId, created);
      return { ok: true, revision: 1, updatedAt: nowIso };
    }

    if (existing.revision !== params.expectedRevision) {
      return { ok: false, conflict: true, remote: cloneValue(existing) };
    }

    const nextRevision = existing.revision + 1;
    const updated: CloudSnapshotRecord = {
      userId: params.userId,
      schemaVersion: KINETIC_SCHEMA_VERSION,
      revision: nextRevision,
      snapshot: sanitized,
      updatedAt: nowIso,
    };
    this.snapshots.set(params.userId, updated);
    return { ok: true, revision: nextRevision, updatedAt: nowIso };
  }

  async fetchProfile(userId: string): Promise<CloudProfileRecord | null> {
    this.callCounts.fetchProfile += 1;
    if (this.simulateOffline) {
      throw new Error('Network offline.');
    }
    const existing = this.profiles.get(userId);
    return existing ? cloneValue(existing) : null;
  }

  async upsertProfile(params: {
    userId: string;
    settings: UserSettings;
    email?: string;
    onboardingCompleted?: boolean;
  }): Promise<void> {
    this.callCounts.upsertProfile += 1;
    if (this.simulateOffline) {
      throw new Error('Network offline.');
    }
    const nowIso = new Date().toISOString();
    this.profiles.set(params.userId, {
      id: params.userId,
      displayName: params.settings.name || 'Athlete',
      email: params.email ?? '',
      unit: params.settings.preferredUnit,
      age: params.settings.age ?? null,
      heightCm: params.settings.height ?? null,
      weight: params.settings.weight ?? null,
      experience: params.settings.experienceLevel ?? null,
      goal: params.settings.fitnessGoals?.[0] ?? null,
      weeklyTarget: params.settings.weeklyWorkoutTarget ?? null,
      equipment: [...(params.settings.availableEquipment || [])],
      onboardingCompleted:
        params.onboardingCompleted !== undefined
          ? params.onboardingCompleted
          : Boolean(params.settings.hasCompletedOnboarding),
      updatedAt: nowIso,
    });
  }

  async upsertDailyActivity(params: {
    userId: string;
    summary: ActivityDaySummary;
  }): Promise<void> {
    this.callCounts.upsertDailyActivity += 1;
    if (this.simulateOffline) {
      throw new Error('Network offline.');
    }
    this.dailyActivities.set(`${params.userId}:${params.summary.date}`, cloneValue(params.summary));
  }

  async upsertActivitySession(params: {
    userId: string;
    session: ActivitySessionRecord;
  }): Promise<void> {
    this.callCounts.upsertActivitySession += 1;
    if (this.simulateOffline) {
      throw new Error('Network offline.');
    }
    this.activitySessions.set(
      `${params.userId}:${params.session.clientSessionId}`,
      cloneValue(params.session)
    );
  }
}
