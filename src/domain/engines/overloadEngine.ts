import { WeightUnit, Workout } from '../models/workout';
import { convertWeight, roundTo } from '../calculations/unitsAndMetrics';

export type OverloadDimension = 'weight' | 'reps' | 'sets' | 'duration' | 'distance' | 'volume';

export interface ExerciseLastPerformance {
  date: string;
  workoutId: string;
  workingSetsCount: number;
  maxWeight: number;
  maxReps: number;
  totalReps: number;
  maxDuration: number;
  maxDistance: number;
  totalVolume: number;
  averageRpe?: number;
}

export interface OverloadSuggestion {
  dimension: OverloadDimension;
  todayTarget: string;
  coachTip: string;
  rationale: string;
  trend: 'improving' | 'stable' | 'deload_advised';
  previous?: ExerciseLastPerformance;
}

export function getLastExercisePerformances(
  exerciseId: string,
  workouts: Workout[],
  targetUnit: WeightUnit = 'kg',
  limit: number = 3
): ExerciseLastPerformance[] {
  const sorted = [...(workouts || [])]
    .filter((w) => w && w.status !== 'cancelled')
    .sort((a, b) => b.date.localeCompare(a.date) || b.startTime.localeCompare(a.startTime));

  const results: ExerciseLastPerformance[] = [];

  for (const w of sorted) {
    const matched = (w.exercises || []).filter((e) => e && e.exerciseId === exerciseId);
    if (matched.length === 0) continue;

    const fromUnit = w.unit || 'kg';
    let workingSetsCount = 0;
    let maxWeight = 0;
    let maxReps = 0;
    let totalReps = 0;
    let maxDuration = 0;
    let maxDistance = 0;
    let totalVolume = 0;
    let rpeSum = 0;
    let rpeCount = 0;

    for (const ex of matched) {
      for (const s of ex.sets || []) {
        if (!s || !s.completed) continue;
        if (s.type !== 'warmup') workingSetsCount += 1;

        const wConv = s.weight && s.weight > 0 ? convertWeight(s.weight, fromUnit, targetUnit, 1) : 0;
        if (s.type !== 'warmup' && wConv > maxWeight) maxWeight = wConv;
        if (s.reps && s.reps > 0) {
          if (s.reps > maxReps) maxReps = s.reps;
          totalReps += s.reps;
        }
        if (s.duration && s.duration > maxDuration) maxDuration = s.duration;
        if (s.distance && s.distance > maxDistance) maxDistance = s.distance;
        if (wConv > 0 && s.reps) totalVolume += wConv * s.reps;
        if (typeof s.rpe === 'number' && s.rpe > 0) {
          rpeSum += s.rpe;
          rpeCount += 1;
        }
      }
    }

    if (workingSetsCount > 0 || maxDuration > 0 || maxDistance > 0 || totalReps > 0) {
      results.push({
        date: w.date,
        workoutId: w.id,
        workingSetsCount,
        maxWeight: roundTo(maxWeight, 1),
        maxReps,
        totalReps,
        maxDuration,
        maxDistance: roundTo(maxDistance, 1),
        totalVolume: roundTo(totalVolume, 1),
        averageRpe: rpeCount > 0 ? roundTo(rpeSum / rpeCount, 1) : w.rpe,
      });
    }

    if (results.length >= limit) break;
  }

  return results;
}

/**
 * Produces explainable progressive overload targets calibrated by historical load,
 * repetition ceiling, distance/duration output, set count, and perceived exertion (RPE).
 */
export function getOverloadSuggestion(
  exerciseId: string,
  workouts: Workout[],
  targetUnit: WeightUnit = 'kg'
): OverloadSuggestion {
  const history = getLastExercisePerformances(exerciseId, workouts, targetUnit, 3);
  if (history.length === 0) {
    return {
      dimension: 'volume',
      todayTarget: 'Establish baseline: 3 controlled working sets',
      coachTip: 'Record clean technique and stop 2 reps shy of failure to establish your baseline.',
      rationale: 'No completed history found for this exercise yet.',
      trend: 'stable',
    };
  }

  const last = history[0];
  const prev = history[1];

  // Fatigue safety guard: if last session RPE was >= 9.5, advise consolidation instead of blind load increase
  if (typeof last.averageRpe === 'number' && last.averageRpe >= 9.5) {
    return {
      dimension: 'volume',
      todayTarget: `Consolidate: match ${last.maxWeight > 0 ? `${last.maxWeight} ${targetUnit} × ` : ''}${last.maxReps || last.maxDuration}s`,
      coachTip: `Previous exertion hit RPE ${last.averageRpe}. Repeat the exact workload cleanly before adding intensity.`,
      rationale: 'High recent exertion signals readiness to consolidate rather than push load.',
      trend: 'deload_advised',
      previous: last,
    };
  }

  // 1. Weighted resistance progression (Double Progression: reps -> weight -> sets)
  if (last.maxWeight > 0 && last.maxReps > 0) {
    const step = targetUnit === 'kg' ? 2.5 : 5;
    if (last.maxReps >= 12) {
      const nextWeight = roundTo(last.maxWeight + step, 1);
      return {
        dimension: 'weight',
        todayTarget: `Target: ${nextWeight} ${targetUnit} × 8–10 reps`,
        coachTip: `You hit ${last.maxReps} reps at ${last.maxWeight} ${targetUnit}. Step up by +${step} ${targetUnit}.`,
        rationale: `Exceeded 12-rep ceiling (${last.maxWeight} ${targetUnit} × ${last.maxReps}).`,
        trend: 'improving',
        previous: last,
      };
    }

    if (prev && prev.maxWeight === last.maxWeight && last.maxReps === prev.maxReps && last.workingSetsCount < 4) {
      return {
        dimension: 'sets',
        todayTarget: `Target: ${last.workingSetsCount + 1} sets × ${last.maxWeight} ${targetUnit} (${last.maxReps} reps)`,
        coachTip: `Reps held steady at ${last.maxReps} across two sessions. Add 1 working set to expand tonnage.`,
        rationale: 'Identical weight and reps across 2 consecutive sessions; increasing set volume.',
        trend: 'improving',
        previous: last,
      };
    }

    return {
      dimension: 'reps',
      todayTarget: `Target: ${last.maxWeight} ${targetUnit} × ${last.maxReps + 1} reps`,
      coachTip: `Keep load at ${last.maxWeight} ${targetUnit} and aim for +1 rep per working set.`,
      rationale: 'Double progression: building rep capacity within 8–12 rep window.',
      trend: 'improving',
      previous: last,
    };
  }

  // 2. Distance + Endurance progression
  if (last.maxDistance > 0) {
    const nextDist = Math.round(last.maxDistance * 1.05);
    return {
      dimension: 'distance',
      todayTarget: `Target: ${nextDist} m (+5%)`,
      coachTip: `Previous session covered ${last.maxDistance} m. Extend smoothly to ${nextDist} m at controlled pace.`,
      rationale: 'Gradual 5% distance overload protects connective tissue.',
      trend: 'improving',
      previous: last,
    };
  }

  // 3. Timed isometric / hold progression
  if (last.maxDuration > 0) {
    const delta = last.maxDuration < 60 ? 5 : 10;
    const nextDur = last.maxDuration + delta;
    return {
      dimension: 'duration',
      todayTarget: `Target: ${nextDur}s hold (+${delta}s)`,
      coachTip: `You held ${last.maxDuration}s last session. Add ${delta}s with strict breathing.`,
      rationale: 'Incremental time-under-tension expansion.',
      trend: 'improving',
      previous: last,
    };
  }

  // 4. Bodyweight repetition progression
  if (last.maxReps > 0) {
    if (last.maxReps >= 25 && last.workingSetsCount < 4) {
      return {
        dimension: 'sets',
        todayTarget: `Target: ${last.workingSetsCount + 1} sets × ${last.maxReps} reps`,
        coachTip: `High rep endurance reached (${last.maxReps} reps). Add a working set or elevate difficulty.`,
        rationale: 'Repetition threshold >25 favors extra set volume or harder variation.',
        trend: 'improving',
        previous: last,
      };
    }
    const deltaReps = last.maxReps >= 18 ? 2 : 1;
    return {
      dimension: 'reps',
      todayTarget: `Target: ${last.maxReps + deltaReps} reps per set`,
      coachTip: `Aim for +${deltaReps} clean rep${deltaReps > 1 ? 's' : ''} over last session (${last.maxReps}).`,
      rationale: 'Progressive bodyweight rep expansion.',
      trend: 'improving',
      previous: last,
    };
  }

  return {
    dimension: 'volume',
    todayTarget: 'Increase completed sets or tempo control',
    coachTip: 'Focus on cleaner eccentric tempo and consistent rest intervals.',
    rationale: 'Maintaining progressive mechanical tension.',
    trend: 'stable',
    previous: last,
  };
}
