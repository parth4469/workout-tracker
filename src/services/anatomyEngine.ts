import {
  Workout,
  AnatomicalMuscle,
  ExerciseAnatomyMapping,
  MuscleActivationLevel,
  WorkoutAnatomySummary,
} from '../types/workout';

export interface MuscleMetadata {
  id: AnatomicalMuscle;
  label: string;
  view: 'front' | 'back';
  latinName: string;
  region: 'upper' | 'lower' | 'core';
}

export const ANATOMICAL_MUSCLES: Record<AnatomicalMuscle, MuscleMetadata> = {
  // Front Body
  chest: { id: 'chest', label: 'Chest', view: 'front', latinName: 'Pectoralis Major', region: 'upper' },
  front_delts: { id: 'front_delts', label: 'Front Delts', view: 'front', latinName: 'Anterior Deltoid', region: 'upper' },
  biceps: { id: 'biceps', label: 'Biceps', view: 'front', latinName: 'Biceps Brachii', region: 'upper' },
  forearms: { id: 'forearms', label: 'Forearms', view: 'front', latinName: 'Brachioradialis', region: 'upper' },
  abs: { id: 'abs', label: 'Core / Abs', view: 'front', latinName: 'Rectus Abdominis', region: 'core' },
  obliques: { id: 'obliques', label: 'Obliques', view: 'front', latinName: 'External Obliques', region: 'core' },
  quads: { id: 'quads', label: 'Quadriceps', view: 'front', latinName: 'Quadriceps Femoris', region: 'lower' },
  calves_front: { id: 'calves_front', label: 'Calves (Tibialis)', view: 'front', latinName: 'Tibialis Anterior', region: 'lower' },

  // Back Body
  traps: { id: 'traps', label: 'Trapezius', view: 'back', latinName: 'Trapezius', region: 'upper' },
  rear_delts: { id: 'rear_delts', label: 'Rear Delts', view: 'back', latinName: 'Posterior Deltoid', region: 'upper' },
  lats: { id: 'lats', label: 'Lats', view: 'back', latinName: 'Latissimus Dorsi', region: 'upper' },
  triceps: { id: 'triceps', label: 'Triceps', view: 'back', latinName: 'Triceps Brachii', region: 'upper' },
  lower_back: { id: 'lower_back', label: 'Lower Back', view: 'back', latinName: 'Erector Spinae', region: 'core' },
  glutes: { id: 'glutes', label: 'Glutes', view: 'back', latinName: 'Gluteus Maximus', region: 'lower' },
  hamstrings: { id: 'hamstrings', label: 'Hamstrings', view: 'back', latinName: 'Biceps Femoris', region: 'lower' },
  calves_back: { id: 'calves_back', label: 'Calves (Gastrocnemius)', view: 'back', latinName: 'Gastrocnemius / Soleus', region: 'lower' },
};

/**
 * Exercise to Muscle Group Anatomical Mapping Dictionary
 */
const EXERCISE_ANATOMY_MAP: Record<string, ExerciseAnatomyMapping> = {
  // Push / Chest
  'normal-push-ups': {
    primaryMuscles: ['chest', 'triceps', 'front_delts'],
    secondaryMuscles: ['abs', 'obliques'],
    movementPattern: 'push',
  },
  'wide-push-ups': {
    primaryMuscles: ['chest', 'front_delts'],
    secondaryMuscles: ['triceps', 'abs'],
    movementPattern: 'push',
  },
  'diamond-push-ups': {
    primaryMuscles: ['triceps', 'chest'],
    secondaryMuscles: ['front_delts', 'abs'],
    movementPattern: 'push',
  },
  'incline-push-ups': {
    primaryMuscles: ['chest', 'front_delts', 'triceps'],
    secondaryMuscles: ['abs'],
    movementPattern: 'push',
  },
  'decline-push-ups': {
    primaryMuscles: ['front_delts', 'chest', 'triceps'],
    secondaryMuscles: ['traps', 'abs'],
    movementPattern: 'push',
  },
  'bench-press': {
    primaryMuscles: ['chest', 'triceps', 'front_delts'],
    secondaryMuscles: ['lats', 'abs'],
    movementPattern: 'push',
  },
  'dumbbell-fly': {
    primaryMuscles: ['chest'],
    secondaryMuscles: ['front_delts', 'biceps'],
    movementPattern: 'isolation',
  },

  // Pull / Back
  'pull-ups': {
    primaryMuscles: ['lats', 'biceps', 'traps'],
    secondaryMuscles: ['rear_delts', 'forearms', 'abs'],
    movementPattern: 'pull',
  },
  'incline-pull-ups': {
    primaryMuscles: ['lats', 'traps', 'rear_delts'],
    secondaryMuscles: ['biceps', 'forearms'],
    movementPattern: 'pull',
  },
  'chin-up': {
    primaryMuscles: ['biceps', 'lats'],
    secondaryMuscles: ['traps', 'forearms', 'abs'],
    movementPattern: 'pull',
  },
  'barbell-row': {
    primaryMuscles: ['lats', 'traps', 'rear_delts'],
    secondaryMuscles: ['biceps', 'lower_back', 'forearms'],
    movementPattern: 'pull',
  },
  'lat-pulldown': {
    primaryMuscles: ['lats', 'traps'],
    secondaryMuscles: ['biceps', 'rear_delts'],
    movementPattern: 'pull',
  },
  'deadlift': {
    primaryMuscles: ['glutes', 'hamstrings', 'lower_back'],
    secondaryMuscles: ['traps', 'lats', 'forearms', 'quads', 'abs'],
    movementPattern: 'hinge',
  },

  // Legs / Lower Body
  'squats': {
    primaryMuscles: ['quads', 'glutes'],
    secondaryMuscles: ['hamstrings', 'calves_front', 'abs'],
    movementPattern: 'squat',
  },
  'wall-sit': {
    primaryMuscles: ['quads', 'glutes'],
    secondaryMuscles: ['calves_front', 'calves_back', 'abs'],
    movementPattern: 'isolation',
  },
  'lunges': {
    primaryMuscles: ['quads', 'glutes'],
    secondaryMuscles: ['hamstrings', 'calves_front', 'calves_back'],
    movementPattern: 'lunge',
  },
  'bulgarian-split-squats': {
    primaryMuscles: ['quads', 'glutes'],
    secondaryMuscles: ['hamstrings', 'calves_back'],
    movementPattern: 'lunge',
  },
  'butterfly-legs': {
    primaryMuscles: ['glutes', 'hamstrings'],
    secondaryMuscles: ['quads', 'abs'],
    movementPattern: 'isolation',
  },
  'calf-raises': {
    primaryMuscles: ['calves_back', 'calves_front'],
    secondaryMuscles: ['quads'],
    movementPattern: 'isolation',
  },
  'leg-press': {
    primaryMuscles: ['quads', 'glutes'],
    secondaryMuscles: ['hamstrings', 'calves_back'],
    movementPattern: 'squat',
  },
  'romanian-deadlift': {
    primaryMuscles: ['hamstrings', 'glutes', 'lower_back'],
    secondaryMuscles: ['traps', 'forearms'],
    movementPattern: 'hinge',
  },

  // Arms / Biceps & Triceps
  'bicep-curls': {
    primaryMuscles: ['biceps'],
    secondaryMuscles: ['forearms'],
    movementPattern: 'isolation',
  },
  'hammer-curl': {
    primaryMuscles: ['biceps', 'forearms'],
    secondaryMuscles: [],
    movementPattern: 'isolation',
  },
  'concentration-curl': {
    primaryMuscles: ['biceps'],
    secondaryMuscles: ['forearms'],
    movementPattern: 'isolation',
  },
  'tricep-dips': {
    primaryMuscles: ['triceps'],
    secondaryMuscles: ['chest', 'front_delts'],
    movementPattern: 'push',
  },
  'skull-crushers': {
    primaryMuscles: ['triceps'],
    secondaryMuscles: ['forearms'],
    movementPattern: 'isolation',
  },

  // Shoulders
  'shoulder-movement': {
    primaryMuscles: ['front_delts', 'rear_delts', 'traps'],
    secondaryMuscles: ['triceps', 'abs'],
    movementPattern: 'push',
  },
  'shoulder-press': {
    primaryMuscles: ['front_delts', 'traps'],
    secondaryMuscles: ['triceps', 'abs'],
    movementPattern: 'push',
  },
  'lateral-raise': {
    primaryMuscles: ['front_delts', 'traps'],
    secondaryMuscles: ['rear_delts'],
    movementPattern: 'isolation',
  },

  // Core / Abs
  'normal-plank': {
    primaryMuscles: ['abs', 'obliques'],
    secondaryMuscles: ['front_delts', 'lower_back', 'glutes'],
    movementPattern: 'isolation',
  },
  'left-side-plank': {
    primaryMuscles: ['obliques', 'abs'],
    secondaryMuscles: ['glutes', 'front_delts'],
    movementPattern: 'isolation',
  },
  'right-side-plank': {
    primaryMuscles: ['obliques', 'abs'],
    secondaryMuscles: ['glutes', 'front_delts'],
    movementPattern: 'isolation',
  },
  'push-up-plank': {
    primaryMuscles: ['abs', 'front_delts'],
    secondaryMuscles: ['chest', 'triceps', 'obliques'],
    movementPattern: 'isolation',
  },
  'abdominal-crunches': {
    primaryMuscles: ['abs'],
    secondaryMuscles: ['obliques'],
    movementPattern: 'isolation',
  },
  'ankle-touches': {
    primaryMuscles: ['obliques', 'abs'],
    secondaryMuscles: [],
    movementPattern: 'isolation',
  },
  'leg-raises': {
    primaryMuscles: ['abs'],
    secondaryMuscles: ['quads', 'obliques'],
    movementPattern: 'isolation',
  },
  'russian-twists': {
    primaryMuscles: ['obliques', 'abs'],
    secondaryMuscles: ['lower_back'],
    movementPattern: 'isolation',
  },

  // Cardio
  'jumping-jacks': {
    primaryMuscles: ['calves_back', 'calves_front', 'quads'],
    secondaryMuscles: ['front_delts', 'glutes'],
    movementPattern: 'cardio',
  },
  'jump-rope': {
    primaryMuscles: ['calves_back', 'calves_front'],
    secondaryMuscles: ['quads', 'forearms', 'abs'],
    movementPattern: 'cardio',
  },
  'running': {
    primaryMuscles: ['quads', 'hamstrings', 'calves_back'],
    secondaryMuscles: ['glutes', 'abs'],
    movementPattern: 'cardio',
  },
  'walking': {
    primaryMuscles: ['calves_back', 'quads'],
    secondaryMuscles: ['hamstrings', 'glutes'],
    movementPattern: 'cardio',
  },
  'cycling': {
    primaryMuscles: ['quads', 'glutes'],
    secondaryMuscles: ['calves_back', 'hamstrings'],
    movementPattern: 'cardio',
  },
};

export class AnatomyEngine {
  /**
   * Resolve an exercise ID or name to its anatomical primary and secondary muscles
   */
  getExerciseAnatomy(
    exerciseId?: string,
    exerciseName?: string,
    muscleGroup?: string
  ): ExerciseAnatomyMapping {
    const idKey = (exerciseId || '').toLowerCase().trim();
    if (idKey && EXERCISE_ANATOMY_MAP[idKey]) {
      return EXERCISE_ANATOMY_MAP[idKey];
    }

    // Try name matching
    const nameKey = (exerciseName || '').toLowerCase();
    for (const [key, mapping] of Object.entries(EXERCISE_ANATOMY_MAP)) {
      if (nameKey.includes(key.replace(/-/g, ' '))) {
        return mapping;
      }
    }

    // Keyword heuristics
    if (nameKey.includes('push') || nameKey.includes('press') || nameKey.includes('chest')) {
      return { primaryMuscles: ['chest', 'triceps', 'front_delts'], secondaryMuscles: ['abs'], movementPattern: 'push' };
    }
    if (nameKey.includes('pull') || nameKey.includes('row') || nameKey.includes('lat')) {
      return { primaryMuscles: ['lats', 'traps'], secondaryMuscles: ['biceps', 'rear_delts'], movementPattern: 'pull' };
    }
    if (nameKey.includes('squat') || nameKey.includes('leg') || nameKey.includes('lunge')) {
      return { primaryMuscles: ['quads', 'glutes'], secondaryMuscles: ['hamstrings', 'calves_back'], movementPattern: 'squat' };
    }
    if (nameKey.includes('curl') || nameKey.includes('bicep')) {
      return { primaryMuscles: ['biceps'], secondaryMuscles: ['forearms'], movementPattern: 'isolation' };
    }
    if (nameKey.includes('tricep') || nameKey.includes('dip')) {
      return { primaryMuscles: ['triceps'], secondaryMuscles: ['chest', 'front_delts'], movementPattern: 'push' };
    }
    if (nameKey.includes('plank') || nameKey.includes('crunch') || nameKey.includes('abs') || nameKey.includes('core')) {
      return { primaryMuscles: ['abs', 'obliques'], secondaryMuscles: ['lower_back'], movementPattern: 'isolation' };
    }
    if (nameKey.includes('shoulder') || nameKey.includes('delt') || nameKey.includes('raise')) {
      return { primaryMuscles: ['front_delts', 'rear_delts', 'traps'], secondaryMuscles: ['triceps'], movementPattern: 'push' };
    }
    if (nameKey.includes('deadlift') || nameKey.includes('rdl')) {
      return { primaryMuscles: ['hamstrings', 'glutes', 'lower_back'], secondaryMuscles: ['traps', 'lats'], movementPattern: 'hinge' };
    }
    if (nameKey.includes('run') || nameKey.includes('jump') || nameKey.includes('walk') || nameKey.includes('cardio')) {
      return { primaryMuscles: ['quads', 'calves_front', 'calves_back'], secondaryMuscles: ['glutes'], movementPattern: 'cardio' };
    }

    // Fallback to Category / MuscleGroup
    const group = (muscleGroup || '').toLowerCase();
    switch (group) {
      case 'chest':
        return { primaryMuscles: ['chest', 'triceps', 'front_delts'], secondaryMuscles: ['abs'], movementPattern: 'push' };
      case 'back':
        return { primaryMuscles: ['lats', 'traps'], secondaryMuscles: ['biceps', 'rear_delts'], movementPattern: 'pull' };
      case 'shoulders':
        return { primaryMuscles: ['front_delts', 'rear_delts', 'traps'], secondaryMuscles: ['triceps'], movementPattern: 'push' };
      case 'biceps':
      case 'arms':
        return { primaryMuscles: ['biceps'], secondaryMuscles: ['forearms'], movementPattern: 'isolation' };
      case 'triceps':
        return { primaryMuscles: ['triceps'], secondaryMuscles: ['chest', 'front_delts'], movementPattern: 'push' };
      case 'legs':
        return { primaryMuscles: ['quads', 'glutes'], secondaryMuscles: ['hamstrings', 'calves_back'], movementPattern: 'squat' };
      case 'core':
        return { primaryMuscles: ['abs', 'obliques'], secondaryMuscles: ['lower_back'], movementPattern: 'isolation' };
      case 'cardio':
        return { primaryMuscles: ['quads', 'calves_front', 'calves_back'], secondaryMuscles: ['glutes'], movementPattern: 'cardio' };
      default:
        return { primaryMuscles: ['chest', 'lats', 'quads'], secondaryMuscles: ['abs', 'glutes'], movementPattern: 'push' };
    }
  }

  /**
   * Calculate full anatomy activation summary for a completed workout
   */
  calculateWorkoutAnatomy(workout?: Workout | null, athleteWeightKg = 70): WorkoutAnatomySummary {
    const rawScores: Record<AnatomicalMuscle, number> = {
      chest: 0, front_delts: 0, biceps: 0, forearms: 0,
      abs: 0, obliques: 0, quads: 0, calves_front: 0,
      traps: 0, rear_delts: 0, lats: 0, triceps: 0,
      lower_back: 0, glutes: 0, hamstrings: 0, calves_back: 0,
    };

    const setsCountMap: Record<AnatomicalMuscle, number> = {
      chest: 0, front_delts: 0, biceps: 0, forearms: 0,
      abs: 0, obliques: 0, quads: 0, calves_front: 0,
      traps: 0, rear_delts: 0, lats: 0, triceps: 0,
      lower_back: 0, glutes: 0, hamstrings: 0, calves_back: 0,
    };

    const primaryMusclesSet = new Set<AnatomicalMuscle>();
    const secondaryMusclesSet = new Set<AnatomicalMuscle>();

    // Iterate through exercises and sets
    (workout?.exercises || []).filter(Boolean).forEach(ex => {
      const mapping = this.getExerciseAnatomy(ex.exerciseId, ex.exerciseName, ex.muscleGroup);
      const safeSets = Array.isArray(ex.sets) ? ex.sets : [];
      const completedSets = safeSets.filter(s => s && s.completed).length || safeSets.length || 1;

      mapping.primaryMuscles.forEach(m => {
        primaryMusclesSet.add(m);
        rawScores[m] += completedSets * 1.0;
        setsCountMap[m] += completedSets;
      });

      mapping.secondaryMuscles.forEach(m => {
        secondaryMusclesSet.add(m);
        rawScores[m] += completedSets * 0.45;
        setsCountMap[m] += Math.ceil(completedSets * 0.5);
      });
    });

    // Find maximum score for normalization
    const maxScore = Math.max(...Object.values(rawScores), 1);

    const activationMap = {} as Record<AnatomicalMuscle, MuscleActivationLevel>;
    const topMusclesList: MuscleActivationLevel[] = [];

    let frontCount = 0;
    let backCount = 0;

    (Object.keys(ANATOMICAL_MUSCLES) as AnatomicalMuscle[]).forEach(muscleKey => {
      const meta = ANATOMICAL_MUSCLES[muscleKey];
      const raw = rawScores[muscleKey];
      const normalized = Math.round((raw / maxScore) * 100);
      const isPrimary = primaryMusclesSet.has(muscleKey);

      let level: 'high' | 'medium' | 'low' = 'low';
      if (normalized >= 60) level = 'high';
      else if (normalized >= 25) level = 'medium';

      const activation: MuscleActivationLevel = {
        muscle: muscleKey,
        label: meta.label,
        view: meta.view,
        level,
        score: normalized,
        setsCount: setsCountMap[muscleKey],
        isPrimary,
      };

      activationMap[muscleKey] = activation;

      if (normalized > 0) {
        topMusclesList.push(activation);
        if (meta.view === 'front') frontCount++;
        else backCount++;
      }
    });

    // Sort top muscles by activation score descending
    topMusclesList.sort((a, b) => b.score - a.score);

    // Calculate scientifically grounded estimated calories
    const durationMin = Math.max(1, Math.round(((workout?.duration || 0)) / 60));
    const volumeFactor = (workout?.totalVolume || 0) * 0.042;
    const basalExerciseBurn = durationMin * 5.2 * (athleteWeightKg / 70);
    const estimatedCalories = Math.round(basalExerciseBurn + volumeFactor);

    // Generate intelligent factual session insight
    const top3 = topMusclesList.slice(0, 3).map(m => m.label);
    let sessionInsight = '';
    if (top3.length > 0) {
      const topName = top3.join(' • ');
      sessionInsight = `Primary stimulus delivered to ${topName}. Targeted high-density muscular overload with structured compound tension.`;
    } else {
      sessionInsight = 'Consistent foundational session completed. Progressive mechanical load recorded across targeted groups.';
    }

    return {
      primaryMuscles: Array.from(primaryMusclesSet),
      secondaryMuscles: Array.from(secondaryMusclesSet).filter(m => !primaryMusclesSet.has(m)),
      activationMap,
      topMuscles: topMusclesList,
      frontActivationCount: frontCount,
      backActivationCount: backCount,
      totalVolume: workout?.totalVolume || 0,
      estimatedCalories,
      sessionInsight,
    };
  }
}

export const anatomyEngine = new AnatomyEngine();
