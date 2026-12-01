import { Workout, PersonalRecord, WorkoutExercise, WorkoutSet } from '../types/workout';
import { storageService } from './storageService';

export class PREngine {
  // Calculate all PRs across all completed workouts
  calculateAllPRs(workouts: Workout[]): PersonalRecord[] {
    const prMap = new Map<string, PersonalRecord>();
    if (!workouts || !Array.isArray(workouts)) return [];

    // Sort chronologically ascending to track records as they occurred
    const sorted = [...workouts].filter(Boolean).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    sorted.forEach(workout => {
      (workout?.exercises || []).filter(Boolean).forEach(exercise => {
        let maxWeight = 0;
        let maxRepsInSet = 0;
        let totalRepsInWorkout = 0;
        let maxDuration = 0;
        let totalVolumeInWorkout = 0;

        (exercise?.sets || []).filter(Boolean).forEach(set => {
          if (!set.completed) return;

          if (set.weight !== undefined && set.weight > 0) {
            if (set.weight > maxWeight) maxWeight = set.weight;
          }
          if (set.reps !== undefined && set.reps > 0) {
            if (set.reps > maxRepsInSet) maxRepsInSet = set.reps;
            totalRepsInWorkout += set.reps;
          }
          if (set.duration !== undefined && set.duration > 0) {
            if (set.duration > maxDuration) maxDuration = set.duration;
          }
          if (set.weight && set.reps) {
            totalVolumeInWorkout += set.weight * set.reps;
          }
        });

        const settings = storageService.getSettings();
        const unit = settings.preferredUnit || 'kg';

        // Check Weight PR
        if (maxWeight > 0) {
          const key = `${exercise.exerciseId}-weight`;
          const current = prMap.get(key);
          if (!current || maxWeight > current.value) {
            prMap.set(key, {
              id: key,
              exerciseId: exercise.exerciseId,
              exerciseName: exercise.exerciseName,
              muscleGroup: exercise.muscleGroup,
              type: 'weight',
              value: maxWeight,
              unit,
              workoutId: workout.id,
              date: workout.date,
            });
          }
        }

        // Check Rep PR (single set)
        if (maxRepsInSet > 0) {
          const key = `${exercise.exerciseId}-reps`;
          const current = prMap.get(key);
          if (!current || maxRepsInSet > current.value) {
            prMap.set(key, {
              id: key,
              exerciseId: exercise.exerciseId,
              exerciseName: exercise.exerciseName,
              muscleGroup: exercise.muscleGroup,
              type: 'reps',
              value: maxRepsInSet,
              unit: 'reps',
              workoutId: workout.id,
              date: workout.date,
            });
          }
        }

        // Check Total Rep PR (in single workout)
        if (totalRepsInWorkout > 0) {
          const key = `${exercise.exerciseId}-total_reps`;
          const current = prMap.get(key);
          if (!current || totalRepsInWorkout > current.value) {
            prMap.set(key, {
              id: key,
              exerciseId: exercise.exerciseId,
              exerciseName: exercise.exerciseName,
              muscleGroup: exercise.muscleGroup,
              type: 'total_reps',
              value: totalRepsInWorkout,
              unit: 'reps',
              workoutId: workout.id,
              date: workout.date,
            });
          }
        }

        // Check Duration PR
        if (maxDuration > 0) {
          const key = `${exercise.exerciseId}-duration`;
          const current = prMap.get(key);
          if (!current || maxDuration > current.value) {
            prMap.set(key, {
              id: key,
              exerciseId: exercise.exerciseId,
              exerciseName: exercise.exerciseName,
              muscleGroup: exercise.muscleGroup,
              type: 'duration',
              value: maxDuration,
              unit: 'sec',
              workoutId: workout.id,
              date: workout.date,
            });
          }
        }

        // Check Volume PR
        if (totalVolumeInWorkout > 0) {
          const key = `${exercise.exerciseId}-volume`;
          const current = prMap.get(key);
          if (!current || totalVolumeInWorkout > current.value) {
            prMap.set(key, {
              id: key,
              exerciseId: exercise.exerciseId,
              exerciseName: exercise.exerciseName,
              muscleGroup: exercise.muscleGroup,
              type: 'volume',
              value: totalVolumeInWorkout,
              unit,
              workoutId: workout.id,
              date: workout.date,
            });
          }
        }
      });
    });

    const prs = Array.from(prMap.values());
    return prs;
  }

  // Check if an individual set being logged in an active workout breaks existing historical PRs
  checkSetForPR(
    exerciseId: string,
    set: WorkoutSet,
    existingPRs: PersonalRecord[] = []
  ): { isPR: boolean; badges: string[] } {
    const badges: string[] = [];
    const prs = Array.isArray(existingPRs) ? existingPRs : [];

    if (set && set.weight !== undefined && set.weight > 0) {
      const weightPR = prs.find(p => p.exerciseId === exerciseId && p.type === 'weight');
      if (!weightPR || set.weight > weightPR.value) {
        badges.push(`Weight PR: ${set.weight}kg`);
      }
    }

    if (set && set.reps !== undefined && set.reps > 0) {
      const repPR = prs.find(p => p.exerciseId === exerciseId && p.type === 'reps');
      if (!repPR || set.reps > repPR.value) {
        badges.push(`Rep PR: ${set.reps} reps`);
      }
    }

    if (set && set.duration !== undefined && set.duration > 0) {
      const durationPR = prs.find(p => p.exerciseId === exerciseId && p.type === 'duration');
      if (!durationPR || set.duration > durationPR.value) {
        badges.push(`Duration PR: ${set.duration}s`);
      }
    }

    return {
      isPR: badges.length > 0,
      badges,
    };
  }

  // Calculate workout highlights when completing a workout
  getWorkoutHighlights(workout: Workout, allWorkouts: Workout[] = []) {
    let newPRsCount = 0;
    let mostReps = 0;
    let mostRepsEx = '';
    let longestHold = 0;
    let longestHoldEx = '';
    let highestVol = 0;
    let highestVolEx = '';

    if (!workout) {
      return {
        newPRs: 0,
        mostRepsExercise: undefined,
        longestHoldExercise: undefined,
        highestVolumeExercise: undefined,
      };
    }

    // Calculate historical PRs before this workout
    const safeAll = Array.isArray(allWorkouts) ? allWorkouts : [];
    const previousWorkouts = safeAll.filter(w => w && w.id !== workout.id);
    const prevPRs = this.calculateAllPRs(previousWorkouts);

    (workout.exercises || []).filter(Boolean).forEach(ex => {
      let exReps = 0;
      let exVol = 0;
      let exMaxDuration = 0;

      (ex.sets || []).filter(Boolean).forEach(set => {
        if (!set.completed) return;
        const prCheck = this.checkSetForPR(ex.exerciseId, set, prevPRs);
        if (prCheck.isPR) {
          newPRsCount += prCheck.badges.length;
        }

        if (set.reps) exReps += set.reps;
        if (set.weight && set.reps) exVol += set.weight * set.reps;
        if (set.duration && set.duration > exMaxDuration) exMaxDuration = set.duration;
      });

      if (exReps > mostReps) {
        mostReps = exReps;
        mostRepsEx = `${ex.exerciseName} (${exReps} reps)`;
      }
      if (exVol > highestVol) {
        highestVol = exVol;
        highestVolEx = `${ex.exerciseName} (${highestVol} kg)`;
      }
      if (exMaxDuration > longestHold) {
        longestHold = exMaxDuration;
        longestHoldEx = `${ex.exerciseName} (${longestHold}s)`;
      }
    });

    return {
      newPRs: newPRsCount,
      mostRepsExercise: mostRepsEx || undefined,
      longestHoldExercise: longestHoldEx || undefined,
      highestVolumeExercise: highestVolEx || undefined,
    };
  }
}

export const prEngine = new PREngine();
