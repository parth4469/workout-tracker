import { KineticPersistedSnapshot } from '../../domain/models/storage';
import { ActivityDaySummary, UserSettings } from '../../domain/models/workout';
import { ActivitySessionRecord } from '../activity/activitySessionTypes';

export type SyncStatus =
  | 'idle'
  | 'syncing'
  | 'synced'
  | 'offline'
  | 'conflict'
  | 'error';

export interface CloudProfileRecord {
  id: string;
  displayName: string;
  email: string;
  unit: 'kg' | 'lb';
  age: number | null;
  heightCm: number | null;
  weight: number | null;
  experience: string | null;
  goal: string | null;
  weeklyTarget: number | null;
  equipment: string[];
  onboardingCompleted: boolean;
  updatedAt: string;
}

export interface CloudSnapshotRecord {
  userId: string;
  schemaVersion: number;
  revision: number;
  snapshot: KineticPersistedSnapshot;
  updatedAt: string;
}

export type CloudPushResult =
  | { ok: true; revision: number; updatedAt: string }
  | { ok: false; conflict: true; remote: CloudSnapshotRecord }
  | { ok: false; conflict: false; error: string };

export interface SyncMetadata {
  userId: string | null;
  lastSyncedRevision: number;
  lastSyncedAt: string | null;
}

export interface SyncManagerState {
  status: SyncStatus;
  pendingCount: number;
  lastSyncedAt: string | null;
  lastSyncedRevision: number;
  lastError: string | null;
  userId: string | null;
  isOnline: boolean;
}

export type QueuedSyncOperation =
  | {
      id: string;
      kind: 'snapshot';
      userId: string;
      expectedRevision: number;
      snapshot: KineticPersistedSnapshot;
      queuedAt: string;
    }
  | {
      id: string;
      kind: 'profile';
      userId: string;
      settings: UserSettings;
      email?: string;
      onboardingCompleted?: boolean;
      queuedAt: string;
    }
  | {
      id: string;
      kind: 'daily_activity';
      userId: string;
      summary: ActivityDaySummary;
      queuedAt: string;
    }
  | {
      id: string;
      kind: 'activity_session';
      userId: string;
      session: ActivitySessionRecord;
      queuedAt: string;
    };

export interface CloudSyncProvider {
  isConfigured?(): boolean;
  pullSnapshot(userId: string): Promise<CloudSnapshotRecord | null>;
  pushSnapshot(params: {
    userId: string;
    snapshot: KineticPersistedSnapshot;
    expectedRevision: number;
  }): Promise<CloudPushResult>;
  fetchProfile?(userId: string): Promise<CloudProfileRecord | null>;
  upsertProfile(params: {
    userId: string;
    settings: UserSettings;
    email?: string;
    onboardingCompleted?: boolean;
  }): Promise<void>;
  upsertDailyActivity(params: {
    userId: string;
    summary: ActivityDaySummary;
  }): Promise<void>;
  upsertActivitySession(params: {
    userId: string;
    session: ActivitySessionRecord;
  }): Promise<void>;
}
