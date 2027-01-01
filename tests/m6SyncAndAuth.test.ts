import * as assert from './assert';
import {
  AsyncKeyValueStorageAdapter,
  CachedAsyncStorageAdapter,
  InMemoryAuthProvider,
  InMemoryCloudSyncProvider,
  InMemoryStorageAdapter,
  KINETIC_STORAGE_KEYS,
  KINETIC_SYNC_STORAGE_KEYS,
  KineticStorageService,
  SyncManager,
  mergeConflictingSnapshots,
} from '../src/services';
import type { KineticPersistedSnapshot } from '../src/domain/models/storage';
import type { Workout } from '../src/domain/models/workout';

let passed = 0;

async function test(name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    passed += 1;
    console.log(`PASS  ${name}`);
  } catch (err) {
    console.error(`FAIL  ${name}`);
    throw err;
  }
}

function makeWorkout(params: {
  id: string;
  name: string;
  date: string;
  exerciseId: string;
  exerciseName: string;
  weight: number;
  reps: number;
}): Workout {
  return {
    id: params.id,
    name: params.name,
    date: params.date,
    startTime: `${params.date}T09:00:00.000Z`,
    endTime: `${params.date}T09:45:00.000Z`,
    status: 'completed',
    unit: 'kg',
    duration: 2700,
    exercises: [
      {
        id: `we-${params.id}`,
        exerciseId: params.exerciseId,
        exerciseName: params.exerciseName,
        muscleGroup: 'Chest',
        trackingMethod: 'weight_reps',
        requiresWeight: true,
        requiresReps: true,
        requiresDuration: false,
        hasTimer: false,
        sets: [
          {
            id: `set-${params.id}-1`,
            setNumber: 1,
            type: 'working',
            weight: params.weight,
            reps: params.reps,
            completed: true,
            completedAt: `${params.date}T09:15:00.000Z`,
          },
        ],
      },
    ],
    totalSets: 1,
    totalReps: params.reps,
    totalVolume: params.weight * params.reps,
    cardioDuration: 0,
    coreDuration: 0,
  };
}

class InMemoryAsyncBackingStore implements AsyncKeyValueStorageAdapter {
  public map = new Map<string, string>();
  async getItem(key: string): Promise<string | null> {
    return this.map.has(key) ? this.map.get(key)! : null;
  }
  async setItem(key: string, value: string): Promise<void> {
    this.map.set(key, value);
  }
  async removeItem(key: string): Promise<void> {
    this.map.delete(key);
  }
  async keys(): Promise<string[]> {
    return Array.from(this.map.keys());
  }
}

export async function runM6Tests(): Promise<number> {
  console.log('\n=== M6 PHASE 2B–2E AUTH, CLOUD SYNC & CONFLICT TESTS ===');

  // Test 1: Offline Queue & Reconnect Flush
  await test('M6.1 Offline queue persists in storage and flushes cleanly when reconnected', async () => {
    const adapter = new InMemoryStorageAdapter();
    const storage = new KineticStorageService(adapter);
    const provider = new InMemoryCloudSyncProvider();
    const sync = new SyncManager({ adapter, provider, disableTimers: true });

    const { snapshot } = storage.loadSnapshot('personal');
    const cloudSnap: KineticPersistedSnapshot = {
      ...snapshot,
      authSession: { ...snapshot.authSession, userId: 'user-a', mode: 'cloud', isAuthenticated: true },
      workouts: [
        makeWorkout({
          id: 'w-offline-1',
          name: 'Offline Push',
          date: '2026-06-01',
          exerciseId: 'bench-press',
          exerciseName: 'Bench Press',
          weight: 80,
          reps: 8,
        }),
      ],
    };

    provider.simulateOffline = true;
    sync.setOnlineForTesting(false);
    sync.enqueueSnapshot('user-a', cloudSnap);

    // Queue persisted in storage adapter
    const persistedQueueRaw = adapter.getItem(KINETIC_SYNC_STORAGE_KEYS.QUEUE);
    assert.ok(persistedQueueRaw !== null, 'Expected offline queue to persist in storage');
    assert.equal(sync.getState().pendingCount, 1);
    assert.equal(sync.getState().status, 'offline');
    assert.equal(provider.callCounts.pushSnapshot, 0);

    // Reconnect and flush
    provider.simulateOffline = false;
    sync.setOnlineForTesting(true);
    await sync.flushNow();

    assert.equal(sync.getState().pendingCount, 0);
    assert.equal(sync.getState().status, 'synced');
    assert.equal(sync.getState().lastSyncedRevision, 1);
    assert.equal(adapter.getItem(KINETIC_SYNC_STORAGE_KEYS.QUEUE), null);
    assert.equal(provider.snapshots.get('user-a')?.revision, 1);
    sync.destroy();
  });

  // Test 2: Revision Conflict & Zero-Data-Loss Merge
  await test('M6.2 Optimistic revision conflict merges both workouts and recomputes PRs cleanly', async () => {
    const adapterA = new InMemoryStorageAdapter();
    const storageA = new KineticStorageService(adapterA);
    const provider = new InMemoryCloudSyncProvider();

    let mergedFromCallback: KineticPersistedSnapshot | null = null;
    const syncA = new SyncManager({
      adapter: adapterA,
      provider,
      disableTimers: true,
      onConflictMerged: (merged) => {
        mergedFromCallback = merged;
      },
    });

    const baseSnap = storageA.loadSnapshot('personal').snapshot;
    const baseCloudSnap: KineticPersistedSnapshot = {
      ...baseSnap,
      authSession: { ...baseSnap.authSession, userId: 'user-merge', mode: 'cloud', isAuthenticated: true },
      workouts: [],
    };

    // Initial push sets cloud at revision 1
    syncA.enqueueSnapshot('user-merge', baseCloudSnap);
    await syncA.flushNow();
    assert.equal(syncA.getState().lastSyncedRevision, 1);

    // Device B pushes Workout B -> revision 2
    const workoutB = makeWorkout({
      id: 'w-device-b',
      name: 'Device B Squat Day',
      date: '2026-06-02',
      exerciseId: 'barbell-squat',
      exerciseName: 'Barbell Squat',
      weight: 120,
      reps: 5,
    });
    const deviceBRes = await provider.pushSnapshot({
      userId: 'user-merge',
      expectedRevision: 1,
      snapshot: { ...baseCloudSnap, workouts: [workoutB], updatedAt: '2026-06-02T10:00:00.000Z' },
    });
    assert.equal(deviceBRes.ok, true);
    if (deviceBRes.ok) {
      assert.equal(deviceBRes.revision, 2);
    }

    // Device A logs Workout A offline still expecting revision 1
    const workoutA = makeWorkout({
      id: 'w-device-a',
      name: 'Device A Bench Day',
      date: '2026-06-02',
      exerciseId: 'bench-press',
      exerciseName: 'Bench Press',
      weight: 100,
      reps: 5,
    });
    syncA.setOnlineForTesting(false);
    syncA.enqueueSnapshot('user-merge', {
      ...baseCloudSnap,
      workouts: [workoutA],
      updatedAt: '2026-06-02T11:00:00.000Z',
    });

    // Reconnect Device A -> conflict -> merge -> push revision 3
    syncA.setOnlineForTesting(true);
    await syncA.flushNow();

    assert.equal(syncA.getState().status, 'synced');
    assert.equal(syncA.getState().lastSyncedRevision, 3);
    assert.ok(mergedFromCallback !== null, 'Expected conflict-merged snapshot callback');

    const cloudAfter = provider.snapshots.get('user-merge');
    assert.ok(cloudAfter !== undefined);
    const ids = cloudAfter!.snapshot.workouts.map((w) => w.id).sort();
    assert.deepEqual(ids, ['w-device-a', 'w-device-b']);

    // Verify PRs were recomputed across BOTH workouts
    const prIds = cloudAfter!.snapshot.personalRecords.map((pr) => pr.exerciseId);
    assert.ok(prIds.includes('bench-press'), 'Expected bench-press PR after merge');
    assert.ok(prIds.includes('barbell-squat'), 'Expected barbell-squat PR after merge');

    // Pure merger sanity check
    const pureMerged = mergeConflictingSnapshots(
      { ...baseCloudSnap, workouts: [workoutA] },
      { ...baseCloudSnap, workouts: [workoutB] }
    );
    assert.equal(pureMerged.workouts.length, 2);
    assert.equal(pureMerged.activeWorkout, null);
    syncA.destroy();
  });

  // Test 3: Guest Demo Isolation
  await test('M6.3 Guest Demo mutations trigger zero cloud sync or auth calls', async () => {
    const adapter = new InMemoryStorageAdapter();
    const storage = new KineticStorageService(adapter);
    const provider = new InMemoryCloudSyncProvider();
    const auth = new InMemoryAuthProvider();
    const sync = new SyncManager({ adapter, provider, disableTimers: true });

    const guestSnap = storage.resetGuestDemoSnapshot();
    assert.equal(guestSnap.authSession.mode, 'guest');

    // Attempt to enqueue guest snapshot (should be strictly ignored)
    sync.enqueueSnapshot('guest-user', guestSnap);
    await sync.flushNow();

    assert.equal(sync.getState().pendingCount, 0);
    assert.equal(adapter.getItem(KINETIC_SYNC_STORAGE_KEYS.QUEUE), null);
    assert.equal(provider.totalCalls, 0);
    assert.equal(auth.callCounts.signInWithEmail, 0);
    assert.equal(auth.callCounts.signUpWithEmail, 0);
    assert.equal(auth.callCounts.signOut, 0);
    sync.destroy();
  });

  // Test 4: Account Switching Isolation
  await test('M6.4 Switching from Account A to Account B never leaks User A workouts into User B', async () => {
    const adapter = new InMemoryStorageAdapter();
    const storage = new KineticStorageService(adapter);
    const provider = new InMemoryCloudSyncProvider();
    const sync = new SyncManager({ adapter, provider, disableTimers: true });

    const baseSnap = storage.loadSnapshot('personal').snapshot;
    const workoutUserA = makeWorkout({
      id: 'w-user-a-private',
      name: 'User A Private Lift',
      date: '2026-06-03',
      exerciseId: 'deadlift',
      exerciseName: 'Deadlift',
      weight: 180,
      reps: 3,
    });
    const snapA: KineticPersistedSnapshot = {
      ...baseSnap,
      workouts: [workoutUserA],
      authSession: { ...baseSnap.authSession, userId: 'user-a', mode: 'cloud', isAuthenticated: true },
    };

    // Hydrate User A & push User A data
    const resA = await sync.hydrateOnSignIn({
      userId: 'user-a',
      email: 'a@kinetic.fit',
      localSnapshot: snapA,
      hasLocalData: true,
    });
    assert.equal(resA.action, 'pushed_local');
    assert.equal(provider.snapshots.get('user-a')?.snapshot.workouts.length, 1);

    // Simulate switching directly to brand-new Account B on the same device
    const resB = await sync.hydrateOnSignIn({
      userId: 'user-b',
      email: 'b@kinetic.fit',
      localSnapshot: snapA, // Stale local memory from User A must be rejected!
      hasLocalData: true,
    });

    assert.equal(resB.accountSwitched, true);
    assert.equal(resB.action, 'initialized_empty');
    assert.equal(resB.snapshot, null);
    assert.equal(provider.snapshots.has('user-b'), false, 'User A data must never push to User B');
    assert.equal(adapter.getItem(KINETIC_STORAGE_KEYS.SNAPSHOT), null, 'Stale User A snapshot must be cleared');
    assert.equal(sync.getMetadata().userId, 'user-b');
    sync.destroy();
  });

  // Test 5: Async Storage Cache Bridge (CachedAsyncStorageAdapter)
  await test('M6.5 CachedAsyncStorageAdapter bridges hydrate, sync read/write & async backing store', async () => {
    const backing = new InMemoryAsyncBackingStore();
    await backing.setItem('preloaded_key', 'preloaded_value');

    const cached = new CachedAsyncStorageAdapter(backing);
    assert.equal(cached.isHydrated, false);

    await cached.hydrate();
    assert.equal(cached.isHydrated, true);
    assert.equal(cached.getItem('preloaded_key'), 'preloaded_value');

    cached.setItem('kinetic_sync_queue_v2', '[{"id":"op-1"}]');
    assert.equal(cached.getItem('kinetic_sync_queue_v2'), '[{"id":"op-1"}]');

    cached.removeItem('preloaded_key');
    assert.equal(cached.getItem('preloaded_key'), null);

    await cached.flush();
    assert.equal(await backing.getItem('kinetic_sync_queue_v2'), '[{"id":"op-1"}]');
    assert.equal(await backing.getItem('preloaded_key'), null);
  });

  return passed;
}
