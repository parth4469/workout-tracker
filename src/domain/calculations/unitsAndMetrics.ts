import { WeightUnit, Workout, WorkoutSet } from '../models/workout';

const KG_TO_LB = 2.20462262185;

export function convertWeight(
  value: number,
  from: WeightUnit,
  to: WeightUnit,
  precision: number = 1
): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  if (from === to) return roundTo(value, precision);
  const converted = from === 'kg' ? value * KG_TO_LB : value / KG_TO_LB;
  return roundTo(converted, precision);
}

export function roundTo(value: number, decimals: number = 1): number {
  if (!Number.isFinite(value)) return 0;
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * Estimates 1-Repetition Maximum using Epley or Brzycki formula.
 * Strictly guards rep range (1..12) because high-rep endurance sets
 * (>12 reps, e.g., bodyweight push-ups) produce non-physiological 1RM inflation.
 */
export function calculateEstimated1RM(
  weight: number,
  reps: number,
  formula: 'epley' | 'brzycki' = 'epley'
): number | null {
  if (!Number.isFinite(weight) || !Number.isFinite(reps)) return null;
  if (weight <= 0 || reps <= 0) return null;
  if (reps === 1) return roundTo(weight, 1);
  if (reps > 12) return null; // Outside validated strength 1RM prediction range

  if (formula === 'brzycki') {
    // Valid for reps <= 12 (denominator approaches zero near 37)
    const est = weight * (36 / (37 - reps));
    return roundTo(est, 1);
  }

  // Epley formula: w * (1 + r / 30)
  return roundTo(weight * (1 + reps / 30), 1);
}

/**
 * Computes tonnage for a single set in the target weight unit.
 */
export function calculateSetVolume(
  set: Pick<WorkoutSet, 'weight' | 'reps' | 'completed'>,
  fromUnit: WeightUnit = 'kg',
  targetUnit: WeightUnit = fromUnit
): number {
  if (!set.completed) return 0;
  const w = set.weight ?? 0;
  const r = set.reps ?? 0;
  if (w <= 0 || r <= 0) return 0;
  const normalizedW = convertWeight(w, fromUnit, targetUnit, 2);
  return roundTo(normalizedW * r, 2);
}

/**
 * Computes total volume of a workout normalized into `targetUnit`.
 */
export function calculateNormalizedWorkoutVolume(
  workout: Workout,
  targetUnit: WeightUnit = workout.unit || 'kg'
): number {
  const fromUnit = workout.unit || 'kg';
  const total = (workout.exercises || []).reduce((acc, ex) => {
    const exSum = (ex.sets || []).reduce(
      (sAcc, s) => sAcc + calculateSetVolume(s, fromUnit, targetUnit),
      0
    );
    return acc + exSum;
  }, 0);
  return roundTo(total, 1);
}

/**
 * Effective stimulus weight by set type (warm-ups do not count equally toward peak muscle fatigue).
 */
export function getSetStimulusMultiplier(type: WorkoutSet['type']): number {
  switch (type) {
    case 'warmup':
      return 0.35;
    case 'dropset':
      return 1.15;
    case 'failure':
      return 1.2;
    case 'working':
    default:
      return 1.0;
  }
}
