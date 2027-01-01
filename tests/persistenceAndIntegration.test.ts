import * as assert from './assert';
import {
  InMemoryStorageAdapter,
  KINETIC_STORAGE_KEYS,
  KineticStorageService,
  LEGACY_APEXFIT_KEYS,
  WebActivityProvider,
  haversineDistanceMeters,
} from '../src/services';
import { createWorkoutSession, completeWorkoutSession, toggleSetCompletion } from '../src/domain';
import { DEFAULT_EXERCISES } from '../src/data/defaultExercises';
import { DEFAULT_TEMPLATES } from '../src/data/defaultTemplates';

let passed = 0;
function test(name: string, fn: () => void) {
  try {
    fn();
    passed += 1;
    console.log(`PASS  ${name}`);
  } catch (err) {
    console.error(`FAIL  ${name}`);
    throw err;
  }
}

export function runPersistenceAndIntegrationTests(): number {
  console.log('\n=== KINETIC PERSISTENCE, MIGRATION & INTEGRATION TESTS ===');

  // 1. Fresh Boot & Default Seed Integrity
  test('Storage initializes clean versioned v2 snapshot on empty environment', () => {
    const adapter = new InMemoryStorageAdapter();
    const storage = new KineticStorageService(adapter);

    const { snapshot, diagnostic } = storage.loadSnapshot();
    assert.equal(snapshot.schemaVersion, 2);
    assert.equal(diagnostic.migratedFromLegacy, false);
    assert.equal(diagnostic.corruptedKeysRecovered.length, 0);
    assert.ok(snapshot.exercises.length >= 30);
    assert.ok(snapshot.programs.length >= 2);
    assert.ok(adapter.getItem(KINETIC_STORAGE_KEYS.SNAPSHOT) !== null);
  });

  // 2. Legacy v1 apexfit_* Auto-Migration
  test('Storage seamlessly migrates legacy apexfit_* workouts, settings & custom exercises to v2', () => {
    const adapter = new InMemoryStorageAdapter({
      [LEGACY_APEXFIT_KEYS.SETTINGS]: JSON.stringify({
        name: 'Parth',
        preferredUnit: 'lb',
        defaultRestTime: 90,
      }),
      [LEGACY_APEXFIT_KEYS.WORKOUTS]: JSON.stringify([
        {
          id: 'legacy-w1',
          name: 'Legacy Chest',
          date: '2026-03-10',
          duration: 1800,
          totalSets: 2,
          totalReps: 20,
          totalVolume: 2000,
          cardioDuration: 0,
          coreDuration: 0,
          exercises: [
            {
              id: 'lwe-1',
              exerciseId: 'bench-press',
              exerciseName: 'Bench Press',
              muscleGroup: 'Chest',
              sets: [
                { id: 'ls-1', setNumber: 1, weight: 100, reps: 10, completed: true },
                { id: 'ls-2', setNumber: 2, weight: 100, reps: 10, completed: true },
              ],
            },
          ],
        },
      ]),
    });

    const storage = new KineticStorageService(adapter);
    const { snapshot, diagnostic } = storage.loadSnapshot();

    assert.equal(diagnostic.migratedFromLegacy, true);
    assert.equal(snapshot.settings.name, 'Parth');
    assert.equal(snapshot.settings.preferredUnit, 'lb');
    assert.equal(snapshot.workouts.length, 1);
    assert.equal(snapshot.workouts[0].unit, 'lb');
    assert.ok(snapshot.personalRecords.some((pr) => pr.exerciseId === 'bench-press' && pr.value === 100));
  });

  // 3. Corruption Quarantine Recovery
  test('Storage quarantines corrupted JSON without crashing and restores valid defaults', () => {
    const adapter = new InMemoryStorageAdapter({
      [KINETIC_STORAGE_KEYS.SNAPSHOT]: '{corrupted-json-!!!',
      [KINETIC_STORAGE_KEYS.ACTIVE_WORKOUT]: 'not-json',
    });

    const storage = new KineticStorageService(adapter);
    const { snapshot, diagnostic } = storage.loadSnapshot();

    assert.equal(diagnostic.corruptedKeysRecovered.length, 2);
    assert.equal(snapshot.schemaVersion, 2);
    assert.ok(adapter.keys().some((k) => k.startsWith(KINETIC_STORAGE_KEYS.CORRUPT_BACKUP_PREFIX)));
  });

  // 4. Isolated Active Session Recovery + Export/Import Validation
  test('Interrupted active session persists independently and JSON import validates strictly', () => {
    const adapter = new InMemoryStorageAdapter();
    const storage = new KineticStorageService(adapter);
    const { snapshot } = storage.loadSnapshot();

    const t0 = Date.parse('2026-05-02T08:00:00.000Z');
    let active = createWorkoutSession({
      template: DEFAULT_TEMPLATES[0],
      exercisesCatalog: DEFAULT_EXERCISES,
      unit: 'kg',
      nowMs: t0,
    });
    active = toggleSetCompletion(active, active.workout.exercises[0].id, active.workout.exercises[0].sets[0].id, true, t0 + 10_000);
    storage.saveActiveWorkout(active);

    // Simulate reload
    const restoredActive = storage.loadActiveWorkout();
    assert.ok(restoredActive !== null);
    assert.equal(restoredActive.workout.id, active.workout.id);
    assert.equal(restoredActive.workout.totalSets, 1);

    const finished = completeWorkoutSession(restoredActive, undefined, t0 + 600_000);
    storage.saveSnapshot({ ...snapshot, workouts: [finished], activeWorkout: null });

    // Invalid import must fail without touching existing snapshot
    const badImport = storage.importSnapshotJson('{"workouts": "invalid-not-array"}');
    assert.equal(badImport.valid, false);
    assert.equal(storage.loadSnapshot().snapshot.workouts.length, 1);

    // Export and clean re-import
    const exported = storage.exportSnapshotJson(storage.loadSnapshot().snapshot);
    storage.clearAll();
    assert.equal(storage.loadSnapshot().snapshot.workouts.length, 0);

    const reimported = storage.importSnapshotJson(exported);
    assert.equal(reimported.valid, true);
    assert.equal(reimported.snapshot?.workouts.length, 1);
  });

  // 5. Activity Provider & Haversine Boundary
  test('Activity provider summarizes logged runs without fabricating sensor metrics', () => {
    const provider = new WebActivityProvider();
    assert.equal(provider.state, 'not-connected');

    const emptySummary = provider.getDay('2026-05-03', [], []);
    assert.equal(emptySummary.source, 'none');
    assert.equal(emptySummary.steps, undefined);

    const dist = haversineDistanceMeters(
      { latitude: 37.7749, longitude: -122.4194 },
      { latitude: 37.7839, longitude: -122.4194 }
    );
    assert.ok(dist > 950 && dist < 1050);

    const activeSummary = provider.getDay(
      '2026-05-03',
      [],
      [
        {
          id: 'act-1',
          date: '2026-05-03',
          type: 'running',
          startTime: '2026-05-03T07:00:00.000Z',
          endTime: '2026-05-03T07:25:00.000Z',
          duration: 1500,
          distance: 5000,
          route: [],
          source: 'manual',
        },
      ]
    );
    assert.equal(activeSummary.distance, 5000);
    assert.equal(activeSummary.activeMinutes, 25);
    assert.equal(activeSummary.averagePace, 300); // 5:00 /km -> 300s/km
  });

  return passed;
}
