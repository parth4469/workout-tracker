import React, { useMemo } from 'react';
import { Flame, Footprints, User } from 'lucide-react';
import { KineticTile, SectionStage } from '../../components/kinetic';
import { ArrowUpRightThin } from '../../components/FeatureIcons';
import { useAuthModal } from '../../components/auth/AuthModalContext';
import { useKineticRouter } from '../../router/KineticRouter';
import {
  useActiveSession,
  useCalendarStatistics,
  useDashboardMetrics,
  useKineticStore,
  useMuscleReadiness,
  useWeeklyAdherenceMetrics,
} from '../../store';
import { compareWorkoutPeriods } from '../../domain/engines/analyticsEngine';
import { calculateWorkoutCalories } from '../../domain/engines/calorieEngine';
import { activityDataProvider } from '../../services/activity/activityProvider';
import { addDaysToDateKey, formatNumber } from '../../utils/formatters';
import { TodaySessionTile } from './TodaySessionTile';
import { WeeklyVolumeTile } from './WeeklyVolumeTile';
import { AnatomyReadinessTile } from './AnatomyReadinessTile';
import { ConsistencyTile } from './ConsistencyTile';
import { RecentActivityTile } from './RecentActivityTile';
import { WorkoutTemplate } from '../../domain/models/workout';

export const DashboardPage: React.FC = () => {
  const { state, isGuestMode, exitGuestToPersonal } = useKineticStore();
  const {
    activeSession,
    hasActiveSession,
    remoteActiveSession,
    resumeRemoteSession,
    dismissRemoteSession,
    startSession,
  } = useActiveSession();
  const { navigate } = useKineticRouter();
  const { openAuthModal } = useAuthModal();

  const dashboard = useDashboardMetrics();
  const adherence = useWeeklyAdherenceMetrics();
  const calendarStats = useCalendarStatistics();
  const muscleReadiness = useMuscleReadiness();

  const periodComparison = useMemo(() => {
    const today = dashboard.todayDate;
    const currStart = addDaysToDateKey(today, -6);
    const prevEnd = addDaysToDateKey(today, -7);
    const prevStart = addDaysToDateKey(today, -13);
    return compareWorkoutPeriods(
      state.workouts,
      currStart,
      today,
      prevStart,
      prevEnd,
      state.settings.preferredUnit
    );
  }, [state.workouts, dashboard.todayDate, state.settings.preferredUnit]);

  const todayActivity = useMemo(
    () => activityDataProvider.getDay(dashboard.todayDate, state.workouts, state.activities),
    [dashboard.todayDate, state.workouts, state.activities]
  );

  const todayWorkoutKcal = useMemo(() => {
    const todayWorkouts = state.workouts.filter(
      (w) => w && w.status !== 'cancelled' && w.date === dashboard.todayDate
    );
    const list = [...todayWorkouts];
    if (
      activeSession &&
      activeSession.workout.date === dashboard.todayDate &&
      !list.some((w) => w.id === activeSession.workout.id)
    ) {
      list.push(activeSession.workout);
    }
    const tenths = list.reduce((sum, w) => {
      const b = calculateWorkoutCalories(w, state.exercises, state.settings, state.bodyMetrics);
      return sum + Math.round(b.totalCalories * 10);
    }, 0);
    return tenths / 10;
  }, [state.workouts, activeSession, dashboard.todayDate, state.exercises, state.settings, state.bodyMetrics]);

  const handleLaunchTemplate = (template?: WorkoutTemplate) => {
    startSession({
      name: template?.name || 'Training Session',
      template,
    });
    navigate('/app/workout/active');
  };

  const athleteBadge = (
    <div className="flex flex-wrap items-center gap-2">
      {isGuestMode && (
        <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-[var(--signal-warning)]/40 bg-[var(--signal-warning)]/10 px-3 py-1.5 text-[11px] text-[#f3dfb0] min-h-[40px]">
          <span>DEMO · SANDBOX</span>
          <button
            type="button"
            onClick={() => openAuthModal('register-email')}
            className="underline underline-offset-2 hover:text-white font-medium min-h-[32px]"
          >
            Create personal
          </button>
          <span className="text-white/25">|</span>
          <button
            type="button"
            onClick={exitGuestToPersonal}
            className="hover:text-white min-h-[32px]"
          >
            Exit
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={() => navigate('/app/profile')}
        className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] hover:border-white/35 px-3.5 py-2 text-[12.5px] text-[#eae8e1] transition-colors min-h-[44px]"
      >
        <User className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
        <span className="truncate max-w-[180px] sm:max-w-none">{state.settings.name}</span>
        <span className="text-[11px] text-[var(--text-muted)] hidden sm:inline">
          · {state.settings.fitnessGoals?.[0] || 'Strength'}
        </span>
      </button>
    </div>
  );

  const hasSteps = typeof todayActivity.steps === 'number' && todayActivity.steps > 0;

  return (
    <SectionStage
      stageId="stage.dashboard"
      eyebrow={`KINETIC // ${dashboard.todayDate}`}
      title="Performance Desk."
      subtitle="Readiness telemetry, scheduled training and weekly load balance."
      actionSlot={athleteBadge}
      actionSlotClassName="hidden md:flex"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-5">
        {remoteActiveSession && !hasActiveSession && (
          <KineticTile
            tileId="dashboard.remote-active-handoff"
            surface="obsidian"
            elevation="workspace"
            rim="default"
            className="lg:col-span-12"
            contentClassName="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="space-y-0.5 min-w-0">
              <span className="text-[10px] uppercase tracking-[0.2em] text-[var(--text-muted)]">
                CROSS-DEVICE SESSION · {remoteActiveSession.deviceLabel || 'ANOTHER DEVICE'}
              </span>
              <p className="text-[14px] text-[#f3f2ee] font-normal truncate">
                {remoteActiveSession.state.workout.name || 'Active Workout'} is still in progress.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={dismissRemoteSession}
                className="kinetic-cta-ghost rounded-full border border-white/15 px-3.5 py-2 text-[12px] text-[var(--text-secondary)] hover:text-white min-h-[40px]"
              >
                Dismiss
              </button>
              <button
                type="button"
                onClick={() => {
                  resumeRemoteSession();
                  navigate('/app/workout/active');
                }}
                className="kinetic-cta-solid rounded-full bg-[#eae8e1] px-4 py-2 text-[12px] font-medium text-[#0a0a09] min-h-[40px]"
              >
                Resume here
              </button>
            </div>
          </KineticTile>
        )}

        <TodaySessionTile
          todayStatus={dashboard.todayStatus}
          templates={state.templates}
          hasActiveSession={hasActiveSession}
          activeSessionName={activeSession?.workout.name}
          onOpenTrainingRoom={() => navigate('/app/workout')}
          onStartTemplate={handleLaunchTemplate}
          onResumeActive={() => navigate('/app/workout/active')}
        />

        {/* Paired 2-up Bento Row on Mobile (< 1024px), dissolved cleanly into 12-col grid on Desktop */}
        <div className="grid grid-cols-2 gap-3.5 lg:contents">
          <WeeklyVolumeTile
            weeklyVolume={dashboard.weeklyVolume}
            dailyBars={dashboard.dailyBars}
            comparison={periodComparison}
            unit={state.settings.preferredUnit}
            onOpenAnalytics={() => navigate('/app/analytics')}
          />

          <ConsistencyTile
            adherence={adherence}
            calendarStats={calendarStats}
            onOpenCalendar={() => navigate('/app/calendar')}
          />
        </div>

        {/* Compact Daily Activity Summary Strip -> links to /app/activity */}
        <KineticTile
          tileId="dashboard.activity-summary"
          slotRole="metric"
          surface="obsidian"
          elevation="workspace"
          rim="subtle"
          entranceIndex={1}
          className="rounded-[18px] lg:col-span-6"
          contentClassName="p-4 sm:p-5 flex items-center justify-between gap-3"
        >
          <div className="min-w-0 space-y-1.5">
            <span className="block text-[10px] uppercase tracking-[0.2em] text-[var(--text-muted)]">
              DAILY ACTIVITY // TODAY
            </span>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-[13px] tabular-nums text-[#f2f1ed]">
                <Flame className="w-3.5 h-3.5 text-white/[0.6]" />
                <span>
                  <strong className="font-normal">{formatNumber(todayWorkoutKcal, 1)}</strong>{' '}
                  <span className="text-[11.5px] text-[var(--text-muted)]">kcal workout</span>
                </span>
              </div>
              <div className="inline-flex items-center gap-1.5 text-[13px] tabular-nums text-[#cfceca]">
                <Footprints className="w-3.5 h-3.5 text-white/[0.5]" />
                <span>
                  {hasSteps ? (
                    `${formatNumber(todayActivity.steps!, 0)} steps`
                  ) : (
                    <>
                      — <span className="text-[11.5px] text-[var(--text-muted)]">· Connect steps</span>
                    </>
                  )}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/app/activity')}
            aria-label="Open Daily Activity"
            className="kinetic-icon-circle w-11 h-11 rounded-full flex items-center justify-center text-[#eae8e1] hover:text-white shrink-0"
          >
            <ArrowUpRightThin className="kinetic-arrow w-4 h-4" />
          </button>
        </KineticTile>

        <AnatomyReadinessTile
          muscleReadiness={muscleReadiness}
          unit={state.settings.preferredUnit}
          onOpenAnatomy={() => navigate('/app/exercises')}
        />

        <RecentActivityTile
          workouts={dashboard.recentWorkouts}
          unit={state.settings.preferredUnit}
          onStartWorkout={() => handleLaunchTemplate()}
          onOpenAnalytics={() => navigate('/app/analytics')}
        />
      </div>
    </SectionStage>
  );
};
