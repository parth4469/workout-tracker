import * as assert from './assert';
import {
  InMemoryStorageAdapter,
  KINETIC_STORAGE_KEYS,
  KineticStorageService,
} from '../src/services';
import { getWeeklyAdherence } from '../src/domain';
import { DEFAULT_WEEKLY_SCHEDULE } from '../src/data/defaultTemplates';
import { buildGuestDemoSnapshot } from '../src/data/guestDemoData';
import { deriveLocalCredentialDigest } from '../src/utils/localAuthDigest';
import { PlannedWorkout, Workout } from '../src/domain/models/workout';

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

export function runM3Tests(): number {
  console.log('\n=== KINETIC MILESTONE 3 ENTRY, DASHBOARD & PROFILE TESTS ===');

  test('Guest demo dataset initializes realistic history and isolates completely from Personal records', () => {
    const adapter = new InMemoryStorageAdapter();
    const storage = new KineticStorageService(adapter);

    // 1. Personal user sets profile & 1 workout
    const { snapshot: personal } = storage.loadSnapshot('personal');
    const personalWorkout: Workout = {
      id: 'pers-w1',
      name: 'Personal Push',
      date: '2026-06-01',
      startTime: '2026-06-01T08:00:00.000Z',
      status: 'completed',
      unit: 'kg',
      duration: 1800,
      totalSets: 3,
      totalReps: 30,
      totalVolume: 1500,
      cardioDuration: 0,
      coreDuration: 0,
      exercises: [],
    };
    storage.saveSnapshot(
      {
        ...personal,
        settings: { ...personal.settings, name: 'Jordan Personal', weight: 78, hasCompletedOnboarding: true },
        workouts: [personalWorkout],
      },
      'personal'
    );

    // 2. Enter Guest mode & mutate guest workout/profile
    const { snapshot: guest } = storage.loadSnapshot('guest');
    assert.equal(guest.authSession.mode, 'guest');
    assert.equal(guest.settings.name, 'Maya Lin');
    assert.ok(guest.workouts.length >= 5);

    storage.saveSnapshot(
      {
        ...guest,
        settings: { ...guest.settings, name: 'Guest Edited' },
      },
      'guest'
    );

    // 3. Verify Personal storage key remained 100% untouched
    const reloadedPersonal = storage.loadSnapshot('personal').snapshot;
    assert.equal(reloadedPersonal.settings.name, 'Jordan Personal');
    assert.equal(reloadedPersonal.settings.weight, 78);
    assert.equal(reloadedPersonal.workouts.length, 1);
    assert.equal(reloadedPersonal.workouts[0].id, 'pers-w1');
    assert.ok(adapter.getItem(KINETIC_STORAGE_KEYS.GUEST_SNAPSHOT) !== null);
  });

  test('Local credential digest never exposes or equals plaintext password', () => {
    const rawPw = 'MySecretWorkoutPass!';
    const digest = deriveLocalCredentialDigest('Athlete@Kinetic.Fit', rawPw);
    assert.ok(digest.startsWith('k1_'));
    assert.ok(!digest.includes(rawPw));
    assert.equal(digest, deriveLocalCredentialDigest('athlete@kinetic.fit', rawPw));
  });

  test('getWeeklyAdherence excludes future scheduled days from completed/missed counts', () => {
    // 2026-06-03 is Wednesday (Mon=06-01, Tue=06-02, Wed=06-03, Thu=06-04, Fri=06-05)
    const workouts: Workout[] = [
      {
        id: 'adh-1',
        name: 'Mon Session',
        date: '2026-06-01',
        startTime: '2026-06-01T08:00:00.000Z',
        status: 'completed',
        unit: 'kg',
        duration: 1800,
        totalSets: 3,
        totalReps: 30,
        totalVolume: 900,
        cardioDuration: 0,
        coreDuration: 0,
        exercises: [],
      },
    ];
    const planned: PlannedWorkout[] = [
      { id: 'p-wed', date: '2026-06-03', workoutName: 'FULL BODY B', status: 'planned' },
      { id: 'p-fri', date: '2026-06-05', workoutName: 'FULL BODY A', status: 'planned' },
    ];

    const metrics = getWeeklyAdherence({
      workouts,
      plannedWorkouts: planned,
      dayRecords: [],
      schedule: DEFAULT_WEEKLY_SCHEDULE,
      weeklyTarget: 3,
      referenceToday: '2026-06-03',
    });

    assert.equal(metrics.completedThisWeek, 1);
    assert.equal(metrics.missedThisWeek, 0); // Wed is today, Fri is future -> neither is missed!
    assert.equal(metrics.adherencePercent, 100);
  });

  test('Guest demo seed produces non-zero recent weekly volume relative to reference date', () => {
    const snap = buildGuestDemoSnapshot('2026-06-10');
    assert.ok(snap.workouts.some((w) => w.date === '2026-06-09'));
    assert.equal(snap.plannedWorkouts[0].date, '2026-06-10');
  });

  return passed;
}
