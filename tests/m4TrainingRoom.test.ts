import * as assert from './assert';
import { DEFAULT_EXERCISES } from '../src/data/defaultExercises';
import { DEFAULT_TEMPLATES } from '../src/data/defaultTemplates';
import {
  addExerciseToPreparedPlan,
  computePreparedPlanAnatomy,
  convertPreparedPlanToTemplate,
  createBlankPreparedPlan,
  createPreparedPlanFromTemplate,
  createWorkoutSession,
  getPreparedMuscleFocusSummary,
  recoverInterruptedSession,
  removeExerciseFromPreparedPlan,
  reorderPreparedPlanExercises,
  searchAndFilterExercises,
  substitutePreparedPlanExercise,
  updatePreparedPlanExerciseItem,
} from '../src/domain';
import { InMemoryStorageAdapter, KineticStorageService } from '../src/services';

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

export function runM4Tests(): number {
  console.log('\n=== KINETIC M4 PHASE 1 TRAINING ROOM & PREPARATION TESTS ===');

  test('Template preparation supports add, remove, reorder, substitute & target edits', () => {
    const upper = DEFAULT_TEMPLATES.find((t) => t.id === 'template-upper-body')!;
    let plan = createPreparedPlanFromTemplate(upper);
    assert.equal(plan.exercises.length, 4);
    assert.equal(plan.isModified, false);

    // Add an exercise
    const bench = DEFAULT_EXERCISES.find((e) => e.id === 'bench-press')!;
    plan = addExerciseToPreparedPlan(plan, bench, 90);
    assert.equal(plan.exercises.length, 5);
    assert.equal(plan.isModified, true);

    // Reorder index 4 -> index 0
    plan = reorderPreparedPlanExercises(plan, 4, 0);
    assert.equal(plan.exercises[0].exerciseId, 'bench-press');

    // Substitute index 1 (was wide-push-ups) -> dumbbell-press
    const dbPress = DEFAULT_EXERCISES.find((e) => e.id === 'dumbbell-press')!;
    plan = substitutePreparedPlanExercise(plan, 1, dbPress);
    assert.equal(plan.exercises[1].exerciseId, 'dumbbell-press');

    // Update target sets/reps without mutating weight unexpectedly
    plan = updatePreparedPlanExerciseItem(plan, 0, { targetSets: 4, targetReps: 8, targetWeight: 60 });
    assert.equal(plan.exercises[0].targetSets, 4);
    assert.equal(plan.exercises[0].targetWeight, 60);

    // Remove last exercise
    plan = removeExerciseFromPreparedPlan(plan, 4);
    assert.equal(plan.exercises.length, 4);
  });

  test('Muscle focus preview computes anatomical activation deterministically from prepared plan', () => {
    const upper = DEFAULT_TEMPLATES.find((t) => t.id === 'template-upper-body')!;
    const plan = createPreparedPlanFromTemplate(upper);
    const anatomy = computePreparedPlanAnatomy(plan, DEFAULT_EXERCISES);
    const summary = getPreparedMuscleFocusSummary(anatomy, 3);

    assert.ok(anatomy.topMuscles.length > 0);
    assert.ok(summary.groupsCount >= 3);
    assert.ok(summary.labels.length > 0);
  });

  test('Prepared workout converts cleanly into Active Session & persists across interrupted reload', () => {
    const blank = createBlankPreparedPlan('Custom Strength Split');
    const squats = DEFAULT_EXERCISES.find((e) => e.id === 'squats')!;
    const prep = updatePreparedPlanExerciseItem(addExerciseToPreparedPlan(blank, squats), 0, {
      targetSets: 4,
      targetReps: 12,
    });
    const template = convertPreparedPlanToTemplate(prep);

    const adapter = new InMemoryStorageAdapter();
    const storage = new KineticStorageService(adapter);
    storage.loadSnapshot('personal');

    const active = createWorkoutSession({
      name: prep.name,
      template,
      exercisesCatalog: DEFAULT_EXERCISES,
      unit: 'kg',
    });

    assert.equal(active.workout.exercises.length, 1);
    assert.equal(active.workout.exercises[0].sets.length, 4);
    storage.saveActiveWorkout(active, 'personal');

    const recovered = recoverInterruptedSession(storage.loadActiveWorkout('personal'));
    assert.ok(recovered !== null);
    assert.equal(recovered.workout.name, 'Custom Strength Split');
    assert.equal(recovered.workout.exercises[0].exerciseId, 'squats');

    // Guest mode remains isolated
    const guest = storage.loadSnapshot('guest').snapshot;
    assert.equal(guest.authSession.mode, 'guest');
    assert.equal(storage.loadActiveWorkout('guest'), null);
  });

  test('Expanded catalog prioritizes core staples by popularity and matches shorthand aliases cleanly', () => {
    const chestPopular = searchAndFilterExercises(DEFAULT_EXERCISES, { muscleGroup: 'Chest' }, 'popular');
    assert.equal(chestPopular[0].id, 'bench-press');
    assert.ok(chestPopular.some((e) => e.id === 'incline-dumbbell-press'));
    assert.ok(chestPopular.some((e) => e.id === 'cable-fly'));

    const rdlSearch = searchAndFilterExercises(DEFAULT_EXERCISES, { search: 'rdl' }, 'popular');
    assert.equal(rdlSearch[0].id, 'romanian-deadlift');

    const ohpSearch = searchAndFilterExercises(DEFAULT_EXERCISES, { search: 'ohp' }, 'popular');
    assert.equal(ohpSearch[0].id, 'overhead-press');

    const armsResults = searchAndFilterExercises(DEFAULT_EXERCISES, { muscleGroup: 'Arms' }, 'popular');
    assert.ok(armsResults.some((e) => e.muscleGroup === 'Biceps'));
    assert.ok(armsResults.some((e) => e.muscleGroup === 'Triceps'));
    assert.ok(armsResults.some((e) => e.id === 'tricep-rope-pushdown'));
  });

  return passed;
}
