import {
  PersonalRecord,
  PersonalRecordType,
  WeightUnit,
  Workout,
  WorkoutHighlights,
} from '../models/workout';
import { calculateEstimated1RM, convertWeight, roundTo } from '../calculations/unitsAndMetrics';

export interface PRDetectionResult {
  newRecords: PersonalRecord[];
  highlights: WorkoutHighlights;
  annotatedWorkout: Workout;
}

/**
 * Computes all-time Personal Records deterministically across completed workouts.
 * Warm-up sets are excluded from max weight and E1RM records.
 */
export function calculateAllPRs(
  workouts: Workout[],
  targetUnit: WeightUnit = 'kg'
): PersonalRecord[] {
  const prMap = new Map<string, PersonalRecord>();
  if (!Array.isArray(workouts)) return [];

  const sorted = [...workouts]
    .filter((w) => w && w.status !== 'cancelled')
    .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));

  for (const workout of sorted) {
    const fromUnit = workout.unit || 'kg';

    for (const exercise of workout.exercises || []) {
      if (!exercise) continue;

      let maxWeight = 0;
      let maxRepsInSet = 0;
      let totalRepsInWorkout = 0;
      let maxDuration = 0;
      let maxDistance = 0;
      let totalVolumeInWorkout = 0;
      let bestE1RM = 0;
      let bestE1RMWeight = 0;
      let bestE1RMReps = 0;

      for (const set of exercise.sets || []) {
        if (!set || !set.completed) continue;

        const isWarmup = set.type === 'warmup';
        const convertedWeight =
          set.weight && set.weight > 0 ? convertWeight(set.weight, fromUnit, targetUnit, 1) : 0;

        if (!isWarmup && convertedWeight > maxWeight) {
          maxWeight = convertedWeight;
        }
        if (set.reps && set.reps > 0) {
          if (set.reps > maxRepsInSet) maxRepsInSet = set.reps;
          totalRepsInWorkout += set.reps;
        }
        if (!isWarmup && convertedWeight > 0 && set.reps && set.reps > 0) {
          const e1rm = calculateEstimated1RM(convertedWeight, set.reps, 'epley');
          if (e1rm && e1rm > bestE1RM) {
            bestE1RM = e1rm;
            bestE1RMWeight = convertedWeight;
            bestE1RMReps = set.reps;
          }
        }
        if (set.duration && set.duration > maxDuration) {
          maxDuration = set.duration;
        }
        if (set.distance && set.distance > maxDistance) {
          maxDistance = set.distance;
        }
        if (convertedWeight > 0 && set.reps && set.reps > 0) {
          totalVolumeInWorkout += convertedWeight * set.reps;
        }
      }

      const upsert = (
        type: PersonalRecordType,
        value: number,
        unit: string,
        extra?: Partial<PersonalRecord>
      ) => {
        if (value <= 0) return;
        const key = `${exercise.exerciseId}-${type}`;
        const existing = prMap.get(key);
        if (!existing || value > existing.value) {
          prMap.set(key, {
            id: key,
            exerciseId: exercise.exerciseId,
            exerciseName: exercise.exerciseName,
            muscleGroup: exercise.muscleGroup,
            type,
            value: roundTo(value, 1),
            unit,
            workoutId: workout.id,
            date: workout.date,
            achievedAt: workout.endTime || workout.startTime,
            previousValue: existing?.value,
            ...extra,
          });
        }
      };

      upsert('weight', maxWeight, targetUnit);
      upsert('reps', maxRepsInSet, 'reps');
      upsert('total_reps', totalRepsInWorkout, 'reps');
      upsert('estimated_1rm', bestE1RM, targetUnit, {
        weightAtRecord: bestE1RMWeight,
        repsAtRecord: bestE1RMReps,
        formula: 'epley',
      });
      upsert('volume', totalVolumeInWorkout, targetUnit);
      upsert('duration', maxDuration, 'sec');
      upsert('distance', maxDistance, 'm');
    }
  }

  return Array.from(prMap.values());
}

/**
 * Evaluates which new PRs a newly completed workout achieved compared to prior workout history.
 */
export function detectNewRecordsForWorkout(
  workout: Workout,
  priorWorkouts: Workout[],
  targetUnit: WeightUnit = workout.unit || 'kg'
): PRDetectionResult {
  const baseline = priorWorkouts.filter((w) => w && w.id !== workout.id && w.status !== 'cancelled');
  const priorPRs = calculateAllPRs(baseline, targetUnit);
  const priorMap = new Map(priorPRs.map((pr) => [pr.id, pr.value]));

  const currentWorkoutPRs = calculateAllPRs([workout], targetUnit);
  const newRecords: PersonalRecord[] = [];
  const badgesByExercise = new Map<string, string[]>();

  for (const candidate of currentWorkoutPRs) {
    const prev = priorMap.get(candidate.id) ?? 0;
    if (candidate.value > prev) {
      newRecords.push({
        ...candidate,
        previousValue: prev > 0 ? prev : undefined,
      });
      const existingBadges = badgesByExercise.get(candidate.exerciseId) || [];
      existingBadges.push(candidate.type.toUpperCase());
      badgesByExercise.set(candidate.exerciseId, existingBadges);
    }
  }

  let mostRepsExercise: string | undefined;
  let maxReps = 0;
  let longestHoldExercise: string | undefined;
  let maxHold = 0;
  let highestVolumeExercise: string | undefined;
  let maxVol = 0;

  const fromUnit = workout.unit || 'kg';
  const annotatedExercises = (workout.exercises || []).map((ex) => {
    let exReps = 0;
    let exHold = 0;
    let exVol = 0;

    for (const s of ex.sets || []) {
      if (!s.completed) continue;
      exReps += s.reps || 0;
      if ((s.duration || 0) > exHold) exHold = s.duration || 0;
      if (s.weight && s.reps) {
        exVol += convertWeight(s.weight, fromUnit, targetUnit, 1) * s.reps;
      }
    }

    if (exReps > maxReps) {
      maxReps = exReps;
      mostRepsExercise = ex.exerciseName;
    }
    if (exHold > maxHold) {
      maxHold = exHold;
      longestHoldExercise = ex.exerciseName;
    }
    if (exVol > maxVol) {
      maxVol = exVol;
      highestVolumeExercise = ex.exerciseName;
    }

    const badges = badgesByExercise.get(ex.exerciseId);
    if (!badges?.length) return ex;
    return {
      ...ex,
      sets: ex.sets.map((s) =>
        s.completed && s.type !== 'warmup' ? { ...s, isPR: true, prBadges: badges } : s
      ),
    };
  });

  const highlights: WorkoutHighlights = {
    newPRs: newRecords.length,
    mostRepsExercise,
    longestHoldExercise,
    highestVolumeExercise,
    highestVolumeValue: maxVol > 0 ? roundTo(maxVol, 1) : undefined,
  };

  return {
    newRecords,
    highlights,
    annotatedWorkout: {
      ...workout,
      exercises: annotatedExercises,
      highlights,
    },
  };
}
