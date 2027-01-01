import * as assert from './assert';
import {
  InMemoryCloudSyncProvider,
  InMemoryRelationalSyncProvider,
  InMemoryStorageAdapter,
  KineticStorageService,
  SyncManager,
} from '../src/services';
import type { KineticPersistedSnapshot } from '../src/domain/models/storage';
import type { ActiveWorkoutState, Workout } from '../src/domain/models/workout';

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

function makeWorkout(id: string, name: string, date: string, weight: number): Workout {
  return {
    id,
    name,
    date,
    startTime: `${date}T08:00:00.000Z`,
    endTime: `${date}T08:45:00.000Z`,
    status: 'completed',
    unit: 'kg',
    duration: 2700,
    exercises: [
      {
        id: `we-${id}`,
        exerciseId: 'bench-press',
        exerciseName: 'Bench Press',
        muscleGroup: 'Chest',
        trackingMethod: 'weight_reps',
        requiresWeight: true,
        requiresReps: true,
        requiresDuration: false,
        hasTimer: false,
        sets: [
          {
            id: `set-${id}-1`,
            setNumber: 1,
            type: 'working',
            weight,
            reps: 5,
            completed: true,
            completedAt: `${date}T08:15:00.000Z`,
          },
        ],
      },
    ],
    totalSets: 1,
    totalReps: 5,
    totalVolume: weight * 5,
    cardioDuration: 0,
    coreDuration: 0,
  };
}

export async function runM7Tests(): Promise<number> {
  console.log('\n=== M7 NORMALIZED TABLES, DELTA PULL & CROSS-DEVICE SYNC TESTS ===');

  // M7.1: Delta pull cursor
  await test('M7.1 Delta pull uses server updated_at cursor and returns only newly changed rows', async () => {
    const adapterB = new InMemoryStorageAdapter();
    const storageB = new KineticStorageService(adapterB);
    const rel = new InMemoryRelationalSyncProvider();
    const cloud = new InMemoryCloudSyncProvider();
    const syncB = new SyncManager({ adapter: adapterB, provider: cloud, relationalProvider: rel, disableTimers: true });

    const baseSnap = storageB.loadSnapshot('personal').snapshot;
    const w1 = makeWorkout('w-1', 'Upper A', '2026-07-01', 80);
    await rel.pushSnapshotToTables({
      userId: 'u1',
      snapshot: { ...baseSnap, workouts: [w1] },
      favoriteExerciseIds: [],
      tombstones: [],
    });

    const firstPull = await syncB.pullDeltaNow('u1', baseSnap);
    assert.equal(firstPull.changed, true);
    assert.equal(firstPull.snapshot.workouts.length, 1);
    assert.ok(Boolean(syncB.getCursors().workouts));

    // Second pull with no changes
    const idlePull = await syncB.pullDeltaNow('u1', firstPull.snapshot);
    assert.equal(idlePull.changed, false);

    // Push only w2 from another device
    const w2 = makeWorkout('w-2', 'Lower B', '2026-07-02', 120);
    await rel.pushSnapshotToTables({
      userId: 'u1',
      snapshot: { ...baseSnap, workouts: [w2] },
      favoriteExerciseIds: [],
      tombstones: [],
    });

    const secondPull = await syncB.pullDeltaNow('u1', firstPull.snapshot);
    assert.equal(secondPull.changed, true);
    assert.deepEqual(
      secondPull.snapshot.workouts.map((w) => w.id).sort(),
      ['w-1', 'w-2']
    );
    syncB.destroy();
  });

  // M7.2: Soft-delete tombstone propagation
  await test('M7.2 Soft-delete tombstones remove deleted workouts on other devices instead of resurrecting them', async () => {
    const adapterA = new InMemoryStorageAdapter();
    const adapterB = new InMemoryStorageAdapter();
    const rel = new InMemoryRelationalSyncProvider();
    const cloud = new InMemoryCloudSyncProvider();

    const syncA = new SyncManager({ adapter: adapterA, provider: cloud, relationalProvider: rel, disableTimers: true });
    const syncB = new SyncManager({ adapter: adapterB, provider: cloud, relationalProvider: rel, disableTimers: true });

    const baseSnap = new KineticStorageService(adapterA).loadSnapshot('personal').snapshot;
    const wKeep = makeWorkout('w-keep', 'Keep', '2026-07-01', 90);
    const wDel = makeWorkout('w-del', 'Delete Me', '2026-07-02', 70);

    await syncA.pushRelationalTablesNow('u1', { ...baseSnap, workouts: [wKeep, wDel] });
    const pullB1 = await syncB.pullDeltaNow('u1', baseSnap);
    assert.equal(pullB1.snapshot.workouts.length, 2);

    // Device A deletes w-del and pushes tombstone
    syncA.recordSoftDelete('workouts', 'w-del');
    await syncA.pushRelationalTablesNow('u1', { ...baseSnap, workouts: [wKeep] });
    assert.equal(syncA.getTombstones().length, 0, 'Tombstones should clear once acknowledged by server');

    // Device B delta-pulls and deletes w-del cleanly
    const pullB2 = await syncB.pullDeltaNow('u1', pullB1.snapshot);
    assert.equal(pullB2.changed, true);
    assert.deepEqual(pullB2.snapshot.workouts.map((w) => w.id), ['w-keep']);

    syncA.destroy();
    syncB.destroy();
  });

  // M7.3: exercise_favorites & expanded profiles preferences
  await test('M7.3 Exercise favorites & expanded profile preferences sync across devices including unfavorite tombstone', async () => {
    const adapterA = new InMemoryStorageAdapter();
    const adapterB = new InMemoryStorageAdapter();
    const rel = new InMemoryRelationalSyncProvider();
    const cloud = new InMemoryCloudSyncProvider();

    const syncA = new SyncManager({ adapter: adapterA, provider: cloud, relationalProvider: rel, disableTimers: true });
    const syncB = new SyncManager({ adapter: adapterB, provider: cloud, relationalProvider: rel, disableTimers: true });

    const baseSnap = new KineticStorageService(adapterA).loadSnapshot('personal').snapshot;
    const snapA: KineticPersistedSnapshot = {
      ...baseSnap,
      settings: {
        ...baseSnap.settings,
        defaultRestTime: 90,
        soundEnabled: false,
        weekStartsOnMonday: false,
      },
      favoriteExerciseIds: ['bench-press', 'barbell-squat'],
    };

    await syncA.pushRelationalTablesNow('u1', snapA);
    const pullB1 = await syncB.pullDeltaNow('u1', baseSnap);
    assert.equal(pullB1.snapshot.settings.defaultRestTime, 90);
    assert.equal(pullB1.snapshot.settings.soundEnabled, false);
    assert.equal(pullB1.snapshot.settings.weekStartsOnMonday, false);
    assert.deepEqual(
      (pullB1.snapshot.favoriteExerciseIds || []).sort(),
      ['barbell-squat', 'bench-press']
    );

    // Unfavorite bench-press on Device A
    syncA.recordSoftDelete('exercise_favorites', 'bench-press');
    await syncA.pushRelationalTablesNow('u1', {
      ...snapA,
      favoriteExerciseIds: ['barbell-squat'],
    });

    const pullB2 = await syncB.pullDeltaNow('u1', pullB1.snapshot);
    assert.deepEqual(pullB2.snapshot.favoriteExerciseIds, ['barbell-squat']);

    syncA.destroy();
    syncB.destroy();
  });

  // M7.4: Cross-device active_workouts handoff & clear
  await test('M7.4 Active workout handoff exposes session to another device and clears on completion', async () => {
    const adapterA = new InMemoryStorageAdapter();
    const adapterB = new InMemoryStorageAdapter();
    const rel = new InMemoryRelationalSyncProvider();
    const cloud = new InMemoryCloudSyncProvider();

    const syncA = new SyncManager({ adapter: adapterA, provider: cloud, relationalProvider: rel, disableTimers: true });
    const syncB = new SyncManager({ adapter: adapterB, provider: cloud, relationalProvider: rel, disableTimers: true });

    const active: ActiveWorkoutState = {
      workout: makeWorkout('w-live', 'Live Phone Session', '2026-07-03', 85),
      currentExerciseIndex: 0,
      isPaused: false,
      pausedDuration: 0,
      lastUpdatedAt: '2026-07-03T08:20:00.000Z',
    };

    await syncA.syncActiveWorkout('u1', active);
    const remoteOnB = await syncB.fetchRemoteActiveWorkout('u1');
    assert.ok(remoteOnB !== null);
    assert.equal(remoteOnB!.state.workout.id, 'w-live');
    assert.ok(remoteOnB!.deviceId !== syncB.getDeviceId(), 'Expected different deviceId');

    await syncB.clearRemoteActiveWorkout('u1');
    const afterClear = await syncA.fetchRemoteActiveWorkout('u1');
    assert.equal(afterClear, null);

    syncA.destroy();
    syncB.destroy();
  });

  // M7.5: Guest Demo isolation
  await test('M7.5 Guest Demo triggers zero relational sync or active_workouts calls', async () => {
    const adapter = new InMemoryStorageAdapter();
    const rel = new InMemoryRelationalSyncProvider();
    const cloud = new InMemoryCloudSyncProvider();
    const sync = new SyncManager({ adapter, provider: cloud, relationalProvider: rel, disableTimers: true });

    const guestSnap = new KineticStorageService(adapter).resetGuestDemoSnapshot();
    sync.enqueueSnapshot('guest-user', guestSnap);
    await sync.flushNow();

    assert.equal(rel.totalCalls, 0);
    assert.equal(cloud.totalCalls, 0);
    sync.destroy();
  });

  // M7.6: Dual-write / backfill idempotency
  await test('M7.6 Pushing the same snapshot twice is idempotent with zero duplicates', async () => {
    const adapter = new InMemoryStorageAdapter();
    const rel = new InMemoryRelationalSyncProvider();
    const cloud = new InMemoryCloudSyncProvider();
    const sync = new SyncManager({ adapter, provider: cloud, relationalProvider: rel, disableTimers: true });

    const baseSnap = new KineticStorageService(adapter).loadSnapshot('personal').snapshot;
    const snap: KineticPersistedSnapshot = {
      ...baseSnap,
      workouts: [makeWorkout('w-idem', 'Idempotent Lift', '2026-07-04', 100)],
      favoriteExerciseIds: ['bench-press'],
      bodyMetrics: [
        { id: 'bm-1', date: '2026-07-04', weight: 74.5, unit: 'kg', createdAt: '2026-07-04T07:00:00.000Z' },
      ],
    };

    await sync.pushRelationalTablesNow('u1', snap);
    await sync.pushRelationalTablesNow('u1', snap);

    assert.equal(rel.workouts.size, 1);
    assert.equal(rel.favorites.size, 1);
    assert.equal(rel.bodyMetrics.size, 1);
    sync.destroy();
  });

  return passed;
}
