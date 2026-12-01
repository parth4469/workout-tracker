import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Play,
  Pause,
  Plus,
  Trash2,
  Clock,
  Dumbbell,
  Award,
  Check,
  FileText,
  Save,
  X,
  Sparkles,
  Layers,
  Search,
  ChevronRight,
  AlertCircle,
  Activity,
  Footprints,
  Timer,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  Workout,
  WorkoutExercise,
  WorkoutSet,
  Exercise,
  UserSettings,
  ActiveWorkoutState,
  WorkoutTemplate,
} from '../types/workout';
import { formatSecondsToTime, getTodayDateString } from '../utils/formatters';
import { storageService } from '../services/storageService';
import { overloadEngine } from '../services/overloadEngine';
import { prEngine } from '../services/prEngine';
import { pdfReportService } from '../services/pdfReportService';
import { soundService } from '../services/soundService';
import { StopwatchTimer } from '../components/StopwatchTimer';
import { RestTimerOverlay } from '../components/RestTimerOverlay';
import { Button, Badge, Modal, Input } from '../components/ui';
import { ExerciseIcon } from '../components/ExerciseIcon';
import { BodyAnatomy } from '../components/BodyAnatomy';
import { anatomyEngine, ANATOMICAL_MUSCLES } from '../services/anatomyEngine';

interface ActiveWorkoutPageProps {
  settings: UserSettings;
  exercises: Exercise[];
  allWorkouts: Workout[];
  templates?: WorkoutTemplate[];
  initialTemplateId?: string;
  initialWorkoutName?: string;
  onFinishWorkout: (workout: Workout) => void;
  onCancelWorkout: () => void;
}

export const ActiveWorkoutPage: React.FC<ActiveWorkoutPageProps> = ({
  settings,
  exercises,
  allWorkouts,
  templates = [],
  initialTemplateId,
  initialWorkoutName,
  onFinishWorkout,
  onCancelWorkout,
}) => {
  const unit = settings.preferredUnit || 'kg';

  // Workout state initialized from local cache or fresh session
  const [workout, setWorkout] = useState<Workout>(() => {
    const cached = storageService.getActiveWorkout();
    if (cached && cached.workout) {
      return cached.workout;
    }
    const today = getTodayDateString();
    const nowIso = new Date().toISOString();
    return {
      id: `workout-${Date.now()}`,
      name: initialWorkoutName || 'Training Session',
      date: today,
      startTime: nowIso,
      duration: 0,
      exercises: [],
      totalSets: 0,
      totalReps: 0,
      totalVolume: 0,
      cardioDuration: 0,
      coreDuration: 0,
    };
  });

  const [currentExerciseIndex, setCurrentExerciseIndex] = useState<number>(() => {
    const cached = storageService.getActiveWorkout();
    return cached ? cached.currentExerciseIndex || 0 : 0;
  });

  const [isPaused, setIsPaused] = useState<boolean>(() => {
    const cached = storageService.getActiveWorkout();
    return cached ? cached.isPaused : false;
  });

  // Floating Rest Timer
  const [restTimerSeconds, setRestTimerSeconds] = useState<number | null>(null);

  // Modals state
  const [isAddExerciseModalOpen, setIsAddExerciseModalOpen] = useState(false);
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [isFinishModalOpen, setIsFinishModalOpen] = useState(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [searchExerciseQuery, setSearchExerciseQuery] = useState('');
  const [selectedMuscleFilter, setSelectedMuscleFilter] = useState('All');

  // Bio-feedback Form State
  const [rpe, setRpe] = useState<number>(7);
  const [energy, setEnergy] = useState<number>(8);
  const [mood, setMood] = useState<number>(8);
  const [soreness, setSoreness] = useState<number>(2);
  const [workoutNotes, setWorkoutNotes] = useState<string>('');

  // Refs for tracking timer without race conditions
  const workoutRef = useRef(workout);
  workoutRef.current = workout;
  const isPausedRef = useRef(isPaused);
  isPausedRef.current = isPaused;

  // Pre-load from template if requested on fresh workout
  useEffect(() => {
    if (initialTemplateId && workout.exercises.length === 0) {
      const tmpl = templates.find(t => t.id === initialTemplateId);
      if (tmpl) {
        handleLoadTemplate(tmpl);
      }
    }
  }, [initialTemplateId, templates]);

  const currentExerciseIndexRef = useRef(currentExerciseIndex);
  currentExerciseIndexRef.current = currentExerciseIndex;

  // Main Live Workout Clock Tick (Lightweight, decoupled from index changes)
  useEffect(() => {
    let tickCounter = 0;
    const interval = setInterval(() => {
      if (!isPausedRef.current) {
        setWorkout(prev => {
          const newDur = (prev.duration || 0) + 1;
          const updated = { ...prev, duration: newDur };
          tickCounter++;

          // Throttle disk serialization to every 5 seconds to prevent event-loop starvation
          if (tickCounter % 5 === 0) {
            const activeState: ActiveWorkoutState = {
              workout: updated,
              currentExerciseIndex: currentExerciseIndexRef.current,
              isPaused: false,
              pausedDuration: 0,
            };
            storageService.saveActiveWorkout(activeState);
          }
          return updated;
        });
      }
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Recalculate Totals only when exercises actually change and totals differ
  useEffect(() => {
    let setsCount = 0;
    let repsCount = 0;
    let volumeSum = 0;
    let cardioSec = 0;
    let coreSec = 0;

    (workout.exercises || []).forEach(ex => {
      (ex.sets || []).forEach(s => {
        if (s.completed) {
          setsCount++;
          if (s.reps) repsCount += s.reps;
          if (s.weight && s.reps) volumeSum += s.weight * s.reps;
          if (ex.muscleGroup === 'Cardio' && s.duration) cardioSec += s.duration;
          if (ex.muscleGroup === 'Core' && s.duration) coreSec += s.duration;
        }
      });
    });

    setWorkout(prev => {
      if (
        prev.totalSets === setsCount &&
        prev.totalReps === repsCount &&
        prev.totalVolume === volumeSum &&
        prev.cardioDuration === cardioSec &&
        prev.coreDuration === coreSec
      ) {
        return prev;
      }
      return {
        ...prev,
        totalSets: setsCount,
        totalReps: repsCount,
        totalVolume: volumeSum,
        cardioDuration: cardioSec,
        coreDuration: coreSec,
      };
    });
  }, [workout.exercises]);

  // Load from template helper
  const handleLoadTemplate = (template: WorkoutTemplate) => {
    const templateExercises: WorkoutExercise[] = template.exercises.map((te, idx) => {
      const baseEx = exercises.find(e => e.id === te.exerciseId);
      const requiresWeight = baseEx ? baseEx.requiresWeight : true;
      const requiresReps = baseEx ? baseEx.requiresReps : true;
      const requiresDuration = baseEx ? baseEx.requiresDuration : false;
      const hasTimer = baseEx ? baseEx.hasTimer : false;

      const sets: WorkoutSet[] = [];
      const numSets = te.targetSets || 3;
      for (let s = 1; s <= numSets; s++) {
        sets.push({
          id: `set-${Date.now()}-${idx}-${s}`,
          setNumber: s,
          weight: te.targetWeight || 0,
          reps: te.targetReps || 12,
          duration: te.targetDuration || 60,
          completed: false,
          restDuration: te.restTime || settings.defaultRestTime || 60,
        });
      }

      return {
        id: `we-${Date.now()}-${idx}`,
        exerciseId: te.exerciseId,
        exerciseName: te.exerciseName,
        muscleGroup: te.muscleGroup,
        trackingMethod: baseEx?.trackingMethod || 'weight_reps',
        requiresWeight,
        requiresReps,
        requiresDuration,
        hasTimer,
        sets,
        notes: '',
      };
    });

    setWorkout(prev => ({
      ...prev,
      name: template.name,
      exercises: templateExercises,
    }));
    setCurrentExerciseIndex(0);
    setIsTemplateModalOpen(false);
  };

  const handleAddExerciseToWorkout = (exercise: Exercise) => {
    const lastPerf = overloadEngine.getLastPerformance(exercise.id, allWorkouts);

    const defaultSet: WorkoutSet = {
      id: `set-${Date.now()}-1`,
      setNumber: 1,
      weight: exercise.requiresWeight
        ? lastPerf?.lastWeight !== undefined
          ? lastPerf.lastWeight
          : 0
        : undefined,
      reps: exercise.requiresReps
        ? lastPerf?.lastReps !== undefined
          ? lastPerf.lastReps
          : 12
        : undefined,
      duration: exercise.requiresDuration
        ? lastPerf?.lastDuration !== undefined
          ? lastPerf.lastDuration
          : 60
        : undefined,
      completed: false,
    };

    const newWorkoutExercise: WorkoutExercise = {
      id: `we-${Date.now()}-${exercise.id}`,
      exerciseId: exercise.id,
      exerciseName: exercise.name,
      muscleGroup: exercise.muscleGroup,
      trackingMethod: exercise.trackingMethod,
      requiresWeight: exercise.requiresWeight,
      requiresReps: exercise.requiresReps,
      requiresDuration: exercise.requiresDuration,
      hasTimer: exercise.hasTimer,
      sets: [defaultSet],
      notes: '',
    };

    setWorkout(prev => ({
      ...prev,
      exercises: [...prev.exercises, newWorkoutExercise],
    }));

    setCurrentExerciseIndex(workout.exercises.length);
    setIsAddExerciseModalOpen(false);
    setSearchExerciseQuery('');
  };

  const handleAddSet = (exerciseIndex: number) => {
    setWorkout(prev => {
      const targetEx = prev.exercises[exerciseIndex];
      if (!targetEx) return prev;

      const lastSet = targetEx.sets[targetEx.sets.length - 1];
      const newSet: WorkoutSet = {
        id: `set-${Date.now()}-${targetEx.sets.length + 1}`,
        setNumber: targetEx.sets.length + 1,
        weight: lastSet ? lastSet.weight : 0,
        reps: lastSet ? lastSet.reps : 10,
        duration: lastSet ? lastSet.duration : 60,
        completed: false,
      };

      const updatedExercises = [...prev.exercises];
      updatedExercises[exerciseIndex] = {
        ...targetEx,
        sets: [...targetEx.sets, newSet],
      };

      return {
        ...prev,
        exercises: updatedExercises,
      };
    });
  };

  const handleRemoveSet = (exerciseIndex: number, setIndex: number) => {
    setWorkout(prev => {
      const targetEx = prev.exercises[exerciseIndex];
      if (!targetEx || targetEx.sets.length <= 1) return prev;

      const updatedSets = targetEx.sets
        .filter((_, idx) => idx !== setIndex)
        .map((s, idx) => ({ ...s, setNumber: idx + 1 }));

      const updatedExercises = [...prev.exercises];
      updatedExercises[exerciseIndex] = {
        ...targetEx,
        sets: updatedSets,
      };

      return {
        ...prev,
        exercises: updatedExercises,
      };
    });
  };

  const handleUpdateSet = (
    exerciseIndex: number,
    setIndex: number,
    field: keyof WorkoutSet,
    value: unknown
  ) => {
    setWorkout(prev => {
      const updatedExercises = [...prev.exercises];
      const targetEx = updatedExercises[exerciseIndex];
      if (!targetEx) return prev;

      const updatedSets = [...targetEx.sets];
      updatedSets[setIndex] = {
        ...updatedSets[setIndex],
        [field]: value,
      };

      updatedExercises[exerciseIndex] = {
        ...targetEx,
        sets: updatedSets,
      };

      return {
        ...prev,
        exercises: updatedExercises,
      };
    });
  };

  const handleToggleCompleteSet = (exerciseIndex: number, setIndex: number) => {
    const targetEx = workout.exercises[exerciseIndex];
    if (!targetEx) return;
    const targetSet = targetEx.sets[setIndex];
    if (!targetSet) return;

    const newCompleted = !targetSet.completed;

    if (newCompleted && settings.soundEnabled) {
      soundService.playCompletionChime();
    }

    handleUpdateSet(exerciseIndex, setIndex, 'completed', newCompleted);

    // If set was just marked complete, trigger rest timer
    if (newCompleted) {
      const restDuration = targetSet.restDuration || settings.defaultRestTime || 60;
      setRestTimerSeconds(restDuration);
    }
  };

  const handleRemoveExercise = (index: number) => {
    if (confirm('Are you sure you want to remove this exercise from this session?')) {
      setWorkout(prev => {
        const filtered = prev.exercises.filter((_, idx) => idx !== index);
        return {
          ...prev,
          exercises: filtered,
        };
      });
      setCurrentExerciseIndex(prev => Math.max(0, prev - 1));
    }
  };

  // Finish Workout
  const handleOpenFinishModal = () => {
    if (workout.exercises.length === 0) {
      alert('Please add at least one exercise before finishing your workout.');
      return;
    }
    setIsPaused(true);
    setIsFinishModalOpen(true);
  };

  const handleSaveAndComplete = () => {
    const highlights = prEngine.getWorkoutHighlights(workout, allWorkouts);

    const completedWorkout: Workout = {
      ...workout,
      endTime: new Date().toISOString(),
      rpe,
      energy,
      mood,
      soreness,
      notes: workoutNotes,
      highlights,
    };

    storageService.saveWorkout(completedWorkout);
    storageService.saveActiveWorkout(null);
    const updatedPrs = prEngine.calculateAllPRs([...allWorkouts, completedWorkout]);
    storageService.savePersonalRecords(updatedPrs);

    const matchingPlan = storageService.getPlannedWorkouts().find(p => p.date === workout.date && p.status === 'planned');
    if (matchingPlan) {
      storageService.savePlannedWorkout({
        ...matchingPlan,
        status: 'completed',
        completedWorkoutId: completedWorkout.id,
      });
    }

    onFinishWorkout(completedWorkout);
  };

  const handleSaveAndGeneratePdf = () => {
    const highlights = prEngine.getWorkoutHighlights(workout, allWorkouts);

    const completedWorkout: Workout = {
      ...workout,
      endTime: new Date().toISOString(),
      rpe,
      energy,
      mood,
      soreness,
      notes: workoutNotes,
      highlights,
    };

    storageService.saveWorkout(completedWorkout);
    storageService.saveActiveWorkout(null);
    const updatedPrs = prEngine.calculateAllPRs([...allWorkouts, completedWorkout]);
    storageService.savePersonalRecords(updatedPrs);

    const matchingPlan = storageService.getPlannedWorkouts().find(p => p.date === workout.date && p.status === 'planned');
    if (matchingPlan) {
      storageService.savePlannedWorkout({
        ...matchingPlan,
        status: 'completed',
        completedWorkoutId: completedWorkout.id,
      });
    }

    pdfReportService.generateSingleWorkoutPdf(completedWorkout, settings);
    onFinishWorkout(completedWorkout);
  };

  const safeExerciseList = workout?.exercises || [];
  const safeExerciseIndex = Math.min(Math.max(0, currentExerciseIndex), Math.max(0, safeExerciseList.length - 1));
  const activeExercise = safeExerciseList[safeExerciseIndex] || null;

  const filteredModalExercises = useMemo(() => {
    return (exercises || []).filter(e => {
      const matchesCategory =
        selectedMuscleFilter === 'All' || e.muscleGroup === selectedMuscleFilter;
      const matchesSearch =
        (e.name || '').toLowerCase().includes(searchExerciseQuery.toLowerCase()) ||
        (e.equipment || '').toLowerCase().includes(searchExerciseQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [exercises, selectedMuscleFilter, searchExerciseQuery]);

  const activeExerciseAnatomy = useMemo(() => {
    if (!activeExercise) return null;
    return anatomyEngine.getExerciseAnatomy(
      activeExercise.exerciseId,
      activeExercise.exerciseName,
      activeExercise.muscleGroup
    );
  }, [activeExercise?.exerciseId, activeExercise?.exerciseName, activeExercise?.muscleGroup]);

  const activeExerciseLastPerf = useMemo(() => {
    if (!activeExercise) return null;
    return overloadEngine.getLastPerformance(activeExercise.exerciseId, allWorkouts);
  }, [activeExercise?.exerciseId, allWorkouts]);

  const activeExerciseOverload = useMemo(() => {
    if (!activeExercise) return null;
    return overloadEngine.getOverloadSuggestion(activeExercise.exerciseId, allWorkouts);
  }, [activeExercise?.exerciseId, allWorkouts]);

  const finishAnatomy = useMemo(() => {
    if (!isFinishModalOpen) return null;
    return anatomyEngine.calculateWorkoutAnatomy(workout, settings.weight || 70);
  }, [isFinishModalOpen, workout, settings.weight]);

  const finishHighlights = useMemo(() => {
    if (!isFinishModalOpen) return null;
    return prEngine.getWorkoutHighlights(workout, allWorkouts);
  }, [isFinishModalOpen, workout, allWorkouts]);

  return (
    <div className="workout-page max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-7">
      {/* Rest Timer Floating Overlay */}
      {restTimerSeconds !== null && (
        <RestTimerOverlay
          initialDuration={restTimerSeconds}
          onDismiss={() => setRestTimerSeconds(null)}
          soundEnabled={settings.soundEnabled}
        />
      )}

      {/* 1. Top Workout Toolbar (Session Title, Clock, Actions) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-neutral-800 bg-[#0c0c0e]">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-neutral-700 bg-gradient-to-br from-neutral-800 to-neutral-950 text-neutral-100" aria-hidden="true">
            <Dumbbell className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <input
              type="text"
              value={workout.name}
              onChange={e => setWorkout(prev => ({ ...prev, name: e.target.value }))}
              className="w-full text-lg sm:text-xl font-semibold bg-transparent text-white border-b border-transparent hover:border-neutral-800 focus:border-neutral-500 focus:outline-none transition-colors"
              placeholder="Session Name"
            />
            <div className="text-[11px] font-mono text-neutral-500 uppercase tracking-wider mt-0.5">
              {safeExerciseList.length} Exercises • {workout.totalSets || 0} Sets Done • {(workout.totalVolume || 0).toLocaleString()} {unit}
            </div>
          </div>
        </div>

        {/* Live Clock & Action Controls */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div className="font-mono text-2xl sm:text-3xl font-semibold tracking-tight text-white tabular-nums flex items-center gap-2 mr-1">
            <span
              className={`w-2 h-2 rounded-full ${
                isPaused ? 'bg-amber-400' : 'bg-emerald-400 animate-pulse'
              }`}
            />
            <span>{formatSecondsToTime(workout.duration)}</span>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsPaused(!isPaused)}
            title={isPaused ? 'Resume Session' : 'Pause Session'}
            className="text-neutral-400 hover:text-white"
          >
            {isPaused ? <Play className="w-3.5 h-3.5 fill-current" /> : <Pause className="w-3.5 h-3.5" />}
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsCancelModalOpen(true)}
            title="Cancel Workout"
            className="text-neutral-500 hover:text-rose-400"
          >
            Cancel
          </Button>

          <Button
            variant="primary"
            size="sm"
            icon={<Check className="w-4 h-4 text-black" />}
            onClick={handleOpenFinishModal}
          >
            Finish
          </Button>
        </div>
      </div>

      {/* 2. Exercise Segmented Navigation Ribbon */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
        {workout.exercises.map((ex, idx) => {
          const isCurrent = idx === currentExerciseIndex;
          const completedCount = ex.sets.filter(s => s.completed).length;
          const isAllCompleted = completedCount === ex.sets.length && ex.sets.length > 0;

          return (
            <button
              key={ex.id}
              onClick={() => setCurrentExerciseIndex(idx)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-mono transition-colors whitespace-nowrap cursor-pointer border ${
                isCurrent
                  ? 'bg-neutral-900 text-white border-neutral-600 font-semibold'
                  : 'bg-neutral-950/60 text-neutral-400 border-neutral-900 hover:border-neutral-800 hover:text-neutral-200'
              }`}
            >
              <ExerciseIcon
                exerciseId={ex.exerciseId}
                exerciseName={ex.exerciseName}
                muscleGroup={ex.muscleGroup}
                className="w-3.5 h-3.5 shrink-0 opacity-80"
              />
              {isAllCompleted ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <span className="w-1.5 h-1.5 rounded-full bg-neutral-600" />
              )}
              <span>{ex.exerciseName}</span>
              <span className="opacity-50 text-[10px]">
                ({completedCount}/{ex.sets.length})
              </span>
            </button>
          );
        })}

        <Button
          variant="secondary"
          size="xs"
          icon={<Plus className="w-3 h-3" />}
          onClick={() => setIsAddExerciseModalOpen(true)}
        >
          Add Exercise
        </Button>

        <Button
          variant="ghost"
          size="xs"
          icon={<Layers className="w-3 h-3" />}
          onClick={() => setIsTemplateModalOpen(true)}
        >
          Load Template
        </Button>
      </div>

      {/* 3. Active Exercise Training Area */}
      {activeExercise ? (
        <div className="p-6 sm:p-7 rounded-2xl border border-neutral-800 bg-[#0c0c0e] space-y-6">
          {/* Exercise Header */}
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-neutral-900">
            <div className="flex min-w-0 items-start gap-3">
              <div className="mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-neutral-800 bg-neutral-950 text-neutral-200 shadow-sm" aria-hidden="true">
                <ExerciseIcon
                  exerciseId={activeExercise.exerciseId}
                  exerciseName={activeExercise.exerciseName}
                  muscleGroup={activeExercise.muscleGroup}
                  className="h-5 w-5"
                />
              </div>
              <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Badge variant="default">{activeExercise.muscleGroup}</Badge>
                <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-500">
                  {activeExercise.trackingMethod.replace('_', ' ')}
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white mt-1">
                {activeExercise.exerciseName}
              </h2>
              {activeExerciseAnatomy && (
                <div className="flex flex-wrap items-center gap-1.5 mt-2 text-[10px] font-mono tracking-wider uppercase">
                  <span className="text-emerald-400 font-semibold flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    Target:
                  </span>
                  {activeExerciseAnatomy.primaryMuscles.map(m => (
                    <span key={m} className="px-1.5 py-0.5 rounded bg-neutral-900 border border-neutral-800 text-neutral-200">
                      {ANATOMICAL_MUSCLES[m]?.label || m}
                    </span>
                  ))}
                  {activeExerciseAnatomy.secondaryMuscles.length > 0 && (
                    <>
                      <span className="text-neutral-500 ml-1">Sec:</span>
                      {activeExerciseAnatomy.secondaryMuscles.slice(0, 3).map(m => (
                        <span key={m} className="px-1.5 py-0.5 rounded bg-neutral-950 text-neutral-400 border border-neutral-900">
                          {ANATOMICAL_MUSCLES[m]?.label || m}
                        </span>
                      ))}
                    </>
                  )}
                </div>
              )}
              </div>
            </div>

            <Button
              variant="ghost"
              size="xs"
              className="text-neutral-500 hover:text-rose-400"
              icon={<Trash2 className="w-3.5 h-3.5" />}
              onClick={() => handleRemoveExercise(currentExerciseIndex)}
              title="Remove exercise"
            >
              Remove
            </Button>
          </div>

          {/* Progressive Overload Coach Target */}
          {activeExerciseOverload && (
            <div className="p-4 rounded-xl border border-neutral-900 bg-neutral-950/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-mono">
              <div>
                <div className="text-[10px] uppercase tracking-widest text-neutral-500">
                  Previous Session Baseline
                </div>
                <div className="text-sm font-medium text-neutral-200 mt-0.5">
                  {activeExerciseLastPerf ? activeExerciseLastPerf.setsSummary : 'First time recording this movement'}
                </div>
              </div>

              <div className="sm:text-right">
                <div className="text-[10px] uppercase tracking-widest text-neutral-400 flex items-center sm:justify-end gap-1">
                  <Sparkles className="w-3 h-3 text-neutral-300" />
                  <span>Overload Recommendation</span>
                </div>
                <div className="text-sm font-semibold text-white mt-0.5">
                  {activeExerciseOverload.todayTarget}
                </div>
                <div className="text-[11px] text-neutral-500">{activeExerciseOverload.coachTip}</div>
              </div>
            </div>
          )}

          {/* Integrated Stopwatch for Timed Isometric Movements */}
          {activeExercise.hasTimer && (
            <StopwatchTimer
              label={`${activeExercise.exerciseName} Hold`}
              onComplete={duration => {
                const firstUncompleted = activeExercise.sets.findIndex(s => !s.completed);
                const targetIdx = firstUncompleted >= 0 ? firstUncompleted : 0;
                handleUpdateSet(currentExerciseIndex, targetIdx, 'duration', duration);
                handleToggleCompleteSet(currentExerciseIndex, targetIdx);
              }}
              soundEnabled={settings.soundEnabled}
            />
          )}

          {/* Sets Tracking Table */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs font-mono text-neutral-500 uppercase tracking-widest pb-1 border-b border-neutral-900">
              <span className="w-12 text-center">Set</span>
              {activeExercise.requiresWeight && <span className="flex-1 text-center">Load ({unit})</span>}
              {activeExercise.requiresReps && <span className="flex-1 text-center">Reps</span>}
              {activeExercise.requiresDuration && <span className="flex-1 text-center">Hold (s)</span>}
              <span className="w-28 text-center">Action</span>
            </div>

            <div className="space-y-2">
              {activeExercise.sets.map((set, sIdx) => {
                const isNextSet = !set.completed && activeExercise.sets.findIndex(item => !item.completed) === sIdx;
                return (
                <div
                  key={set.id}
                  className={`workout-set-row ${set.completed ? 'is-complete' : 'is-pending'} ${isNextSet ? 'is-next-set' : ''} p-3 rounded-xl border flex items-center justify-between gap-3 ${
                    set.completed
                      ? 'bg-neutral-900/90 border-neutral-700'
                      : 'bg-neutral-950/60 border-neutral-900 hover:border-neutral-800'
                  }`}
                >
                  {/* Set Number */}
                  <div className="w-12 text-center">
                    <span className="text-xs font-mono text-neutral-400 font-semibold">
                      #{set.setNumber}
                    </span>
                  </div>

                  {/* Weight Input */}
                  {activeExercise.requiresWeight && (
                    <div className="flex-1 flex justify-center items-center">
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.5"
                        min="0"
                        value={set.weight !== undefined ? set.weight : ''}
                        onChange={e =>
                          handleUpdateSet(
                            currentExerciseIndex,
                            sIdx,
                            'weight',
                            parseFloat(e.target.value) || 0
                          )
                        }
                        aria-label={`Set ${set.setNumber} weight in ${unit}`}
                        placeholder="0"
                        className="w-16 sm:w-20 min-h-[44px] sm:min-h-[38px] bg-[#09090b] border border-neutral-800 rounded-lg px-2 py-1.5 text-center font-mono font-medium text-white text-sm focus:border-neutral-500 focus:outline-none touch-manipulation"
                      />
                    </div>
                  )}

                  {/* Reps Input */}
                  {activeExercise.requiresReps && (
                    <div className="flex-1 flex justify-center items-center">
                      <input
                        type="number"
                        inputMode="numeric"
                        min="0"
                        value={set.reps !== undefined ? set.reps : ''}
                        onChange={e =>
                          handleUpdateSet(
                            currentExerciseIndex,
                            sIdx,
                            'reps',
                            parseInt(e.target.value, 10) || 0
                          )
                        }
                        aria-label={`Set ${set.setNumber} reps`}
                        placeholder="0"
                        className="w-16 sm:w-20 min-h-[44px] sm:min-h-[38px] bg-[#09090b] border border-neutral-800 rounded-lg px-2 py-1.5 text-center font-mono font-medium text-white text-sm focus:border-neutral-500 focus:outline-none touch-manipulation"
                      />
                    </div>
                  )}

                  {/* Duration Input */}
                  {activeExercise.requiresDuration && (
                    <div className="flex-1 flex justify-center items-center">
                      <input
                        type="number"
                        inputMode="numeric"
                        min="0"
                        value={set.duration !== undefined ? set.duration : ''}
                        onChange={e =>
                          handleUpdateSet(
                            currentExerciseIndex,
                            sIdx,
                            'duration',
                            parseInt(e.target.value, 10) || 0
                          )
                        }
                        aria-label={`Set ${set.setNumber} duration in seconds`}
                        placeholder="sec"
                        className="w-16 sm:w-20 min-h-[44px] sm:min-h-[38px] bg-[#09090b] border border-neutral-800 rounded-lg px-2 py-1.5 text-center font-mono font-medium text-white text-sm focus:border-neutral-500 focus:outline-none touch-manipulation"
                      />
                    </div>
                  )}

                  {/* Complete Button & Delete */}
                  <div className="w-28 flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggleCompleteSet(currentExerciseIndex, sIdx)}
                      aria-pressed={set.completed}
                      aria-label={`${set.completed ? 'Unmark' : 'Complete'} set ${set.setNumber}`}
                      className={`workout-set-toggle min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-mono font-medium flex items-center gap-1.5 active:scale-[0.97] cursor-pointer touch-manipulation ${
                        set.completed
                          ? 'is-complete bg-white text-black font-semibold shadow-sm'
                          : 'bg-neutral-900 text-neutral-300 border border-neutral-800 hover:border-neutral-600'
                      }`}
                    >
                      <Check className="workout-set-toggle-icon w-3.5 h-3.5" />
                      <span>{set.completed ? 'Done' : 'Log'}</span>
                    </button>

                    {activeExercise.sets.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveSet(currentExerciseIndex, sIdx)}
                        className="min-h-[44px] min-w-[36px] flex items-center justify-center p-2 text-neutral-600 hover:text-rose-400 active:text-rose-300 transition-colors cursor-pointer touch-manipulation"
                        title="Delete set"
                        aria-label={`Delete set ${set.setNumber}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                );
              })}
            </div>

            <Button
              variant="secondary"
              size="sm"
              className="w-full justify-center"
              icon={<Plus className="w-3.5 h-3.5" />}
              onClick={() => handleAddSet(currentExerciseIndex)}
            >
              Add Set
            </Button>
          </div>

          {/* Exercise Context Notes */}
          <div className="space-y-1.5 pt-2">
            <input
              type="text"
              value={activeExercise.notes || ''}
              onChange={e => {
                const updatedExercises = [...workout.exercises];
                updatedExercises[currentExerciseIndex] = {
                  ...activeExercise,
                  notes: e.target.value,
                };
                setWorkout(prev => ({ ...prev, exercises: updatedExercises }));
              }}
              placeholder="Add exercise notes (form, tempo, RPE)..."
              className="w-full bg-[#09090b] border border-neutral-800 rounded-lg px-3 py-2 text-xs text-neutral-200 placeholder:text-neutral-600 focus:border-neutral-500 focus:outline-none"
            />
          </div>
        </div>
      ) : (
        /* Empty Workout Screen: Choice Between Empty Workout & Template */
        <div className="p-8 sm:p-12 rounded-2xl border border-neutral-800 bg-[#0c0c0e] text-center space-y-6">
          <div className="w-12 h-12 rounded-xl bg-neutral-900 border border-neutral-800 text-neutral-400 mx-auto flex items-center justify-center">
            <Dumbbell className="w-6 h-6" />
          </div>

          <div className="space-y-1">
            <h3 className="text-xl font-semibold text-white tracking-tight">How would you like to train today?</h3>
            <p className="text-neutral-400 text-xs sm:text-sm max-w-md mx-auto">
              Build a custom freeform workout set-by-set or load an engineered training template.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-md mx-auto pt-2">
            <button
              onClick={() => setIsAddExerciseModalOpen(true)}
              className="p-5 rounded-xl border border-neutral-800 bg-neutral-950 hover:bg-neutral-900/60 hover:border-neutral-700 text-left transition-colors cursor-pointer space-y-1.5"
            >
              <Plus className="w-5 h-5 text-neutral-300" />
              <div className="font-semibold text-sm text-white">Start Empty Workout</div>
              <div className="text-[11px] text-neutral-500">Pick and add exercises individually as you go.</div>
            </button>

            <button
              onClick={() => setIsTemplateModalOpen(true)}
              className="p-5 rounded-xl border border-neutral-800 bg-neutral-950 hover:bg-neutral-900/60 hover:border-neutral-700 text-left transition-colors cursor-pointer space-y-1.5"
            >
              <Layers className="w-5 h-5 text-neutral-300" />
              <div className="font-semibold text-sm text-white">Load Template</div>
              <div className="text-[11px] text-neutral-500">Full Body A, Full Body B, Upper Body, etc.</div>
            </button>
          </div>
        </div>
      )}

      {/* Discard Workout Option */}
      <div className="flex justify-end pt-4 border-t border-neutral-900">
        <Button
          variant="ghost"
          size="xs"
          className="text-neutral-500 hover:text-rose-400"
          onClick={() => setIsCancelModalOpen(true)}
        >
          Cancel Workout
        </Button>
      </div>

      {/* ======================================================== */}
      {/* ADD EXERCISE MODAL */}
      {/* ======================================================== */}
      <Modal
        isOpen={isAddExerciseModalOpen}
        onClose={() => setIsAddExerciseModalOpen(false)}
        title="Select Movement"
        description="Pick an exercise from the pre-loaded library or filter by muscle group"
        maxWidth="lg"
      >
        <div className="space-y-4">
          <Input
            icon={<Search className="w-4 h-4" />}
            value={searchExerciseQuery}
            onChange={e => setSearchExerciseQuery(e.target.value)}
            placeholder="Search exercises by name or equipment..."
            autoFocus
          />

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {['All', 'Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Legs', 'Core', 'Cardio'].map(group => (
              <button
                key={group}
                onClick={() => setSelectedMuscleFilter(group)}
                className={`px-2.5 py-1 rounded-md text-xs font-mono transition-colors cursor-pointer ${
                  selectedMuscleFilter === group
                    ? 'bg-white text-black font-semibold'
                    : 'bg-neutral-900 text-neutral-400 hover:text-white'
                }`}
              >
                {group}
              </button>
            ))}
          </div>

          <div className="overflow-y-auto max-h-72 space-y-1.5 pr-1">
            {filteredModalExercises.map(ex => (
              <button
                key={ex.id}
                onClick={() => handleAddExerciseToWorkout(ex)}
                className="w-full text-left p-3 rounded-xl border border-neutral-900 bg-neutral-950 hover:bg-neutral-900 hover:border-neutral-800 transition-colors flex items-center justify-between group cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-neutral-900 border border-neutral-800 flex items-center justify-center text-neutral-400 group-hover:text-white shrink-0">
                    <ExerciseIcon
                      exerciseId={ex.id}
                      exerciseName={ex.name}
                      muscleGroup={ex.muscleGroup}
                      className="w-4 h-4"
                    />
                  </div>
                  <div className="truncate">
                    <div className="font-medium text-sm text-white group-hover:text-neutral-200 truncate">
                      {ex.name}
                    </div>
                    <div className="text-[11px] font-mono text-neutral-500 mt-0.5 truncate">
                      {ex.muscleGroup} • {ex.equipment} • {ex.trackingMethod.replace('_', ' ')}
                    </div>
                  </div>
                </div>
                <Plus className="w-4 h-4 text-neutral-600 group-hover:text-white transition-colors shrink-0 ml-2" />
              </button>
            ))}
          </div>
        </div>
      </Modal>

      {/* ======================================================== */}
      {/* LOAD FROM TEMPLATE MODAL */}
      {/* ======================================================== */}
      <Modal
        isOpen={isTemplateModalOpen}
        onClose={() => setIsTemplateModalOpen(false)}
        title="Select Training Template"
        description="Load pre-structured exercise sequences with predefined sets and targets"
        maxWidth="md"
      >
        <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
          {templates.map(tmpl => (
            <button
              key={tmpl.id}
              onClick={() => handleLoadTemplate(tmpl)}
              className="w-full text-left p-3.5 rounded-xl border border-neutral-900 bg-neutral-950 hover:bg-neutral-900 hover:border-neutral-800 transition-colors flex items-center justify-between group cursor-pointer"
            >
              <div>
                <div className="font-semibold text-sm text-white group-hover:text-neutral-200">
                  {tmpl.name}
                </div>
                <div className="text-xs text-neutral-400 mt-0.5">{tmpl.description}</div>
                <div className="text-[10px] font-mono text-neutral-500 mt-1">
                  {tmpl.exercises.length} exercises configured
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-neutral-600 group-hover:text-white transition-colors" />
            </button>
          ))}
        </div>
      </Modal>

      {/* ======================================================== */}
      {/* WORKOUT COMPLETION & BIOFEEDBACK MODAL */}
      {/* ======================================================== */}
      <Modal
        isOpen={isFinishModalOpen}
        onClose={() => setIsFinishModalOpen(false)}
        title="Session Complete"
        description="Comprehensive performance diagnostics and muscle activation summary"
        maxWidth="lg"
      >
        {isFinishModalOpen && finishAnatomy && finishHighlights && (
          <div className="space-y-6 pt-2 max-h-[75vh] overflow-y-auto pr-1">
            {/* Session Meta Header */}
            <div className="flex items-center justify-between pb-3 border-b border-neutral-900">
              <div>
                <h3 className="text-lg font-semibold text-white tracking-tight">{workout.name}</h3>
                <div className="text-[11px] font-mono text-neutral-500 mt-0.5">
                  {workout.date} • {formatSecondsToTime(workout.duration)} elapsed
                </div>
              </div>
              <Badge variant="success" dot>
                Completed
              </Badge>
            </div>

            {/* 4-Box Performance Telemetry Ribbon */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3.5 rounded-xl border border-neutral-800 bg-[#09090b] text-center font-mono">
              <div>
                <div className="text-[10px] text-neutral-500 uppercase tracking-wider">Volume</div>
                <div className="text-base font-semibold text-white mt-0.5">
                  {workout.totalVolume > 0 ? workout.totalVolume.toLocaleString() : '0'} <span className="text-xs font-normal text-neutral-400">{unit}</span>
                </div>
              </div>
              <div>
                <div className="text-[10px] text-neutral-500 uppercase tracking-wider">Total Sets</div>
                <div className="text-base font-semibold text-white mt-0.5">{workout.totalSets}</div>
              </div>
              <div>
                <div className="text-[10px] text-neutral-500 uppercase tracking-wider">Total Reps</div>
                <div className="text-base font-semibold text-white mt-0.5">{workout.totalReps}</div>
              </div>
              <div>
                <div className="text-[10px] text-neutral-500 uppercase tracking-wider">Est. Calories</div>
                <div className="text-base font-semibold text-emerald-400 mt-0.5">~{finishAnatomy.estimatedCalories} <span className="text-xs font-normal text-neutral-400">kcal</span></div>
              </div>
            </div>

            {/* PR Highlight Banner if Achieved */}
            {finishHighlights.newPRs > 0 && (
              <div className="p-3 rounded-xl border border-emerald-900/60 bg-emerald-950/30 flex items-center gap-3 text-xs font-mono text-emerald-300">
                <Award className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  <strong>Personal Record:</strong> {finishHighlights.newPRs} new PR{finishHighlights.newPRs > 1 ? 's' : ''} logged in this session!
                </span>
              </div>
            )}

            {/* Muscle Activation Anatomy Visualizer */}
            <div className="space-y-3">
              <div className="text-[11px] font-mono uppercase tracking-widest text-neutral-400 flex items-center justify-between">
                <span>Muscle Activation System</span>
                <span className="text-[10px] text-neutral-500">Dual Silhouette Diagnostics</span>
              </div>

              <BodyAnatomy
                activationMap={finishAnatomy.activationMap}
                summary={finishAnatomy}
                mode="report"
              />

              {/* Muscle Activation Intensity Progress Bars */}
              {finishAnatomy.topMuscles.length > 0 && (
                <div className="p-4 rounded-xl border border-neutral-800 bg-[#0c0c0e] space-y-2.5">
                  <div className="text-[10px] font-mono uppercase tracking-widest text-neutral-500">
                    Tension & Volume Distribution
                  </div>
                  <div className="space-y-2">
                    {finishAnatomy.topMuscles.slice(0, 5).map(m => (
                      <div key={m.muscle} className="space-y-1">
                        <div className="flex justify-between text-xs font-mono">
                          <span className="text-white font-medium">{m.label}</span>
                          <span className="text-[10px] font-semibold text-neutral-400">
                            {m.level.toUpperCase()} • {m.score}% ({m.setsCount} sets)
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-neutral-900 overflow-hidden">
                          <div
                            className={`motion-progress-fill h-full w-full rounded-full ${
                              m.level === 'high' ? 'bg-emerald-400' : 'bg-neutral-300'
                            }`}
                            style={{ transform: `scaleX(${m.score / 100})` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Session Insight Diagnostic Callout */}
            <div className="p-3.5 rounded-xl border border-neutral-800 bg-[#0c0c0e] flex items-start gap-3">
              <Activity className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5 text-xs font-mono">
                <div className="text-neutral-400 text-[10px] uppercase tracking-wider">Session Diagnostic Insight</div>
                <p className="text-neutral-200 leading-relaxed">{finishAnatomy.sessionInsight}</p>
              </div>
            </div>

              {/* Biofeedback & Perceived Exertion Sliders */}
              <div className="space-y-4 pt-1">
                <div>
                  <div className="flex justify-between text-xs font-mono mb-1.5">
                    <span className="text-neutral-300">Rate of Perceived Exertion (RPE)</span>
                    <span className="text-white font-bold">{rpe} / 10</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={rpe}
                    onChange={e => setRpe(parseInt(e.target.value, 10))}
                    className="w-full accent-white cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-neutral-500 mt-1">
                    <span>1 - Light</span>
                    <span>5 - Moderate</span>
                    <span>10 - Maximum Failure</span>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-mono mb-1.5">
                    <span className="text-neutral-300">Energy Level</span>
                    <span className="text-white font-bold">{energy} / 10</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={energy}
                    onChange={e => setEnergy(parseInt(e.target.value, 10))}
                    className="w-full accent-white cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-mono mb-1.5">
                    <span className="text-neutral-300">Muscle Soreness / Fatigue</span>
                    <span className="text-white font-bold">{soreness} / 10</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={soreness}
                    onChange={e => setSoreness(parseInt(e.target.value, 10))}
                    className="w-full accent-white cursor-pointer"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-mono text-neutral-400">Session Notes (Optional)</label>
                  <textarea
                    rows={2}
                    value={workoutNotes}
                    onChange={e => setWorkoutNotes(e.target.value)}
                    placeholder="Log joint feel, fatigue notes, or AI coaching observations..."
                    className="w-full bg-[#09090b] border border-neutral-800 rounded-lg p-2.5 text-xs text-white placeholder-neutral-600 focus:border-neutral-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex flex-col sm:flex-row items-center gap-2 pt-2">
                <Button
                  variant="primary"
                  size="md"
                  className="w-full sm:flex-1 justify-center"
                  icon={<Save className="w-4 h-4 text-black" />}
                  onClick={handleSaveAndComplete}
                >
                  Save Workout
                </Button>
                <Button
                  variant="secondary"
                  size="md"
                  className="w-full sm:flex-1 justify-center"
                  icon={<FileText className="w-4 h-4" />}
                  onClick={handleSaveAndGeneratePdf}
                >
                  Save & Export PDF
                </Button>
              </div>
            </div>
        )}
      </Modal>

      {/* ======================================================== */}
      {/* CANCEL WORKOUT CONFIRMATION MODAL */}
      {/* ======================================================== */}
      <Modal
        isOpen={isCancelModalOpen}
        onClose={() => setIsCancelModalOpen(false)}
        title="Cancel this workout?"
        description="Your current session will be discarded and won't be added to your workout history."
        maxWidth="sm"
      >
        <div className="space-y-4 pt-2">
          <div className="p-3.5 rounded-xl bg-rose-950/20 border border-rose-900/30 text-xs text-rose-300 font-mono leading-relaxed">
            All sets and progression logged in this active session will be discarded. This cannot be undone.
          </div>
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsCancelModalOpen(false)}
            >
              Keep Workout
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                storageService.saveActiveWorkout(null);
                setIsCancelModalOpen(false);
                onCancelWorkout();
              }}
            >
              Cancel Workout
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
