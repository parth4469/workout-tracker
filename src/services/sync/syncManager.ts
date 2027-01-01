import { KINETIC_SCHEMA_VERSION, KineticPersistedSnapshot } from '../../domain/models/storage';
import type { UserSettings } from '../../domain/models/workout';
import { validateImportedPayload } from '../../domain/validators/domainValidators';
import { DEFAULT_EXERCISES } from '../../data/defaultExercises';
import { DEFAULT_PROGRAMS } from '../../data/defaultPrograms';
import { DEFAULT_TEMPLATES, DEFAULT_WEEKLY_SCHEDULE } from '../../data/defaultTemplates';
import {
  DEFAULT_USER_SETTINGS,
  KINETIC_STORAGE_KEYS,
} from '../storage/kineticStorage';
import { BrowserLocalStorageAdapter, KeyValueStorageAdapter } from '../storage/storageAdapter';
import { mergeConflictingSnapshots } from './snapshotConflictResolver';
import { applyDeltaToSnapshot } from './relationalMerger';
import { SupabaseCloudSyncProvider } from './supabaseCloudSyncProvider';
import { SupabaseRelationalSyncProvider } from './supabaseRelationalSyncProvider';
import type {
  DeviceRegistration,
  RelationalSyncProvider,
  RemoteActiveWorkout,
  SoftDeleteEntry,
  SyncCursorMap,
} from './relationalSyncTypes';
import type {
  CloudProfileRecord,
  CloudSyncProvider,
  QueuedSyncOperation,
  SyncManagerState,
  SyncMetadata,
  SyncStatus,
} from './syncTypes';
import type { ActiveWorkoutState } from '../../domain/models/workout';

export const KINETIC_SYNC_STORAGE_KEYS = {
  META: 'kinetic_sync_meta_v2',
  QUEUE: 'kinetic_sync_queue_v2',
  CURSORS: 'kinetic_sync_cursors_v2',
  TOMBSTONES: 'kinetic_sync_tombstones_v2',
  DEVICE_ID: 'kinetic_device_id_v2',
} as const;

const DEBOUNCE_MS = 1200;
const BACKOFF_MS = [2000, 5000, 15000, 30000];
const MAX_CONFLICT_RETRIES = 2;

export type SyncStateListener = (state: SyncManagerState) => void;

export interface HydrateOnSignInResult {
  action: 'pulled_remote' | 'merged_conflict' | 'pushed_local' | 'initialized_empty' | 'offline_deferred';
  accountSwitched: boolean;
  snapshot: KineticPersistedSnapshot | null;
  profile: CloudProfileRecord | null;
  revision: number;
}

export interface SyncManagerOptions {
  adapter?: KeyValueStorageAdapter;
  provider?: CloudSyncProvider;
  relationalProvider?: RelationalSyncProvider;
  onConflictMerged?: (merged: KineticPersistedSnapshot) => void;
  onDeltaApplied?: (updated: KineticPersistedSnapshot) => void;
  debounceMs?: number;
  disableTimers?: boolean;
}

function emptyMeta(): SyncMetadata {
  return {
    userId: null,
    lastSyncedRevision: 0,
    lastSyncedAt: null,
  };
}

function isNetworkErrorMessage(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes('offline') ||
    lower.includes('network') ||
    lower.includes('failed to fetch') ||
    lower.includes('timeout') ||
    lower.includes('load failed')
  );
}

function stripActiveWorkout(snapshot: KineticPersistedSnapshot): KineticPersistedSnapshot {
  return {
    ...snapshot,
    schemaVersion: KINETIC_SCHEMA_VERSION,
    activeWorkout: null,
  };
}

function sanitizeRemoteSnapshot(raw: unknown): KineticPersistedSnapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  try {
    const validated = validateImportedPayload(JSON.stringify(raw), {
      settings: DEFAULT_USER_SETTINGS,
      exercises: DEFAULT_EXERCISES,
      templates: DEFAULT_TEMPLATES,
      programs: DEFAULT_PROGRAMS,
      weeklySchedule: DEFAULT_WEEKLY_SCHEDULE,
    });
    return validated.valid && validated.snapshot
      ? stripActiveWorkout(validated.snapshot)
      : null;
  } catch {
    return null;
  }
}

export class SyncManager {
  private adapter: KeyValueStorageAdapter;
  private provider: CloudSyncProvider;
  private relationalProvider: RelationalSyncProvider;
  private onConflictMerged?: (merged: KineticPersistedSnapshot) => void;
  private onDeltaApplied?: (updated: KineticPersistedSnapshot) => void;
  private debounceMs: number;
  private disableTimers: boolean;

  private meta: SyncMetadata;
  private queue: QueuedSyncOperation[];
  private cursors: SyncCursorMap;
  private tombstones: SoftDeleteEntry[];
  private deviceId: string;
  private status: SyncStatus = 'idle';
  private lastError: string | null = null;
  private retryCount = 0;
  private isOnline = true;
  private flushTimer: ReturnType<typeof setTimeout> | null = null;
  private backoffTimer: ReturnType<typeof setTimeout> | null = null;
  private inFlightFlush: Promise<void> | null = null;
  private listeners = new Set<SyncStateListener>();
  private cleanupBrowserListeners: (() => void) | null = null;
  private cleanupRealtime: (() => void) | null = null;

  constructor(options?: SyncManagerOptions) {
    this.adapter = options?.adapter ?? new BrowserLocalStorageAdapter();
    this.provider = options?.provider ?? new SupabaseCloudSyncProvider();
    this.relationalProvider = options?.relationalProvider ?? new SupabaseRelationalSyncProvider();
    this.onConflictMerged = options?.onConflictMerged;
    this.onDeltaApplied = options?.onDeltaApplied;
    this.debounceMs = options?.debounceMs ?? DEBOUNCE_MS;
    this.disableTimers = Boolean(options?.disableTimers);

    this.meta = this.readMeta();
    this.queue = this.readQueue();
    this.cursors = this.readCursors();
    this.tombstones = this.readTombstones();
    this.deviceId = this.readOrCreateDeviceId();

    if (typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean') {
      this.isOnline = navigator.onLine;
      if (!this.isOnline && this.queue.length > 0) {
        this.status = 'offline';
      }
    }

    this.attachBrowserListeners();
  }

  setProvider(provider: CloudSyncProvider): void {
    this.provider = provider;
  }

  setRelationalProvider(provider: RelationalSyncProvider): void {
    this.relationalProvider = provider;
  }

  setConflictMergedHandler(handler: ((merged: KineticPersistedSnapshot) => void) | undefined): void {
    this.onConflictMerged = handler;
  }

  setDeltaAppliedHandler(handler: ((updated: KineticPersistedSnapshot) => void) | undefined): void {
    this.onDeltaApplied = handler;
  }

  getDeviceId(): string {
    return this.deviceId;
  }

  getDeviceLabel(): string {
    try {
      if (typeof navigator !== 'undefined' && navigator.userAgent) {
        if (/android/i.test(navigator.userAgent)) return 'Android Device';
        if (/iphone|ipad/i.test(navigator.userAgent)) return 'iOS Device';
        return 'Web Browser';
      }
    } catch {
      // Ignore
    }
    return 'Kinetic Device';
  }

  getCursors(): SyncCursorMap {
    return { ...this.cursors };
  }

  getTombstones(): SoftDeleteEntry[] {
    return [...this.tombstones];
  }

  recordSoftDelete(table: SoftDeleteEntry['table'], id: string): void {
    if (!id) return;
    const filtered = this.tombstones.filter((t) => !(t.table === table && t.id === id));
    this.tombstones = [...filtered, { table, id, deletedAt: new Date().toISOString() }];
    this.writeTombstones();
  }

  clearTombstones(): void {
    this.tombstones = [];
    this.writeTombstones();
  }

  setOnlineForTesting(online: boolean): void {
    this.isOnline = online;
    if (!online) {
      this.clearTimers();
      this.status = this.meta.userId ? 'offline' : 'idle';
      this.emit();
    } else if (this.queue.length > 0 && this.meta.userId) {
      this.status = 'idle';
      this.emit();
    }
  }

  getState(): SyncManagerState {
    return {
      status: this.status,
      pendingCount: this.queue.length,
      lastSyncedAt: this.meta.lastSyncedAt,
      lastSyncedRevision: this.meta.lastSyncedRevision,
      lastError: this.lastError,
      userId: this.meta.userId,
      isOnline: this.isOnline,
    };
  }

  getMetadata(): SyncMetadata {
    return { ...this.meta };
  }

  getQueue(): QueuedSyncOperation[] {
    return [...this.queue];
  }

  subscribe(listener: SyncStateListener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Queues a personal snapshot for cloud persistence, coalescing rapid local edits
   * into a single pending snapshot operation per user.
   */
  enqueueSnapshot(userId: string, snapshot: KineticPersistedSnapshot): void {
    if (!userId) return;
    if (snapshot.authSession?.mode === 'guest') return;

    if (this.meta.userId !== userId) {
      // Prevent pushing another user's stale snapshot revision
      if (this.meta.userId && this.meta.userId !== userId) {
        return;
      }
      this.meta = { userId, lastSyncedRevision: 0, lastSyncedAt: null };
      this.writeMeta();
    }

    const sanitized = stripActiveWorkout(snapshot);
    const nowIso = new Date().toISOString();
    const expectedRevision = this.meta.lastSyncedRevision;

    // Coalesce any prior queued snapshot for the same user
    const remaining = this.queue.filter(
      (op) => !(op.kind === 'snapshot' && op.userId === userId)
    );
    const nextOp: QueuedSyncOperation = {
      id: `snap-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      kind: 'snapshot',
      userId,
      expectedRevision,
      snapshot: sanitized,
      queuedAt: nowIso,
    };
    this.queue = [...remaining, nextOp];
    this.writeQueue();

    if (!this.isOnline) {
      this.clearTimers();
      this.status = 'offline';
      this.emit();
      return;
    }

    this.lastError = null;
    this.scheduleDebouncedFlush();
    this.emit();
  }

  enqueueProfile(params: {
    userId: string;
    settings: UserSettings;
    email?: string;
    onboardingCompleted?: boolean;
  }): void {
    if (!params.userId) return;
    const remaining = this.queue.filter(
      (op) => !(op.kind === 'profile' && op.userId === params.userId)
    );
    this.queue = [
      ...remaining,
      {
        id: `prof-${Date.now().toString(36)}`,
        kind: 'profile',
        userId: params.userId,
        settings: params.settings,
        email: params.email,
        onboardingCompleted: params.onboardingCompleted,
        queuedAt: new Date().toISOString(),
      },
    ];
    this.writeQueue();

    if (!this.isOnline) {
      this.status = 'offline';
      this.emit();
      return;
    }
    this.scheduleDebouncedFlush();
    this.emit();
  }

  async flushNow(): Promise<void> {
    if (this.inFlightFlush) {
      return this.inFlightFlush;
    }
    this.clearTimers();
    this.inFlightFlush = this.runFlush().finally(() => {
      this.inFlightFlush = null;
    });
    return this.inFlightFlush;
  }

  /**
   * Coordinates sign-in hydration with strict Account A -> Account B isolation.
   * Guest keys (`kinetic_guest_snapshot_v2`) are never read or modified.
   */
  async hydrateOnSignIn(params: {
    userId: string;
    email?: string;
    localSnapshot: KineticPersistedSnapshot;
    hasLocalData: boolean;
  }): Promise<HydrateOnSignInResult> {
    const { userId, email, localSnapshot, hasLocalData } = params;
    const accountSwitched = Boolean(this.meta.userId && this.meta.userId !== userId);

    if (accountSwitched) {
      // Strictly purge Account A personal cache & sync queue before hydrating Account B
      this.clearTimers();
      this.adapter.removeItem(KINETIC_STORAGE_KEYS.SNAPSHOT);
      this.adapter.removeItem(KINETIC_STORAGE_KEYS.ACTIVE_WORKOUT);
      this.queue = [];
      this.writeQueue();
      this.meta = { userId, lastSyncedRevision: 0, lastSyncedAt: null };
      this.writeMeta();
      this.retryCount = 0;
      this.lastError = null;
    } else if (this.meta.userId !== userId) {
      this.meta = { userId, lastSyncedRevision: 0, lastSyncedAt: null };
      this.writeMeta();
    }

    if (!this.isOnline) {
      this.status = 'offline';
      this.emit();
      return {
        action: 'offline_deferred',
        accountSwitched,
        snapshot: null,
        profile: null,
        revision: this.meta.lastSyncedRevision,
      };
    }

    this.status = 'syncing';
    this.lastError = null;
    this.emit();

    let remote = null;
    let profile: CloudProfileRecord | null = null;

    try {
      remote = await this.provider.pullSnapshot(userId);
      if (this.provider.fetchProfile) {
        profile = await this.provider.fetchProfile(userId);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach cloud sync.';
      this.lastError = msg;
      this.status = isNetworkErrorMessage(msg) ? 'offline' : 'error';
      this.emit();
      return {
        action: 'offline_deferred',
        accountSwitched,
        snapshot: null,
        profile: null,
        revision: this.meta.lastSyncedRevision,
      };
    }

    if (remote) {
      const safeRemote = sanitizeRemoteSnapshot(remote.snapshot);
      const pendingLocalOp = !accountSwitched
        ? this.queue.find((op) => op.kind === 'snapshot' && op.userId === userId)
        : undefined;

      if (safeRemote && pendingLocalOp && pendingLocalOp.kind === 'snapshot') {
        const merged = mergeConflictingSnapshots(pendingLocalOp.snapshot, safeRemote);
        const pushRes = await this.provider.pushSnapshot({
          userId,
          snapshot: merged,
          expectedRevision: remote.revision,
        });
        if (pushRes.ok) {
          this.meta = {
            userId,
            lastSyncedRevision: pushRes.revision,
            lastSyncedAt: pushRes.updatedAt,
          };
          this.writeMeta();
          this.queue = this.queue.filter((op) => op.id !== pendingLocalOp.id);
          this.writeQueue();
          this.status = 'synced';
          this.emit();
          return {
            action: 'merged_conflict',
            accountSwitched,
            snapshot: merged,
            profile,
            revision: pushRes.revision,
          };
        }
      }

      if (safeRemote) {
        this.meta = {
          userId,
          lastSyncedRevision: remote.revision,
          lastSyncedAt: remote.updatedAt,
        };
        this.writeMeta();
        this.queue = this.queue.filter((op) => op.userId === userId);
        this.writeQueue();
        this.status = 'synced';
        this.emit();
        return {
          action: 'pulled_remote',
          accountSwitched,
          snapshot: safeRemote,
          profile,
          revision: remote.revision,
        };
      }
    }

    // No remote snapshot yet
    if (!accountSwitched && hasLocalData) {
      const sanitizedLocal = stripActiveWorkout(localSnapshot);
      const pushRes = await this.provider.pushSnapshot({
        userId,
        snapshot: sanitizedLocal,
        expectedRevision: 0,
      });

      if (pushRes.ok) {
        this.meta = {
          userId,
          lastSyncedRevision: pushRes.revision,
          lastSyncedAt: pushRes.updatedAt,
        };
        this.writeMeta();
        try {
          await this.provider.upsertProfile({
            userId,
            settings: sanitizedLocal.settings,
            email,
            onboardingCompleted: Boolean(sanitizedLocal.settings.hasCompletedOnboarding),
          });
        } catch {
          // Queue profile upsert if transient failure occurs
          this.enqueueProfile({
            userId,
            settings: sanitizedLocal.settings,
            email,
            onboardingCompleted: Boolean(sanitizedLocal.settings.hasCompletedOnboarding),
          });
        }
        this.status = 'synced';
        this.emit();
        return {
          action: 'pushed_local',
          accountSwitched,
          snapshot: sanitizedLocal,
          profile,
          revision: pushRes.revision,
        };
      }

      if (pushRes.conflict) {
        const safeConflictRemote = sanitizeRemoteSnapshot(pushRes.remote.snapshot);
        if (safeConflictRemote) {
          const merged = mergeConflictingSnapshots(sanitizedLocal, safeConflictRemote);
          const mergedPush = await this.provider.pushSnapshot({
            userId,
            snapshot: merged,
            expectedRevision: pushRes.remote.revision,
          });
          if (mergedPush.ok) {
            this.meta = {
              userId,
              lastSyncedRevision: mergedPush.revision,
              lastSyncedAt: mergedPush.updatedAt,
            };
            this.writeMeta();
            this.status = 'synced';
            this.emit();
            return {
              action: 'merged_conflict',
              accountSwitched,
              snapshot: merged,
              profile,
              revision: mergedPush.revision,
            };
          }
        }
      }
    }

    this.meta = { userId, lastSyncedRevision: 0, lastSyncedAt: null };
    this.writeMeta();
    this.status = 'synced';
    this.emit();
    return {
      action: 'initialized_empty',
      accountSwitched,
      snapshot: null,
      profile,
      revision: 0,
    };
  }

  /**
   * Resets sync metadata & queue cleanly on sign-out or account switch.
   */
  resetForUser(nextUserId: string | null): void {
    this.clearTimers();
    this.stopRealtime();
    this.queue = [];
    this.writeQueue();
    this.cursors = {};
    this.writeCursors();
    this.tombstones = [];
    this.writeTombstones();
    this.retryCount = 0;
    this.lastError = null;
    this.status = 'idle';

    if (nextUserId) {
      this.meta = { userId: nextUserId, lastSyncedRevision: 0, lastSyncedAt: null };
      this.writeMeta();
    } else {
      this.meta = emptyMeta();
      this.adapter.removeItem(KINETIC_SYNC_STORAGE_KEYS.META);
      this.adapter.removeItem(KINETIC_SYNC_STORAGE_KEYS.QUEUE);
      this.adapter.removeItem(KINETIC_SYNC_STORAGE_KEYS.CURSORS);
      this.adapter.removeItem(KINETIC_SYNC_STORAGE_KEYS.TOMBSTONES);
    }
    this.emit();
  }

  /**
   * Pulls only rows updated since each table's server `updated_at` cursor (including deleted_at tombstones)
   * and merges them deterministically into the provided local snapshot.
   */
  async pullDeltaNow(
    userId: string,
    localSnapshot: KineticPersistedSnapshot
  ): Promise<{ changed: boolean; snapshot: KineticPersistedSnapshot }> {
    if (!userId || !this.isOnline) {
      return { changed: false, snapshot: localSnapshot };
    }
    if (!this.relationalProvider.isConfigured()) {
      return { changed: false, snapshot: localSnapshot };
    }
    try {
      const delta = await this.relationalProvider.pullDelta({
        userId,
        cursors: this.cursors,
      });
      this.cursors = delta.cursors;
      this.writeCursors();
      if (!delta.hasChanges) {
        return { changed: false, snapshot: localSnapshot };
      }
      const merged = applyDeltaToSnapshot(localSnapshot, delta);
      this.onDeltaApplied?.(merged);
      return { changed: true, snapshot: merged };
    } catch {
      return { changed: false, snapshot: localSnapshot };
    }
  }

  async pushRelationalTablesNow(
    userId: string,
    snapshot: KineticPersistedSnapshot,
    email?: string
  ): Promise<{ ok: boolean; error?: string }> {
    if (!userId || !this.isOnline || !this.relationalProvider.isConfigured()) {
      return { ok: false, error: 'Offline or unconfigured.' };
    }
    const pendingTombstones = [...this.tombstones];
    const device: DeviceRegistration = {
      id: this.deviceId,
      platform: /android/i.test(this.getDeviceLabel())
        ? 'android'
        : /ios/i.test(this.getDeviceLabel())
          ? 'ios'
          : 'web',
      deviceLabel: this.getDeviceLabel(),
      lastSeenAt: new Date().toISOString(),
    };
    const res = await this.relationalProvider.pushSnapshotToTables({
      userId,
      email: email ?? snapshot.authSession.email,
      snapshot,
      favoriteExerciseIds: snapshot.favoriteExerciseIds || [],
      tombstones: pendingTombstones,
      device,
    });
    if (res.ok && pendingTombstones.length > 0) {
      const cleared = new Set(pendingTombstones.map((t) => `${t.table}:${t.id}`));
      this.tombstones = this.tombstones.filter((t) => !cleared.has(`${t.table}:${t.id}`));
      this.writeTombstones();
    }
    return res;
  }

  async syncActiveWorkout(userId: string, state: ActiveWorkoutState): Promise<void> {
    if (!userId || !this.isOnline || !this.relationalProvider.isConfigured()) return;
    try {
      await this.relationalProvider.upsertActiveWorkout({
        userId,
        deviceId: this.deviceId,
        deviceLabel: this.getDeviceLabel(),
        state,
      });
    } catch {
      // Non-blocking: local active session stays authoritative offline
    }
  }

  async fetchRemoteActiveWorkout(userId: string): Promise<RemoteActiveWorkout | null> {
    if (!userId || !this.isOnline || !this.relationalProvider.isConfigured()) return null;
    try {
      return await this.relationalProvider.fetchActiveWorkout(userId);
    } catch {
      return null;
    }
  }

  async clearRemoteActiveWorkout(userId: string): Promise<void> {
    if (!userId || !this.isOnline || !this.relationalProvider.isConfigured()) return;
    try {
      await this.relationalProvider.clearActiveWorkout(userId);
    } catch {
      // Ignore
    }
  }

  startRealtime(userId: string, onRemoteChange: () => void): void {
    this.stopRealtime();
    if (!userId || !this.relationalProvider.subscribeToRealtime) return;
    if (!this.relationalProvider.isConfigured()) return;
    this.cleanupRealtime = this.relationalProvider.subscribeToRealtime(userId, onRemoteChange);
  }

  stopRealtime(): void {
    if (this.cleanupRealtime) {
      this.cleanupRealtime();
      this.cleanupRealtime = null;
    }
  }

  destroy(): void {
    this.clearTimers();
    this.stopRealtime();
    if (this.cleanupBrowserListeners) {
      this.cleanupBrowserListeners();
      this.cleanupBrowserListeners = null;
    }
  }

  private async runFlush(): Promise<void> {
    if (this.queue.length === 0) {
      if (this.meta.userId && this.isOnline) {
        this.status = 'synced';
        this.emit();
      }
      return;
    }

    if (!this.isOnline) {
      this.status = 'offline';
      this.emit();
      return;
    }

    if (this.provider.isConfigured && !this.provider.isConfigured()) {
      this.status = 'idle';
      this.emit();
      return;
    }

    this.status = 'syncing';
    this.lastError = null;
    this.emit();

    const opsSnapshot = [...this.queue];
    for (const op of opsSnapshot) {
      try {
        if (op.kind === 'snapshot') {
          const outcome = await this.flushSnapshotOp(op);
          if (outcome === 'failed') {
            return;
          }
          if (outcome === 'conflict_exhausted') {
            return;
          }
        } else if (op.kind === 'profile') {
          await this.provider.upsertProfile({
            userId: op.userId,
            settings: op.settings,
            email: op.email,
            onboardingCompleted: op.onboardingCompleted,
          });
          this.removeOp(op.id);
        } else if (op.kind === 'daily_activity') {
          await this.provider.upsertDailyActivity({
            userId: op.userId,
            summary: op.summary,
          });
          this.removeOp(op.id);
        } else if (op.kind === 'activity_session') {
          await this.provider.upsertActivitySession({
            userId: op.userId,
            session: op.session,
          });
          this.removeOp(op.id);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Sync operation failed.';
        this.handleFailure(msg);
        return;
      }
    }

    this.retryCount = 0;
    this.lastError = null;
    this.status = this.queue.length === 0 ? 'synced' : 'idle';
    this.emit();
  }

  private async flushSnapshotOp(
    op: Extract<QueuedSyncOperation, { kind: 'snapshot' }>
  ): Promise<'ok' | 'failed' | 'conflict_exhausted'> {
    let candidate = op.snapshot;
    let expectedRevision = op.expectedRevision;

    for (let attempt = 0; attempt <= MAX_CONFLICT_RETRIES; attempt += 1) {
      const result = await this.provider.pushSnapshot({
        userId: op.userId,
        snapshot: candidate,
        expectedRevision,
      });

      if (result.ok) {
        this.meta = {
          userId: op.userId,
          lastSyncedRevision: result.revision,
          lastSyncedAt: result.updatedAt,
        };
        this.writeMeta();
        this.removeOp(op.id);
        // Dual-write into normalized relational tables alongside user_snapshots safety bridge
        void this.pushRelationalTablesNow(op.userId, candidate, candidate.authSession.email);
        if (attempt > 0) {
          this.onConflictMerged?.(candidate);
        }
        return 'ok';
      }

      if (!result.conflict) {
        this.handleFailure(result.error);
        return 'failed';
      }

      // Revision conflict -> merge local + remote deterministically and retry with remote.revision
      const remoteSafe = sanitizeRemoteSnapshot(result.remote.snapshot);
      if (!remoteSafe) {
        this.handleFailure('Received invalid remote snapshot during conflict merge.');
        return 'failed';
      }

      if (attempt === MAX_CONFLICT_RETRIES) {
        this.meta = {
          userId: op.userId,
          lastSyncedRevision: result.remote.revision,
          lastSyncedAt: result.remote.updatedAt,
        };
        this.writeMeta();
        this.queue = this.queue.map((item) =>
          item.id === op.id
            ? { ...item, expectedRevision: result.remote.revision, snapshot: candidate }
            : item
        );
        this.writeQueue();
        this.status = 'conflict';
        this.lastError = 'Sync conflict detected. Tap Sync now to retry merging.';
        this.emit();
        return 'conflict_exhausted';
      }

      candidate = mergeConflictingSnapshots(candidate, remoteSafe);
      expectedRevision = result.remote.revision;
      this.queue = this.queue.map((item) =>
        item.id === op.id
          ? { ...item, expectedRevision, snapshot: candidate }
          : item
      );
      this.writeQueue();
      this.onConflictMerged?.(candidate);
    }

    return 'conflict_exhausted';
  }

  private handleFailure(message: string): void {
    this.lastError = message;
    this.status = !this.isOnline || isNetworkErrorMessage(message) ? 'offline' : 'error';
    this.scheduleBackoff();
    this.emit();
  }

  private removeOp(opId: string): void {
    this.queue = this.queue.filter((item) => item.id !== opId);
    this.writeQueue();
  }

  private scheduleDebouncedFlush(): void {
    if (this.disableTimers) return;
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
    }
    this.flushTimer = setTimeout(() => {
      this.flushTimer = null;
      void this.flushNow();
    }, this.debounceMs);
  }

  private scheduleBackoff(): void {
    if (this.disableTimers || !this.isOnline) return;
    if (this.backoffTimer) {
      clearTimeout(this.backoffTimer);
    }
    const delay = BACKOFF_MS[Math.min(this.retryCount, BACKOFF_MS.length - 1)];
    this.retryCount += 1;
    this.backoffTimer = setTimeout(() => {
      this.backoffTimer = null;
      void this.flushNow();
    }, delay);
  }

  private clearTimers(): void {
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
    if (this.backoffTimer) {
      clearTimeout(this.backoffTimer);
      this.backoffTimer = null;
    }
  }

  private readMeta(): SyncMetadata {
    const raw = this.adapter.getItem(KINETIC_SYNC_STORAGE_KEYS.META);
    if (!raw) return emptyMeta();
    try {
      const parsed = JSON.parse(raw) as Partial<SyncMetadata>;
      return {
        userId: typeof parsed.userId === 'string' ? parsed.userId : null,
        lastSyncedRevision:
          typeof parsed.lastSyncedRevision === 'number' && parsed.lastSyncedRevision >= 0
            ? parsed.lastSyncedRevision
            : 0,
        lastSyncedAt: typeof parsed.lastSyncedAt === 'string' ? parsed.lastSyncedAt : null,
      };
    } catch {
      return emptyMeta();
    }
  }

  private writeMeta(): void {
    this.adapter.setItem(KINETIC_SYNC_STORAGE_KEYS.META, JSON.stringify(this.meta));
  }

  private readQueue(): QueuedSyncOperation[] {
    const raw = this.adapter.getItem(KINETIC_SYNC_STORAGE_KEYS.QUEUE);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as QueuedSyncOperation[]) : [];
    } catch {
      return [];
    }
  }

  private writeQueue(): void {
    if (this.queue.length === 0) {
      this.adapter.removeItem(KINETIC_SYNC_STORAGE_KEYS.QUEUE);
    } else {
      this.adapter.setItem(KINETIC_SYNC_STORAGE_KEYS.QUEUE, JSON.stringify(this.queue));
    }
  }

  private readCursors(): SyncCursorMap {
    const raw = this.adapter.getItem(KINETIC_SYNC_STORAGE_KEYS.CURSORS);
    if (!raw) return {};
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? (parsed as SyncCursorMap) : {};
    } catch {
      return {};
    }
  }

  private writeCursors(): void {
    this.adapter.setItem(KINETIC_SYNC_STORAGE_KEYS.CURSORS, JSON.stringify(this.cursors));
  }

  private readTombstones(): SoftDeleteEntry[] {
    const raw = this.adapter.getItem(KINETIC_SYNC_STORAGE_KEYS.TOMBSTONES);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as SoftDeleteEntry[]) : [];
    } catch {
      return [];
    }
  }

  private writeTombstones(): void {
    if (this.tombstones.length === 0) {
      this.adapter.removeItem(KINETIC_SYNC_STORAGE_KEYS.TOMBSTONES);
    } else {
      this.adapter.setItem(KINETIC_SYNC_STORAGE_KEYS.TOMBSTONES, JSON.stringify(this.tombstones));
    }
  }

  private readOrCreateDeviceId(): string {
    const existing = this.adapter.getItem(KINETIC_SYNC_STORAGE_KEYS.DEVICE_ID);
    if (existing && existing.trim()) return existing;
    const created = `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    this.adapter.setItem(KINETIC_SYNC_STORAGE_KEYS.DEVICE_ID, created);
    return created;
  }

  private attachBrowserListeners(): void {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') {
      return;
    }

    const handleOnline = () => {
      this.isOnline = true;
      this.retryCount = 0;
      if (this.queue.length > 0 && this.meta.userId) {
        void this.flushNow();
      } else {
        this.status = this.meta.userId ? 'synced' : 'idle';
        this.emit();
      }
    };

    const handleOffline = () => {
      this.isOnline = false;
      this.clearTimers();
      this.status = this.meta.userId ? 'offline' : 'idle';
      this.emit();
    };

    const handleVisibility = () => {
      if (
        typeof document !== 'undefined' &&
        document.visibilityState === 'visible' &&
        this.isOnline &&
        this.queue.length > 0 &&
        this.meta.userId
      ) {
        void this.flushNow();
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', handleVisibility);
    }

    this.cleanupBrowserListeners = () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
        document.removeEventListener('visibilitychange', handleVisibility);
      }
    };
  }

  private emit(): void {
    const snapshot = this.getState();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }
}

export const syncManager = new SyncManager();
