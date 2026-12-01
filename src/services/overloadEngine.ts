import { Workout, WorkoutExercise } from '../types/workout';

export interface ExerciseLastPerformance {
  lastWorkoutDate: string;
  setsSummary: string; // e.g. "5 kg × 15 × 3" or "3 sets: 20, 20, 22 reps"
  lastWeight?: number;
  lastReps?: number;
  lastDuration?: number;
  bestWeight?: number;
  bestReps?: number;
  bestDuration?: number;
}

export interface OverloadSuggestion {
  todayTarget: string; // e.g. "Suggested: 6 kg × 10–12 reps"
  coachTip: string; // e.g. "You're consistently hitting 15 reps. Consider trying 6 kg next session."
  progressTrend: 'improving' | 'stable' | 'declining' | 'new';
  percentageChange?: number;
}

export class OverloadEngine {
  // Find last performance and personal best for an exercise
  getLastPerformance(exerciseId: string, workouts: Workout[] = []): ExerciseLastPerformance | null {
    if (!workouts || !Array.isArray(workouts) || workouts.length === 0 || !exerciseId) return null;

    // Sort descending by date
    const sorted = [...workouts].filter(Boolean).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    let foundEx: WorkoutExercise | null = null;
    let foundDate = '';

    for (const w of sorted) {
      if (!w || !Array.isArray(w.exercises)) continue;
      const match = w.exercises.find(e => e && e.exerciseId === exerciseId);
      if (match && Array.isArray(match.sets) && match.sets.some(s => s && s.completed)) {
        foundEx = match;
        foundDate = w.date;
        break;
      }
    }

    if (!foundEx || !Array.isArray(foundEx.sets)) return null;

    const completedSets = foundEx.sets.filter(s => s && s.completed);
    if (completedSets.length === 0) return null;

    // Build sets summary
    let setsSummary = '';
    const firstSet = completedSets[0];
    const isWeighted = firstSet.weight !== undefined && firstSet.weight > 0;
    const isDuration = firstSet.duration !== undefined && firstSet.duration > 0;

    if (isWeighted) {
      const sameWeight = completedSets.every(s => s.weight === firstSet.weight);
      const sameReps = completedSets.every(s => s.reps === firstSet.reps);
      if (sameWeight && sameReps) {
        setsSummary = `${firstSet.weight} kg × ${firstSet.reps} × ${completedSets.length}`;
      } else {
        setsSummary = completedSets.map(s => `${s.weight}kg × ${s.reps}`).join(' | ');
      }
    } else if (isDuration) {
      setsSummary = completedSets.map(s => `${s.duration}s`).join(', ') + ' hold';
    } else {
      const sameReps = completedSets.every(s => s.reps === firstSet.reps);
      if (sameReps) {
        setsSummary = `${firstSet.reps} reps × ${completedSets.length} sets`;
      } else {
        setsSummary = completedSets.map(s => `${s.reps}`).join(', ') + ' reps';
      }
    }

    // Find best historical records across all workouts
    let bestWeight = 0;
    let bestReps = 0;
    let bestDuration = 0;

    sorted.forEach(w => {
      if (!w || !Array.isArray(w.exercises)) return;
      const ex = w.exercises.find(e => e && e.exerciseId === exerciseId);
      if (ex && Array.isArray(ex.sets)) {
        ex.sets.forEach(s => {
          if (!s || !s.completed) return;
          if (s.weight && s.weight > bestWeight) bestWeight = s.weight;
          if (s.reps && s.reps > bestReps) bestReps = s.reps;
          if (s.duration && s.duration > bestDuration) bestDuration = s.duration;
        });
      }
    });

    return {
      lastWorkoutDate: foundDate,
      setsSummary,
      lastWeight: firstSet.weight,
      lastReps: firstSet.reps,
      lastDuration: firstSet.duration,
      bestWeight: bestWeight > 0 ? bestWeight : undefined,
      bestReps: bestReps > 0 ? bestReps : undefined,
      bestDuration: bestDuration > 0 ? bestDuration : undefined,
    };
  }

  // Generate smart targets and progressive overload coaching suggestions
  getOverloadSuggestion(exerciseId: string, workouts: Workout[]): OverloadSuggestion {
    const lastPerf = this.getLastPerformance(exerciseId, workouts);

    if (!lastPerf) {
      return {
        todayTarget: 'Baseline session: Focus on strict form and finding initial baseline',
        coachTip: 'Perform comfortably with controlled cadence to establish your benchmark.',
        progressTrend: 'new',
      };
    }

    // Weighted exercise logic (e.g., Bicep Curls, Dumbbell Press)
    if (lastPerf.lastWeight && lastPerf.lastWeight > 0 && lastPerf.lastReps) {
      const weight = lastPerf.lastWeight;
      const reps = lastPerf.lastReps;

      if (reps >= 15) {
        const nextWeight = weight + (weight <= 10 ? 1 : 2.5);
        return {
          todayTarget: `Target: Try ${nextWeight} kg for 8–12 reps (or ${weight} kg for 16–17 reps)`,
          coachTip: `You're consistently hitting ${reps} reps at ${weight} kg. Consider trying ${nextWeight} kg next session to stimulate new hypertrophy.`,
          progressTrend: 'improving',
        };
      } else if (reps >= 10) {
        return {
          todayTarget: `Target: ${weight} kg × ${reps + 1}–${reps + 2} reps`,
          coachTip: `Aim for 1–2 more reps per set with ${weight} kg before advancing weight.`,
          progressTrend: 'improving',
        };
      } else {
        return {
          todayTarget: `Target: ${weight} kg × ${reps + 1} reps`,
          coachTip: `Focus on matching or beating last session's rep count with steady tempo.`,
          progressTrend: 'stable',
        };
      }
    }

    // Timed exercise logic (e.g. Plank, Wall Sit)
    if (lastPerf.lastDuration && lastPerf.lastDuration > 0) {
      const dur = lastPerf.lastDuration;
      const nextDur = dur < 60 ? dur + 10 : dur + 15;
      return {
        todayTarget: `Target: ${nextDur} seconds hold`,
        coachTip: `You held for ${dur} seconds previously. Aim for ${nextDur} seconds today (+${nextDur - dur}s).`,
        progressTrend: 'improving',
      };
    }

    // Bodyweight rep logic (e.g. Push-ups, Squats, Pull-ups)
    if (lastPerf.lastReps && lastPerf.lastReps > 0) {
      const reps = lastPerf.lastReps;
      const targetReps = reps >= 20 ? reps + 2 : reps + 1;
      return {
        todayTarget: `Target: ${targetReps} reps per set`,
        coachTip: `You completed ${reps} reps previously. Try reaching ${targetReps} reps today.`,
        progressTrend: 'improving',
      };
    }

    return {
      todayTarget: 'Aim for +1 rep or +5s hold over previous workout',
      coachTip: 'Progressive overload can be achieved via extra reps, added weight, or tighter form.',
      progressTrend: 'stable',
    };
  }

  // Calculate training streak (consecutive weeks or active frequency)
  calculateStreak(workouts: Workout[]): { currentStreak: number; bestStreak: number } {
    if (!workouts || workouts.length === 0) return { currentStreak: 0, bestStreak: 0 };

    const dates = Array.from(new Set(workouts.map(w => w.date))).sort();
    if (dates.length === 0) return { currentStreak: 0, bestStreak: 0 };

    let currentStreak = 0;
    let tempStreak = 0;
    let bestStreak = 0;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Check if user worked out today or yesterday to count active streak
    const lastDate = new Date(dates[dates.length - 1]);
    lastDate.setHours(0, 0, 0, 0);

    const diffDays = Math.round((today.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));

    for (let i = 0; i < dates.length; i++) {
      if (i === 0) {
        tempStreak = 1;
      } else {
        const prev = new Date(dates[i - 1]);
        const curr = new Date(dates[i]);
        const dayDiff = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
        if (dayDiff === 1) {
          tempStreak++;
        } else if (dayDiff > 1) {
          tempStreak = 1;
        }
      }
      if (tempStreak > bestStreak) bestStreak = tempStreak;
    }

    // If last workout was within 1-2 days, active streak is valid
    if (diffDays <= 2) {
      currentStreak = tempStreak;
    } else {
      currentStreak = 0;
    }

    return {
      currentStreak: Math.max(currentStreak, workouts.length > 0 && diffDays <= 1 ? 1 : 0),
      bestStreak: Math.max(bestStreak, 1),
    };
  }

  // Weekly muscle group balance analysis
  analyzeMuscleBalance(workouts: Workout[]): {
    distribution: Record<string, number>;
    mostTrained: string;
    neglected: string[];
    advice: string;
  } {
    const distribution: Record<string, number> = {
      Chest: 0,
      Back: 0,
      Shoulders: 0,
      Biceps: 0,
      Triceps: 0,
      Legs: 0,
      Core: 0,
      Cardio: 0,
    };

    (workouts || []).filter(Boolean).forEach(w => {
      (w.exercises || []).filter(Boolean).forEach(e => {
        const group = e.muscleGroup;
        if (distribution[group] !== undefined && Array.isArray(e.sets)) {
          distribution[group] += e.sets.filter(s => s && s.completed).length;
        }
      });
    });

    const entries = Object.entries(distribution).sort((a, b) => b[1] - a[1]);
    const mostTrained = entries[0]?.[1] > 0 ? entries[0][0] : 'None';
    const neglected = entries.filter(e => e[1] === 0 || e[1] < (entries[0]?.[1] || 1) * 0.3).map(e => e[0]);

    let advice = 'Training volume is balanced across muscle groups.';
    if (distribution['Chest'] > 10 && distribution['Back'] < 5) {
      advice = 'Back training volume is significantly lower than chest volume. Prioritize rows or pull-ups to maintain shoulder posture and joint health.';
    } else if (distribution['Legs'] === 0 && workouts.length >= 3) {
      advice = 'Leg volume is low. Incorporate squats and wall sits to build lower body strength and core stability.';
    } else if (neglected.length > 0 && workouts.length >= 3) {
      advice = `Consider incorporating ${neglected.slice(0, 2).join(' and ')} in your next session for balanced development.`;
    }

    return {
      distribution,
      mostTrained,
      neglected,
      advice,
    };
  }
}

export const overloadEngine = new OverloadEngine();
