import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import {
  ActivityRecord,
  AnatomicalMuscle,
  AuthSession,
  BodyMetric,
  CalendarDayRecord,
  CalendarStatistics,
  Exercise,
  MusclePeriodStatus,
  PersonalRecord,
  PlannedWorkout,
  TrainingProgram,
  UserSettings,
  WeeklySchedule,
  Workout,
  WorkoutTemplate,
} from '../domain/models/workout';
import {
  ImportValidationResult,
  KineticPersistedSnapshot,
  StorageDiagnostic,
} from '../domain/models/storage';
import { calculateAllPRs, detectNewRecordsForWorkout } from '../domain/engines/prEngine';
import { calculatePeriodAnatomy } from '../domain/engines/anatomyEngine';
import {
  buildDashboardSnapshot,
  DashboardSnapshot,
  getWeeklyAdherence,
  WeeklyAdherenceMetrics,
} from '../domain/engines/analyticsEngine';
import {
  calculateCalendarStatistics,
  reschedulePlannedWorkout,
} from '../domain/engines/calendarEngine';
import { activateTrainingProgram } from '../domain/engines/programEngine';
import {
  createCustomExerciseRecord,
  CreateCustomExerciseInput,
  deleteCustomExerciseFromCatalog,
  updateExerciseInCatalog,
} from '../domain/engines/exerciseEngine';
import { deduplicateById } from '../domain/validators/domainValidators';
import {
  kineticStorage,
  KineticStorageService,
  SessionStorageScope,
} from '../services/storage/kineticStorage';
import { authService, isCloudAuthConfigured } from '../services/auth/authService';
import type { AuthResult, AuthUser } from '../services/auth/authTypes';
import { syncManager } from '../services/sync/syncManager';
import type { SyncManagerState } from '../services/sync/syncTypes';
import { getTodayDateString } from '../utils/formatters';
import { deriveLocalCredentialDigest } from '../utils/localAuthDigest';

export interface KineticStoreState extends KineticPersistedSnapshot {
  diagnostic: StorageDiagnostic;
  sessionMode: SessionStorageScope;
}

type StoreAction =
  | { type: 'SET_SETTINGS'; settings: UserSettings }
  | { type: 'SET_SETTINGS_AND_METRICS'; settings: UserSettings; bodyMetrics: BodyMetric[] }
  | { type: 'SET_AUTH_SESSION'; authSession: AuthSession }
  | { type: 'SET_EXERCISES'; exercises: Exercise[] }
  | { type: 'SET_WORKOUTS'; workouts: Workout[] }
  | { type: 'SET_TEMPLATES'; templates: WorkoutTemplate[] }
  | { type: 'SET_PROGRAMS_AND_SCHEDULE'; programs: TrainingProgram[]; weeklySchedule: WeeklySchedule }
  | { type: 'SET_WEEKLY_SCHEDULE'; weeklySchedule: WeeklySchedule }
  | { type: 'SET_PLANNED_WORKOUTS'; plannedWorkouts: PlannedWorkout[] }
  | { type: 'SET_DAY_RECORDS'; dayRecords: CalendarDayRecord[] }
  | { type: 'SET_BODY_METRICS'; bodyMetrics: BodyMetric[] }
  | { type: 'SET_ACTIVITIES'; activities: ActivityRecord[] }
  | { type: 'SET_FAVORITE_EXERCISES'; favoriteExerciseIds: string[] }
  | {
      type: 'REPLACE_SNAPSHOT';
      snapshot: KineticPersistedSnapshot;
      sessionMode: SessionStorageScope;
      diagnostic?: StorageDiagnostic;
    };

function storeReducer(state: KineticStoreState, action: StoreAction): KineticStoreState {
  switch (action.type) {
    case 'SET_SETTINGS': {
      const personalRecords = calculateAllPRs(state.workouts, action.settings.preferredUnit);
      return {
        ...state,
        settings: action.settings,
        personalRecords,
      };
    }
    case 'SET_SETTINGS_AND_METRICS': {
      const personalRecords = calculateAllPRs(state.workouts, action.settings.preferredUnit);
      return {
        ...state,
        settings: action.settings,
        bodyMetrics: action.bodyMetrics,
        personalRecords,
      };
    }
    case 'SET_AUTH_SESSION':
      return { ...state, authSession: action.authSession };
    case 'SET_EXERCISES':
      return { ...state, exercises: action.exercises };
    case 'SET_WORKOUTS': {
      const personalRecords = calculateAllPRs(action.workouts, state.settings.preferredUnit);
      return {
        ...state,
        workouts: action.workouts,
        personalRecords,
      };
    }
    case 'SET_TEMPLATES':
      return { ...state, templates: action.templates };
    case 'SET_PROGRAMS_AND_SCHEDULE':
      return {
        ...state,
        programs: action.programs,
        weeklySchedule: action.weeklySchedule,
      };
    case 'SET_WEEKLY_SCHEDULE':
      return { ...state, weeklySchedule: action.weeklySchedule };
    case 'SET_PLANNED_WORKOUTS':
      return { ...state, plannedWorkouts: action.plannedWorkouts };
    case 'SET_DAY_RECORDS':
      return { ...state, dayRecords: action.dayRecords };
    case 'SET_BODY_METRICS':
      return { ...state, bodyMetrics: action.bodyMetrics };
    case 'SET_ACTIVITIES':
      return { ...state, activities: action.activities };
    case 'SET_FAVORITE_EXERCISES':
      return { ...state, favoriteExerciseIds: action.favoriteExerciseIds };
    case 'REPLACE_SNAPSHOT':
      return {
        ...action.snapshot,
        sessionMode: action.sessionMode,
        diagnostic: action.diagnostic ?? state.diagnostic,
      };
    default:
      return state;
  }
}

export interface KineticStoreContextValue {
  state: KineticStoreState;
  storage: KineticStorageService;
  isGuestMode: boolean;
  authLoading: boolean;
  cloudAuthEnabled: boolean;
  passwordRecoveryActive: boolean;
  needsCloudOnboarding: boolean;
  syncState: SyncManagerState;
  updateSettings: (patch: Partial<UserSettings>) => void;
  updateProfileAndSyncWeight: (patch: Partial<UserSettings>) => void;
  updateAuthSession: (patch: Partial<AuthSession>) => void;
  completeOnboardingProfile: (params: {
    auth: {
      provider: 'email' | 'google' | 'google-prototype';
      name: string;
      email: string;
      password?: string;
    };
    profile: Partial<UserSettings>;
  }) => void;
  signUpWithEmail: (params: {
    email: string;
    password: string;
    displayName: string;
  }) => Promise<AuthResult>;
  signInWithEmail: (email: string, password: string) => Promise<AuthResult>;
  signInWithGoogle: (redirectTo?: string) => Promise<AuthResult>;
  sendPasswordReset: (email: string) => Promise<{ ok: boolean; error?: string }>;
  updatePassword: (newPassword: string) => Promise<{ ok: boolean; error?: string }>;
  dismissPasswordRecovery: () => void;
  signOutAccount: () => Promise<void>;
  syncNow: () => Promise<void>;
  loginWithLocalEmail: (email: string, password: string) => { ok: boolean; error?: string };
  loginWithGooglePrototype: (displayName: string, email: string) => void;
  enterGuestMode: (resetDemo?: boolean) => void;
  exitGuestToPersonal: () => void;
  signOut: () => void;
  hasExistingPersonalProfile: () => boolean;
  addCustomExercise: (input: CreateCustomExerciseInput) => Exercise;
  updateExercise: (exerciseId: string, patch: Partial<Exercise>) => void;
  deleteCustomExercise: (exerciseId: string) => boolean;
  commitCompletedWorkout: (workout: Workout) => {
    savedWorkout: Workout;
    newRecords: PersonalRecord[];
  };
  deleteWorkout: (workoutId: string) => void;
  saveTemplate: (template: WorkoutTemplate) => void;
  deleteTemplate: (templateId: string) => void;
  activateProgram: (programId: string) => void;
  updateWeeklySchedule: (schedule: WeeklySchedule) => void;
  upsertPlannedWorkout: (planned: PlannedWorkout) => void;
  reschedulePlanned: (plannedWorkoutId: string, newDate: string) => void;
  upsertDayRecord: (record: CalendarDayRecord) => void;
  addBodyMetric: (metric: BodyMetric) => void;
  deleteBodyMetric: (metricId: string) => void;
  saveActivity: (activity: ActivityRecord) => void;
  deleteActivity: (activityId: string) => void;
  toggleFavoriteExercise: (exerciseId: string) => void;
  exportJson: () => string;
  importJson: (rawJson: string) => ImportValidationResult;
  resetAllData: () => void;
}

const KineticStoreContext = createContext<KineticStoreContextValue | null>(null);

function appendWeightSnapshotIfChanged(
  existingMetrics: BodyMetric[],
  nextWeight: number | undefined,
  unit: 'kg' | 'lb'
): BodyMetric[] {
  if (typeof nextWeight !== 'number' || !Number.isFinite(nextWeight) || nextWeight <= 0) {
    return existingMetrics;
  }
  const sorted = [...existingMetrics].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const latest = sorted[0];
  if (latest && latest.weight === nextWeight && (latest.unit || 'kg') === unit) {
    return existingMetrics;
  }
  const entry: BodyMetric = {
    id: `bm-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    date: getTodayDateString(),
    weight: Math.round(nextWeight * 10) / 10,
    unit,
    createdAt: new Date().toISOString(),
  };
  return [entry, ...existingMetrics];
}

export const KineticStoreProvider: React.FC<{
  storage?: KineticStorageService;
  children: React.ReactNode;
}> = ({ storage = kineticStorage, children }) => {
  const [state, dispatch] = useReducer(storeReducer, undefined, () => {
    const scope = storage.getActiveScope();
    const loaded = storage.loadSnapshot(scope);
    return {
      ...loaded.snapshot,
      sessionMode: scope,
      diagnostic: loaded.diagnostic,
    };
  });

  const [authLoading, setAuthLoading] = useState<boolean>(() => isCloudAuthConfigured());
  const [passwordRecoveryActive, setPasswordRecoveryActive] = useState(false);
  const [needsCloudOnboarding, setNeedsCloudOnboarding] = useState(false);
  const [syncState, setSyncState] = useState<SyncManagerState>(() => syncManager.getState());

  const sessionModeRef = useRef<SessionStorageScope>(state.sessionMode);
  const skipNextSyncRef = useRef<boolean>(true);
  const lastHydratedUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    sessionModeRef.current = state.sessionMode;
  }, [state.sessionMode]);

  const cloudAuthEnabled = isCloudAuthConfigured();

  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Subscribe to SyncManager state + wire conflict merge & delta pull hydration
  useEffect(() => {
    const unsubscribe = syncManager.subscribe((next) => {
      setSyncState(next);
    });
    const applyHydrated = (merged: KineticPersistedSnapshot) => {
      if (sessionModeRef.current !== 'personal') return;
      skipNextSyncRef.current = true;
      storage.saveSnapshot(merged, 'personal');
      dispatch({
        type: 'REPLACE_SNAPSHOT',
        snapshot: merged,
        sessionMode: 'personal',
        diagnostic: storage.getDiagnostic(),
      });
    };
    syncManager.setConflictMergedHandler(applyHydrated);
    syncManager.setDeltaAppliedHandler(applyHydrated);
    return () => {
      unsubscribe();
      syncManager.setConflictMergedHandler(undefined);
      syncManager.setDeltaAppliedHandler(undefined);
    };
  }, [storage]);

  const hydrateCloudUser = useCallback(
    async (user: AuthUser) => {
      if (lastHydratedUserIdRef.current === user.id) {
        return;
      }
      lastHydratedUserIdRef.current = user.id;

      const { snapshot: localPersonal, diagnostic } = storage.loadSnapshot('personal');
      const hasLocalData = Boolean(
        localPersonal.settings.hasCompletedOnboarding || localPersonal.workouts.length > 0
      );

      const syncResult = await syncManager.hydrateOnSignIn({
        userId: user.id,
        email: user.email ?? undefined,
        localSnapshot: localPersonal,
        hasLocalData,
      });

      const baseSnapshot = syncResult.accountSwitched
        ? syncResult.snapshot ?? storage.createDefaultSnapshot()
        : syncResult.snapshot ?? localPersonal;

      const nowIso = new Date().toISOString();
      const cloudOnboardingDone = syncResult.profile
        ? syncResult.profile.onboardingCompleted
        : Boolean(baseSnapshot.settings.hasCompletedOnboarding);

      const mergedSettings: UserSettings = {
        ...baseSnapshot.settings,
        ...(syncResult.profile
          ? {
              name: syncResult.profile.displayName || baseSnapshot.settings.name || user.displayName,
              preferredUnit: syncResult.profile.unit,
              age: syncResult.profile.age ?? baseSnapshot.settings.age,
              height: syncResult.profile.heightCm ?? baseSnapshot.settings.height,
              weight: syncResult.profile.weight ?? baseSnapshot.settings.weight,
              experienceLevel:
                (syncResult.profile.experience as UserSettings['experienceLevel']) ||
                baseSnapshot.settings.experienceLevel,
              fitnessGoals: syncResult.profile.goal
                ? [syncResult.profile.goal]
                : baseSnapshot.settings.fitnessGoals,
              weeklyWorkoutTarget:
                syncResult.profile.weeklyTarget ?? baseSnapshot.settings.weeklyWorkoutTarget,
              availableEquipment:
                syncResult.profile.equipment.length > 0
                  ? syncResult.profile.equipment
                  : baseSnapshot.settings.availableEquipment,
              hasCompletedOnboarding: cloudOnboardingDone,
            }
          : {
              name:
                baseSnapshot.settings.name && baseSnapshot.settings.name !== 'Athlete'
                  ? baseSnapshot.settings.name
                  : user.displayName,
            }),
        theme: 'dark',
      };

      const nextSnapshot: KineticPersistedSnapshot = {
        ...baseSnapshot,
        updatedAt: syncResult.snapshot?.updatedAt ?? nowIso,
        settings: mergedSettings,
        personalRecords: calculateAllPRs(baseSnapshot.workouts, mergedSettings.preferredUnit),
        authSession: {
          userId: user.id,
          mode: 'cloud',
          provider: user.provider === 'google' ? 'google' : 'email',
          displayName: mergedSettings.name || user.displayName,
          email: user.email ?? undefined,
          isAuthenticated: true,
          createdAt: baseSnapshot.authSession?.createdAt || nowIso,
          lastActiveAt: nowIso,
        },
      };

      storage.setActiveScope('personal');
      storage.saveSnapshot(nextSnapshot, 'personal');
      skipNextSyncRef.current = true;
      dispatch({
        type: 'REPLACE_SNAPSHOT',
        snapshot: nextSnapshot,
        sessionMode: 'personal',
        diagnostic,
      });

      // Pull any normalized table deltas (e.g., favorites, preferences, workouts from another device)
      // and push initial backfill idempotently so normalized tables match immediately
      void (async () => {
        const deltaRes = await syncManager.pullDeltaNow(user.id, nextSnapshot);
        const latestSnap = deltaRes.changed ? deltaRes.snapshot : nextSnapshot;
        if (!deltaRes.changed && hasLocalData) {
          void syncManager.pushRelationalTablesNow(user.id, latestSnap, user.email ?? undefined);
        }
      })();

      // Start Realtime listener for instant cross-device updates
      syncManager.startRealtime(user.id, () => {
        if (sessionModeRef.current !== 'personal') return;
        const curr = stateRef.current;
        if (curr.authSession.mode !== 'cloud' || curr.authSession.userId !== user.id) return;
        void syncManager.pullDeltaNow(user.id, curr);
      });

      setNeedsCloudOnboarding(!cloudOnboardingDone);
    },
    [storage]
  );

  // Hydrate Supabase session on mount & subscribe to auth state changes
  useEffect(() => {
    if (!cloudAuthEnabled) {
      setAuthLoading(false);
      return;
    }

    let cancelled = false;

    const init = async () => {
      try {
        const user = await authService.getSession();
        if (cancelled) return;
        // Preserve active Guest Demo on initial load; returning users in personal mode hydrate immediately
        if (user && sessionModeRef.current !== 'guest') {
          await hydrateCloudUser(user);
        }
      } finally {
        if (!cancelled) {
          setAuthLoading(false);
        }
      }
    };

    void init();

    const unsubscribe = authService.onAuthStateChange((user, event) => {
      if (cancelled) return;

      if (event === 'PASSWORD_RECOVERY') {
        setPasswordRecoveryActive(true);
        return;
      }

      if (event === 'SIGNED_OUT') {
        lastHydratedUserIdRef.current = null;
        setNeedsCloudOnboarding(false);
        setPasswordRecoveryActive(false);
        syncManager.resetForUser(null);
        return;
      }

      if (user) {
        if (event === 'INITIAL_SESSION' && sessionModeRef.current === 'guest') {
          return;
        }
        if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED' || event === 'INITIAL_SESSION') {
          void hydrateCloudUser(user);
        }
      }
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [cloudAuthEnabled, hydrateCloudUser]);

  // Persist domain snapshot to whichever scope is active ('personal' or 'guest')
  // and queue cloud sync ONLY for authenticated personal cloud sessions.
  useEffect(() => {
    const snapshotToPersist: KineticPersistedSnapshot = {
      schemaVersion: state.schemaVersion,
      updatedAt: state.updatedAt,
      authSession: state.authSession,
      settings: state.settings,
      exercises: state.exercises,
      workouts: state.workouts,
      activeWorkout: null,
      personalRecords: state.personalRecords,
      templates: state.templates,
      programs: state.programs,
      weeklySchedule: state.weeklySchedule,
      plannedWorkouts: state.plannedWorkouts,
      dayRecords: state.dayRecords,
      bodyMetrics: state.bodyMetrics,
      activities: state.activities,
      favoriteExerciseIds: state.favoriteExerciseIds || [],
    };

    storage.saveSnapshot(snapshotToPersist, state.sessionMode);

    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }

    // Strict Guest Demo isolation: NEVER invoke sync queue in guest mode
    if (
      state.sessionMode === 'personal' &&
      state.authSession.mode === 'cloud' &&
      state.authSession.isAuthenticated &&
      state.authSession.userId
    ) {
      syncManager.enqueueSnapshot(state.authSession.userId, snapshotToPersist);
    }
  }, [
    storage,
    state.sessionMode,
    state.authSession,
    state.settings,
    state.exercises,
    state.workouts,
    state.personalRecords,
    state.templates,
    state.programs,
    state.weeklySchedule,
    state.plannedWorkouts,
    state.dayRecords,
    state.bodyMetrics,
    state.activities,
    state.favoriteExerciseIds,
    state.schemaVersion,
    state.updatedAt,
  ]);

  const updateSettings = useCallback(
    (patch: Partial<UserSettings>) => {
      dispatch({
        type: 'SET_SETTINGS',
        settings: { ...state.settings, ...patch, theme: 'dark' },
      });
    },
    [state.settings]
  );

  const updateProfileAndSyncWeight = useCallback(
    (patch: Partial<UserSettings>) => {
      const nextSettings: UserSettings = { ...state.settings, ...patch, theme: 'dark' };
      const nextMetrics =
        patch.weight !== undefined
          ? appendWeightSnapshotIfChanged(
              state.bodyMetrics,
              patch.weight,
              nextSettings.preferredUnit
            )
          : state.bodyMetrics;

      dispatch({
        type: 'SET_SETTINGS_AND_METRICS',
        settings: nextSettings,
        bodyMetrics: nextMetrics,
      });

      if (patch.name && patch.name.trim()) {
        dispatch({
          type: 'SET_AUTH_SESSION',
          authSession: {
            ...state.authSession,
            displayName: patch.name.trim(),
            lastActiveAt: new Date().toISOString(),
          },
        });
      }
    },
    [state.settings, state.bodyMetrics, state.authSession]
  );

  const updateAuthSession = useCallback(
    (patch: Partial<AuthSession>) => {
      dispatch({
        type: 'SET_AUTH_SESSION',
        authSession: {
          ...state.authSession,
          ...patch,
          lastActiveAt: new Date().toISOString(),
        },
      });
    },
    [state.authSession]
  );

  /**
   * Registers/finalizes Personal onboarding cleanly into `personal` storage scope,
   * never leaking Guest demo data into the new personal account.
   */
  const completeOnboardingProfile = useCallback(
    (params: {
      auth: {
        provider: 'email' | 'google' | 'google-prototype';
        name: string;
        email: string;
        password?: string;
      };
      profile: Partial<UserSettings>;
    }) => {
      storage.setActiveScope('personal');
      const { snapshot: personalSnap, diagnostic } = storage.loadSnapshot('personal');
      const nowIso = new Date().toISOString();
      const nextUnit = params.profile.preferredUnit ?? personalSnap.settings.preferredUnit ?? 'kg';
      const cleanName = params.auth.name.trim() || params.profile.name?.trim() || 'Athlete';
      const cleanEmail = params.auth.email.trim().toLowerCase();

      const mergedSettings: UserSettings = {
        ...personalSnap.settings,
        ...params.profile,
        name: cleanName,
        preferredUnit: nextUnit,
        hasCompletedOnboarding: true,
        theme: 'dark',
      };

      const nextMetrics = appendWeightSnapshotIfChanged(
        personalSnap.bodyMetrics,
        mergedSettings.weight,
        nextUnit
      );

      const isCloudSession =
        state.sessionMode === 'personal' &&
        state.authSession.mode === 'cloud' &&
        state.authSession.isAuthenticated;

      const digest =
        !isCloudSession && params.auth.provider === 'email' && params.auth.password
          ? deriveLocalCredentialDigest(cleanEmail, params.auth.password)
          : personalSnap.authSession.credentialDigest;

      const updatedSnapshot: KineticPersistedSnapshot = {
        ...personalSnap,
        updatedAt: nowIso,
        settings: mergedSettings,
        bodyMetrics: nextMetrics,
        personalRecords: calculateAllPRs(personalSnap.workouts, nextUnit),
        authSession: isCloudSession
          ? {
              ...state.authSession,
              displayName: cleanName,
              email: cleanEmail || state.authSession.email,
              lastActiveAt: nowIso,
            }
          : {
              userId: `local-${cleanEmail || 'athlete'}`,
              mode: 'local',
              provider: params.auth.provider,
              displayName: cleanName,
              email: cleanEmail || undefined,
              credentialDigest: digest,
              isAuthenticated: true,
              createdAt: personalSnap.authSession.createdAt || nowIso,
              lastActiveAt: nowIso,
            },
      };

      storage.saveSnapshot(updatedSnapshot, 'personal');
      setNeedsCloudOnboarding(false);

      if (isCloudSession) {
        syncManager.enqueueProfile({
          userId: state.authSession.userId,
          settings: mergedSettings,
          email: cleanEmail || state.authSession.email,
          onboardingCompleted: true,
        });
        syncManager.enqueueSnapshot(state.authSession.userId, updatedSnapshot);
        skipNextSyncRef.current = true;
      }

      dispatch({
        type: 'REPLACE_SNAPSHOT',
        snapshot: updatedSnapshot,
        sessionMode: 'personal',
        diagnostic,
      });
    },
    [storage, state.sessionMode, state.authSession]
  );

  const signUpWithEmail = useCallback(
    async (params: { email: string; password: string; displayName: string }): Promise<AuthResult> => {
      const result = await authService.signUpWithEmail(params);
      if (result.ok && result.user && !result.requiresEmailConfirmation) {
        await hydrateCloudUser(result.user);
      }
      return result;
    },
    [hydrateCloudUser]
  );

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      const result = await authService.signInWithEmail(email, password);
      if (result.ok && result.user) {
        await hydrateCloudUser(result.user);
      }
      return result;
    },
    [hydrateCloudUser]
  );

  const signInWithGoogle = useCallback(
    async (redirectTo?: string): Promise<AuthResult> => {
      const result = await authService.signInWithGoogle(redirectTo);
      if (result.ok && result.user) {
        await hydrateCloudUser(result.user);
      }
      return result;
    },
    [hydrateCloudUser]
  );

  const sendPasswordReset = useCallback(async (email: string) => {
    return authService.sendPasswordReset(email);
  }, []);

  const updatePassword = useCallback(async (newPassword: string) => {
    const res = await authService.updatePassword(newPassword);
    if (res.ok) {
      setPasswordRecoveryActive(false);
    }
    return res;
  }, []);

  const dismissPasswordRecovery = useCallback(() => {
    setPasswordRecoveryActive(false);
  }, []);

  const signOutAccount = useCallback(async () => {
    const wasGuest = state.sessionMode === 'guest';
    const wasCloud = state.authSession.mode === 'cloud';

    if (wasGuest) {
      // Exiting Guest Demo must NEVER call Supabase Auth or wipe Guest Demo data
      const loaded = storage.loadSnapshot('personal');
      skipNextSyncRef.current = true;
      dispatch({
        type: 'REPLACE_SNAPSHOT',
        snapshot: loaded.snapshot,
        sessionMode: 'personal',
        diagnostic: loaded.diagnostic,
      });
      return;
    }

    lastHydratedUserIdRef.current = null;
    setNeedsCloudOnboarding(false);
    setPasswordRecoveryActive(false);
    syncManager.resetForUser(null);

    if (wasCloud) {
      await authService.signOut();
    }

    skipNextSyncRef.current = true;
    dispatch({
      type: 'SET_AUTH_SESSION',
      authSession: {
        ...state.authSession,
        mode: 'local',
        isAuthenticated: false,
        lastActiveAt: new Date().toISOString(),
      },
    });
  }, [storage, state.sessionMode, state.authSession]);

  const syncNow = useCallback(async () => {
    if (state.sessionMode === 'guest') return;
    if (state.authSession.mode !== 'cloud' || !state.authSession.isAuthenticated) return;
    await syncManager.flushNow();
    await syncManager.pullDeltaNow(state.authSession.userId, stateRef.current);
  }, [state.sessionMode, state.authSession]);

  const loginWithLocalEmail = useCallback(
    (email: string, password: string): { ok: boolean; error?: string } => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !cleanEmail.includes('@')) {
        return { ok: false, error: 'Enter a valid email address.' };
      }
      if (!password || password.length < 4) {
        return { ok: false, error: 'Enter your password (at least 4 characters).' };
      }

      storage.setActiveScope('personal');
      const { snapshot: personalSnap, diagnostic } = storage.loadSnapshot('personal');
      const storedEmail = personalSnap.authSession.email?.toLowerCase();
      const storedDigest = personalSnap.authSession.credentialDigest;
      const incomingDigest = deriveLocalCredentialDigest(cleanEmail, password);

      if (storedEmail && storedEmail !== cleanEmail && personalSnap.settings.hasCompletedOnboarding) {
        return {
          ok: false,
          error: `Local prototype account on this device belongs to ${personalSnap.authSession.email}.`,
        };
      }

      if (storedDigest && storedDigest !== incomingDigest) {
        return { ok: false, error: 'Password does not match the saved local profile.' };
      }

      const nowIso = new Date().toISOString();
      const displayName =
        personalSnap.settings.name && personalSnap.settings.name !== 'Athlete'
          ? personalSnap.settings.name
          : cleanEmail.split('@')[0];

      const nextSnapshot: KineticPersistedSnapshot = {
        ...personalSnap,
        settings: {
          ...personalSnap.settings,
          name: displayName,
        },
        authSession: {
          ...personalSnap.authSession,
          userId: personalSnap.authSession.userId || `local-${cleanEmail}`,
          mode: 'local',
          provider: 'email',
          displayName,
          email: cleanEmail,
          credentialDigest: storedDigest || incomingDigest,
          isAuthenticated: true,
          lastActiveAt: nowIso,
        },
      };

      storage.saveSnapshot(nextSnapshot, 'personal');
      dispatch({
        type: 'REPLACE_SNAPSHOT',
        snapshot: nextSnapshot,
        sessionMode: 'personal',
        diagnostic,
      });
      return { ok: true };
    },
    [storage]
  );

  const loginWithGooglePrototype = useCallback(
    (displayName: string, email: string) => {
      storage.setActiveScope('personal');
      const { snapshot: personalSnap, diagnostic } = storage.loadSnapshot('personal');
      const nowIso = new Date().toISOString();
      const cleanName = displayName.trim() || 'Athlete';
      const cleanEmail = email.trim().toLowerCase();

      const nextSnapshot: KineticPersistedSnapshot = {
        ...personalSnap,
        settings: {
          ...personalSnap.settings,
          name:
            personalSnap.settings.hasCompletedOnboarding && personalSnap.settings.name !== 'Athlete'
              ? personalSnap.settings.name
              : cleanName,
          hasCompletedOnboarding: true,
        },
        authSession: {
          ...personalSnap.authSession,
          userId: `google-proto-${cleanEmail}`,
          mode: 'local',
          provider: 'google-prototype',
          displayName: cleanName,
          email: cleanEmail,
          isAuthenticated: true,
          lastActiveAt: nowIso,
        },
      };

      storage.saveSnapshot(nextSnapshot, 'personal');
      dispatch({
        type: 'REPLACE_SNAPSHOT',
        snapshot: nextSnapshot,
        sessionMode: 'personal',
        diagnostic,
      });
    },
    [storage]
  );

  const enterGuestMode = useCallback(
    (resetDemo: boolean = true) => {
      skipNextSyncRef.current = true;
      if (resetDemo) {
        const freshGuest = storage.resetGuestDemoSnapshot();
        dispatch({
          type: 'REPLACE_SNAPSHOT',
          snapshot: freshGuest,
          sessionMode: 'guest',
          diagnostic: storage.getDiagnostic(),
        });
        return;
      }
      const loaded = storage.loadSnapshot('guest');
      dispatch({
        type: 'REPLACE_SNAPSHOT',
        snapshot: loaded.snapshot,
        sessionMode: 'guest',
        diagnostic: loaded.diagnostic,
      });
    },
    [storage]
  );

  const exitGuestToPersonal = useCallback(() => {
    skipNextSyncRef.current = true;
    const loaded = storage.loadSnapshot('personal');
    dispatch({
      type: 'REPLACE_SNAPSHOT',
      snapshot: loaded.snapshot,
      sessionMode: 'personal',
      diagnostic: loaded.diagnostic,
    });
  }, [storage]);

  const signOut = useCallback(() => {
    if (state.sessionMode === 'guest') {
      exitGuestToPersonal();
      return;
    }
    if (state.authSession.mode === 'cloud') {
      void signOutAccount();
      return;
    }
    skipNextSyncRef.current = true;
    dispatch({
      type: 'SET_AUTH_SESSION',
      authSession: {
        ...state.authSession,
        isAuthenticated: false,
        lastActiveAt: new Date().toISOString(),
      },
    });
  }, [state.sessionMode, state.authSession, exitGuestToPersonal, signOutAccount]);

  const hasExistingPersonalProfile = useCallback(() => {
    const { snapshot } = storage.loadSnapshot('personal');
    // Restore scope back if we were browsing guest
    storage.setActiveScope(state.sessionMode);
    return Boolean(snapshot.settings.hasCompletedOnboarding || snapshot.workouts.length > 0);
  }, [storage, state.sessionMode]);

  const addCustomExercise = useCallback(
    (input: CreateCustomExerciseInput) => {
      const created = createCustomExerciseRecord(input);
      dispatch({ type: 'SET_EXERCISES', exercises: [...state.exercises, created] });
      return created;
    },
    [state.exercises]
  );

  const updateExercise = useCallback(
    (exerciseId: string, patch: Partial<Exercise>) => {
      dispatch({
        type: 'SET_EXERCISES',
        exercises: updateExerciseInCatalog(state.exercises, exerciseId, patch),
      });
    },
    [state.exercises]
  );

  const deleteCustomExercise = useCallback(
    (exerciseId: string) => {
      const res = deleteCustomExerciseFromCatalog(state.exercises, exerciseId);
      if (res.deleted) {
        if (state.sessionMode === 'personal' && state.authSession.mode === 'cloud') {
          syncManager.recordSoftDelete('exercises', exerciseId);
        }
        dispatch({ type: 'SET_EXERCISES', exercises: res.exercises });
      }
      return res.deleted;
    },
    [state.exercises, state.sessionMode, state.authSession.mode]
  );

  const commitCompletedWorkout = useCallback(
    (workout: Workout) => {
      const detection = detectNewRecordsForWorkout(
        workout,
        state.workouts,
        state.settings.preferredUnit
      );
      const nextWorkouts = deduplicateById([detection.annotatedWorkout, ...state.workouts]);
      dispatch({ type: 'SET_WORKOUTS', workouts: nextWorkouts });

      const matchedPlanned = state.plannedWorkouts.find(
        (p) =>
          p.id === workout.plannedWorkoutId ||
          (p.date === workout.date && p.status === 'planned')
      );
      if (matchedPlanned) {
        const nextPlanned = state.plannedWorkouts.map((p) =>
          p.id === matchedPlanned.id
            ? {
                ...p,
                status: 'completed' as const,
                completedWorkoutId: detection.annotatedWorkout.id,
              }
            : p
        );
        dispatch({ type: 'SET_PLANNED_WORKOUTS', plannedWorkouts: nextPlanned });
      }

      return {
        savedWorkout: detection.annotatedWorkout,
        newRecords: detection.newRecords,
      };
    },
    [state.workouts, state.settings.preferredUnit, state.plannedWorkouts]
  );

  const deleteWorkout = useCallback(
    (workoutId: string) => {
      if (state.sessionMode === 'personal' && state.authSession.mode === 'cloud') {
        syncManager.recordSoftDelete('workouts', workoutId);
      }
      dispatch({
        type: 'SET_WORKOUTS',
        workouts: state.workouts.filter((w) => w.id !== workoutId),
      });
    },
    [state.workouts, state.sessionMode, state.authSession.mode]
  );

  const saveTemplate = useCallback(
    (template: WorkoutTemplate) => {
      dispatch({
        type: 'SET_TEMPLATES',
        templates: deduplicateById([
          ...state.templates.filter((t) => t.id !== template.id),
          template,
        ]),
      });
    },
    [state.templates]
  );

  const deleteTemplate = useCallback(
    (templateId: string) => {
      if (state.sessionMode === 'personal' && state.authSession.mode === 'cloud') {
        syncManager.recordSoftDelete('workout_templates', templateId);
      }
      dispatch({
        type: 'SET_TEMPLATES',
        templates: state.templates.filter((t) => t.id !== templateId),
      });
    },
    [state.templates, state.sessionMode, state.authSession.mode]
  );

  const activateProgram = useCallback(
    (programId: string) => {
      const res = activateTrainingProgram(state.programs, programId, state.weeklySchedule);
      dispatch({
        type: 'SET_PROGRAMS_AND_SCHEDULE',
        programs: res.programs,
        weeklySchedule: res.weeklySchedule,
      });
    },
    [state.programs, state.weeklySchedule]
  );

  const updateWeeklySchedule = useCallback((schedule: WeeklySchedule) => {
    dispatch({
      type: 'SET_WEEKLY_SCHEDULE',
      weeklySchedule: { ...schedule, updatedAt: new Date().toISOString() },
    });
  }, []);

  const upsertPlannedWorkout = useCallback(
    (planned: PlannedWorkout) => {
      dispatch({
        type: 'SET_PLANNED_WORKOUTS',
        plannedWorkouts: deduplicateById([
          ...state.plannedWorkouts.filter((p) => p.id !== planned.id),
          planned,
        ]),
      });
    },
    [state.plannedWorkouts]
  );

  const reschedulePlanned = useCallback(
    (plannedWorkoutId: string, newDate: string) => {
      dispatch({
        type: 'SET_PLANNED_WORKOUTS',
        plannedWorkouts: reschedulePlannedWorkout(
          state.plannedWorkouts,
          plannedWorkoutId,
          newDate
        ),
      });
    },
    [state.plannedWorkouts]
  );

  const upsertDayRecord = useCallback(
    (record: CalendarDayRecord) => {
      dispatch({
        type: 'SET_DAY_RECORDS',
        dayRecords: deduplicateById([
          ...state.dayRecords.filter((r) => r.date !== record.date && r.id !== record.id),
          record,
        ]),
      });
    },
    [state.dayRecords]
  );

  const addBodyMetric = useCallback(
    (metric: BodyMetric) => {
      dispatch({
        type: 'SET_BODY_METRICS',
        bodyMetrics: deduplicateById([metric, ...state.bodyMetrics]),
      });
    },
    [state.bodyMetrics]
  );

  const deleteBodyMetric = useCallback(
    (metricId: string) => {
      if (state.sessionMode === 'personal' && state.authSession.mode === 'cloud') {
        syncManager.recordSoftDelete('body_metrics', metricId);
      }
      dispatch({
        type: 'SET_BODY_METRICS',
        bodyMetrics: state.bodyMetrics.filter((m) => m.id !== metricId),
      });
    },
    [state.bodyMetrics, state.sessionMode, state.authSession.mode]
  );

  const saveActivity = useCallback(
    (activity: ActivityRecord) => {
      dispatch({
        type: 'SET_ACTIVITIES',
        activities: deduplicateById([activity, ...state.activities]),
      });
    },
    [state.activities]
  );

  const deleteActivity = useCallback(
    (activityId: string) => {
      dispatch({
        type: 'SET_ACTIVITIES',
        activities: state.activities.filter((a) => a.id !== activityId),
      });
    },
    [state.activities]
  );

  const toggleFavoriteExercise = useCallback(
    (exerciseId: string) => {
      const current = state.favoriteExerciseIds || [];
      const exists = current.includes(exerciseId);
      const next = exists
        ? current.filter((id) => id !== exerciseId)
        : [...current, exerciseId];
      if (exists && state.sessionMode === 'personal' && state.authSession.mode === 'cloud') {
        syncManager.recordSoftDelete('exercise_favorites', exerciseId);
      }
      dispatch({ type: 'SET_FAVORITE_EXERCISES', favoriteExerciseIds: next });
    },
    [state.favoriteExerciseIds, state.sessionMode, state.authSession.mode]
  );

  const exportJson = useCallback(() => {
    return storage.exportSnapshotJson(state);
  }, [storage, state]);

  const importJson = useCallback(
    (rawJson: string) => {
      const result = storage.importSnapshotJson(rawJson);
      if (result.valid && result.snapshot) {
        dispatch({
          type: 'REPLACE_SNAPSHOT',
          snapshot: result.snapshot,
          sessionMode: 'personal',
        });
      }
      return result;
    },
    [storage]
  );

  const resetAllData = useCallback(() => {
    const fresh = storage.clearAll();
    dispatch({
      type: 'REPLACE_SNAPSHOT',
      snapshot: fresh,
      sessionMode: 'personal',
      diagnostic: storage.getDiagnostic(),
    });
  }, [storage]);

  const value = useMemo<KineticStoreContextValue>(
    () => ({
      state,
      storage,
      isGuestMode: state.sessionMode === 'guest',
      authLoading,
      cloudAuthEnabled,
      passwordRecoveryActive,
      needsCloudOnboarding,
      syncState,
      updateSettings,
      updateProfileAndSyncWeight,
      updateAuthSession,
      completeOnboardingProfile,
      signUpWithEmail,
      signInWithEmail,
      signInWithGoogle,
      sendPasswordReset,
      updatePassword,
      dismissPasswordRecovery,
      signOutAccount,
      syncNow,
      loginWithLocalEmail,
      loginWithGooglePrototype,
      enterGuestMode,
      exitGuestToPersonal,
      signOut,
      hasExistingPersonalProfile,
      addCustomExercise,
      updateExercise,
      deleteCustomExercise,
      commitCompletedWorkout,
      deleteWorkout,
      saveTemplate,
      deleteTemplate,
      activateProgram,
      updateWeeklySchedule,
      upsertPlannedWorkout,
      reschedulePlanned,
      upsertDayRecord,
      addBodyMetric,
      deleteBodyMetric,
      saveActivity,
      deleteActivity,
      toggleFavoriteExercise,
      exportJson,
      importJson,
      resetAllData,
    }),
    [
      state,
      storage,
      authLoading,
      cloudAuthEnabled,
      passwordRecoveryActive,
      needsCloudOnboarding,
      syncState,
      updateSettings,
      updateProfileAndSyncWeight,
      updateAuthSession,
      completeOnboardingProfile,
      signUpWithEmail,
      signInWithEmail,
      signInWithGoogle,
      sendPasswordReset,
      updatePassword,
      dismissPasswordRecovery,
      signOutAccount,
      syncNow,
      loginWithLocalEmail,
      loginWithGooglePrototype,
      enterGuestMode,
      exitGuestToPersonal,
      signOut,
      hasExistingPersonalProfile,
      addCustomExercise,
      updateExercise,
      deleteCustomExercise,
      commitCompletedWorkout,
      deleteWorkout,
      saveTemplate,
      deleteTemplate,
      activateProgram,
      updateWeeklySchedule,
      upsertPlannedWorkout,
      reschedulePlanned,
      upsertDayRecord,
      addBodyMetric,
      deleteBodyMetric,
      saveActivity,
      deleteActivity,
      toggleFavoriteExercise,
      exportJson,
      importJson,
      resetAllData,
    ]
  );

  return <KineticStoreContext.Provider value={value}>{children}</KineticStoreContext.Provider>;
};

export function useKineticStore(): KineticStoreContextValue {
  const ctx = useContext(KineticStoreContext);
  if (!ctx) {
    throw new Error('useKineticStore must be used inside <KineticStoreProvider>.');
  }
  return ctx;
}

export function useDashboardMetrics(): DashboardSnapshot {
  const { state } = useKineticStore();
  return useMemo(
    () =>
      buildDashboardSnapshot({
        workouts: state.workouts,
        plannedWorkouts: state.plannedWorkouts,
        dayRecords: state.dayRecords,
        schedule: state.weeklySchedule,
        personalRecords: state.personalRecords,
        targetUnit: state.settings.preferredUnit,
      }),
    [
      state.workouts,
      state.plannedWorkouts,
      state.dayRecords,
      state.weeklySchedule,
      state.personalRecords,
      state.settings.preferredUnit,
    ]
  );
}

export function useWeeklyAdherenceMetrics(): WeeklyAdherenceMetrics {
  const { state } = useKineticStore();
  return useMemo(
    () =>
      getWeeklyAdherence({
        workouts: state.workouts,
        plannedWorkouts: state.plannedWorkouts,
        dayRecords: state.dayRecords,
        schedule: state.weeklySchedule,
        weeklyTarget: state.settings.weeklyWorkoutTarget,
      }),
    [
      state.workouts,
      state.plannedWorkouts,
      state.dayRecords,
      state.weeklySchedule,
      state.settings.weeklyWorkoutTarget,
    ]
  );
}

export function useCalendarStatistics(): CalendarStatistics {
  const { state } = useKineticStore();
  return useMemo(
    () =>
      calculateCalendarStatistics(
        state.workouts,
        state.plannedWorkouts,
        state.dayRecords,
        state.weeklySchedule
      ),
    [state.workouts, state.plannedWorkouts, state.dayRecords, state.weeklySchedule]
  );
}

export function useMuscleReadiness(): Record<AnatomicalMuscle, MusclePeriodStatus> {
  const { state } = useKineticStore();
  return useMemo(
    () =>
      calculatePeriodAnatomy(state.workouts, {
        catalog: state.exercises,
        targetUnit: state.settings.preferredUnit,
      }),
    [state.workouts, state.exercises, state.settings.preferredUnit]
  );
}
