import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ActiveWorkoutState,
  Exercise,
  PersonalRecord,
  Workout,
  WorkoutSet,
  WorkoutSetType,
  WorkoutTemplate,
} from '../domain/models/workout';
import {
  addExerciseToSession,
  addSetToExercise,
  cancelWorkoutSession,
  completeWorkoutSession,
  computeElapsedSeconds,
  computeRestRemainingSeconds,
  createWorkoutSession,
  pauseWorkoutSession,
  removeExerciseFromSession,
  removeSetFromExercise,
  reorderExercisesInSession,
  resumeWorkoutSession,
  substituteExerciseInSession,
  toggleSetCompletion,
  updateExerciseNotesInSession,
  updateSetInExercise,
} from '../domain/engines/workoutEngine';
import { useKineticStore } from './KineticStoreContext';
import { syncManager } from '../services/sync/syncManager';
import type { RemoteActiveWorkout } from '../services/sync/relationalSyncTypes';

export interface ActiveSessionContextValue {
  activeSession: ActiveWorkoutState | null;
  hasActiveSession: boolean;
  remoteActiveSession: RemoteActiveWorkout | null;
  resumeRemoteSession: () => void;
  dismissRemoteSession: () => void;
  startSession: (options?: {
    name?: string;
    template?: WorkoutTemplate;
    programId?: string;
    plannedWorkoutId?: string;
  }) => void;
  setCurrentExerciseIndex: (index: number) => void;
  addExercise: (exercise: Exercise) => void;
  removeExercise: (workoutExerciseId: string) => void;
  reorderExercises: (fromIndex: number, toIndex: number) => void;
  substituteExercise: (workoutExerciseId: string, replacement: Exercise) => void;
  addSet: (workoutExerciseId: string, type?: WorkoutSetType) => void;
  updateSet: (workoutExerciseId: string, setId: string, patch: Partial<WorkoutSet>) => void;
  toggleSet: (workoutExerciseId: string, setId: string, autoStartRest?: boolean) => void;
  removeSet: (workoutExerciseId: string, setId: string) => void;
  updateExerciseNotes: (workoutExerciseId: string, notes: string) => void;
  pauseSession: () => void;
  resumeSession: () => void;
  startRestTimer: (durationSeconds: number, exerciseId?: string) => void;
  clearRestTimer: () => void;
  completeSession: (meta?: {
    name?: string;
    rpe?: number;
    energy?: number;
    mood?: number;
    soreness?: number;
    notes?: string;
  }) => { savedWorkout: Workout; newRecords: PersonalRecord[] } | null;
  cancelSession: () => void;
}

const ActiveSessionContext = createContext<ActiveSessionContextValue | null>(null);

export const ActiveSessionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { state, storage, commitCompletedWorkout } = useKineticStore();

  const [activeSession, setActiveSession] = useState<ActiveWorkoutState | null>(() =>
    storage.loadActiveWorkout(state.sessionMode)
  );
  const [remoteActiveSession, setRemoteActiveSession] = useState<RemoteActiveWorkout | null>(null);
  const lastModeRef = useRef(state.sessionMode);
  const isCloudUser =
    state.sessionMode === 'personal' &&
    state.authSession.mode === 'cloud' &&
    state.authSession.isAuthenticated &&
    Boolean(state.authSession.userId);

  // Reload isolated active session whenever switching between Personal and Guest scopes
  useEffect(() => {
    if (lastModeRef.current !== state.sessionMode) {
      lastModeRef.current = state.sessionMode;
      setActiveSession(storage.loadActiveWorkout(state.sessionMode));
      setRemoteActiveSession(null);
      return;
    }
    storage.saveActiveWorkout(activeSession, state.sessionMode);
  }, [storage, activeSession, state.sessionMode]);

  // Check for an active workout started on another device when signed in to cloud
  useEffect(() => {
    if (!isCloudUser) {
      setRemoteActiveSession(null);
      return;
    }
    let cancelled = false;
    void syncManager.fetchRemoteActiveWorkout(state.authSession.userId).then((remote) => {
      if (cancelled || !remote) return;
      if (remote.deviceId !== syncManager.getDeviceId() && !activeSession) {
        setRemoteActiveSession(remote);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [isCloudUser, state.authSession.userId, activeSession]);

  // Debounced sync of live active workout state to public.active_workouts (never in Guest mode)
  useEffect(() => {
    if (!isCloudUser || !activeSession) return;
    const timer = setTimeout(() => {
      void syncManager.syncActiveWorkout(state.authSession.userId, activeSession);
    }, 1500);
    return () => clearTimeout(timer);
  }, [isCloudUser, state.authSession.userId, activeSession]);

  const resumeRemoteSession = useCallback(() => {
    if (!remoteActiveSession) return;
    setActiveSession(remoteActiveSession.state);
    setRemoteActiveSession(null);
  }, [remoteActiveSession]);

  const dismissRemoteSession = useCallback(() => {
    setRemoteActiveSession(null);
    if (isCloudUser) {
      void syncManager.clearRemoteActiveWorkout(state.authSession.userId);
    }
  }, [isCloudUser, state.authSession.userId]);

  const startSession = useCallback(
    (options?: {
      name?: string;
      template?: WorkoutTemplate;
      programId?: string;
      plannedWorkoutId?: string;
    }) => {
      const created = createWorkoutSession({
        name: options?.name,
        template: options?.template,
        exercisesCatalog: state.exercises,
        unit: state.settings.preferredUnit,
        defaultRestSeconds: state.settings.defaultRestTime,
        programId: options?.programId,
        plannedWorkoutId: options?.plannedWorkoutId,
      });
      setActiveSession(created);
    },
    [state.exercises, state.settings.preferredUnit, state.settings.defaultRestTime]
  );

  const setCurrentExerciseIndex = useCallback((index: number) => {
    setActiveSession((prev) =>
      prev
        ? {
            ...prev,
            currentExerciseIndex: Math.max(
              0,
              Math.min(index, Math.max(0, prev.workout.exercises.length - 1))
            ),
          }
        : null
    );
  }, []);

  const addExercise = useCallback(
    (exercise: Exercise) => {
      setActiveSession((prev) =>
        prev ? addExerciseToSession(prev, exercise, state.settings.defaultRestTime) : null
      );
    },
    [state.settings.defaultRestTime]
  );

  const removeExercise = useCallback((workoutExerciseId: string) => {
    setActiveSession((prev) => (prev ? removeExerciseFromSession(prev, workoutExerciseId) : null));
  }, []);

  const reorderExercises = useCallback((fromIndex: number, toIndex: number) => {
    setActiveSession((prev) =>
      prev ? reorderExercisesInSession(prev, fromIndex, toIndex) : null
    );
  }, []);

  const substituteExercise = useCallback((workoutExerciseId: string, replacement: Exercise) => {
    setActiveSession((prev) =>
      prev ? substituteExerciseInSession(prev, workoutExerciseId, replacement) : null
    );
  }, []);

  const addSet = useCallback((workoutExerciseId: string, type: WorkoutSetType = 'working') => {
    setActiveSession((prev) => (prev ? addSetToExercise(prev, workoutExerciseId, type) : null));
  }, []);

  const updateSet = useCallback(
    (workoutExerciseId: string, setId: string, patch: Partial<WorkoutSet>) => {
      setActiveSession((prev) =>
        prev ? updateSetInExercise(prev, workoutExerciseId, setId, patch) : null
      );
    },
    []
  );

  const toggleSet = useCallback(
    (workoutExerciseId: string, setId: string, autoStartRest: boolean = true) => {
      setActiveSession((prev) =>
        prev ? toggleSetCompletion(prev, workoutExerciseId, setId, autoStartRest) : null
      );
    },
    []
  );

  const removeSet = useCallback((workoutExerciseId: string, setId: string) => {
    setActiveSession((prev) =>
      prev ? removeSetFromExercise(prev, workoutExerciseId, setId) : null
    );
  }, []);

  const updateExerciseNotes = useCallback((workoutExerciseId: string, notes: string) => {
    setActiveSession((prev) =>
      prev ? updateExerciseNotesInSession(prev, workoutExerciseId, notes) : null
    );
  }, []);

  const pauseSession = useCallback(() => {
    setActiveSession((prev) => (prev ? pauseWorkoutSession(prev) : null));
  }, []);

  const resumeSession = useCallback(() => {
    setActiveSession((prev) => (prev ? resumeWorkoutSession(prev) : null));
  }, []);

  const startRestTimer = useCallback((durationSeconds: number, exerciseId?: string) => {
    setActiveSession((prev) =>
      prev
        ? {
            ...prev,
            restTimer: {
              startedAt: new Date().toISOString(),
              durationSeconds: Math.max(5, Math.round(durationSeconds)),
              exerciseId,
            },
          }
        : null
    );
  }, []);

  const clearRestTimer = useCallback(() => {
    setActiveSession((prev) => (prev ? { ...prev, restTimer: undefined } : null));
  }, []);

  const completeSession = useCallback(
    (meta?: {
      name?: string;
      rpe?: number;
      energy?: number;
      mood?: number;
      soreness?: number;
      notes?: string;
    }) => {
      if (!activeSession) return null;
      const completed = completeWorkoutSession(activeSession, meta);
      const committed = commitCompletedWorkout(completed);
      setActiveSession(null);
      setRemoteActiveSession(null);
      if (isCloudUser) {
        void syncManager.clearRemoteActiveWorkout(state.authSession.userId);
      }
      return committed;
    },
    [activeSession, commitCompletedWorkout, isCloudUser, state.authSession.userId]
  );

  const cancelSession = useCallback(() => {
    setActiveSession((prev) => {
      if (prev) cancelWorkoutSession(prev);
      return null;
    });
    setRemoteActiveSession(null);
    if (isCloudUser) {
      void syncManager.clearRemoteActiveWorkout(state.authSession.userId);
    }
  }, [isCloudUser, state.authSession.userId]);

  const value = useMemo<ActiveSessionContextValue>(
    () => ({
      activeSession,
      hasActiveSession: Boolean(activeSession),
      remoteActiveSession,
      resumeRemoteSession,
      dismissRemoteSession,
      startSession,
      setCurrentExerciseIndex,
      addExercise,
      removeExercise,
      reorderExercises,
      substituteExercise,
      addSet,
      updateSet,
      toggleSet,
      removeSet,
      updateExerciseNotes,
      pauseSession,
      resumeSession,
      startRestTimer,
      clearRestTimer,
      completeSession,
      cancelSession,
    }),
    [
      activeSession,
      remoteActiveSession,
      resumeRemoteSession,
      dismissRemoteSession,
      startSession,
      setCurrentExerciseIndex,
      addExercise,
      removeExercise,
      reorderExercises,
      substituteExercise,
      addSet,
      updateSet,
      toggleSet,
      removeSet,
      updateExerciseNotes,
      pauseSession,
      resumeSession,
      startRestTimer,
      clearRestTimer,
      completeSession,
      cancelSession,
    ]
  );

  return <ActiveSessionContext.Provider value={value}>{children}</ActiveSessionContext.Provider>;
};

export function useActiveSession(): ActiveSessionContextValue {
  const ctx = useContext(ActiveSessionContext);
  if (!ctx) {
    throw new Error('useActiveSession must be used inside <ActiveSessionProvider>.');
  }
  return ctx;
}

/**
 * Isolated leaf-level clock subscription.
 * Only components mounting this hook re-render every second — prevents global/tile thrash.
 */
export function useSessionElapsedSeconds(): number {
  const { activeSession } = useActiveSession();
  const [elapsed, setElapsed] = useState<number>(() =>
    computeElapsedSeconds(activeSession, Date.now())
  );

  useEffect(() => {
    setElapsed(computeElapsedSeconds(activeSession, Date.now()));
    if (!activeSession || activeSession.isPaused) return;

    const timer = setInterval(() => {
      setElapsed(computeElapsedSeconds(activeSession, Date.now()));
    }, 1000);

    return () => clearInterval(timer);
  }, [
    activeSession,
    activeSession?.workout.startTime,
    activeSession?.isPaused,
    activeSession?.pausedDuration,
    activeSession?.lastPauseTimestamp,
  ]);

  return elapsed;
}

/**
 * Isolated leaf-level rest countdown subscription.
 */
export function useRestRemainingSeconds(): number {
  const { activeSession } = useActiveSession();
  const [remaining, setRemaining] = useState<number>(() =>
    computeRestRemainingSeconds(activeSession, Date.now())
  );

  useEffect(() => {
    const rem = computeRestRemainingSeconds(activeSession, Date.now());
    setRemaining(rem);
    if (!activeSession?.restTimer || rem <= 0) return;

    const timer = setInterval(() => {
      const next = computeRestRemainingSeconds(activeSession, Date.now());
      setRemaining(next);
      if (next <= 0) clearInterval(timer);
    }, 500);

    return () => clearInterval(timer);
  }, [activeSession, activeSession?.restTimer?.startedAt, activeSession?.restTimer?.durationSeconds]);

  return remaining;
}
