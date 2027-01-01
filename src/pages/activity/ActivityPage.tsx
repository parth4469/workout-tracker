import React, { useMemo, useState } from 'react';
import {
  Activity,
  Flame,
  Footprints,
  MapPin,
  Navigation,
  ShieldCheck,
  Timer,
} from 'lucide-react';
import { KineticTile, SectionStage } from '../../components/kinetic';
import { ArrowUpRightThin } from '../../components/FeatureIcons';
import { useActiveSession, useKineticStore } from '../../store';
import { useKineticRouter } from '../../router/KineticRouter';
import {
  activityDataProvider,
  summarizeRecordedWorkoutTime,
} from '../../services/activity/activityProvider';
import { calculateWorkoutCalories } from '../../domain/engines/calorieEngine';
import {
  formatDurationHuman,
  formatNumber,
  formatPace,
  getTodayDateString,
} from '../../utils/formatters';

const DAILY_STEP_GOAL = 10000;

export const ActivityPage: React.FC = () => {
  const { state } = useKineticStore();
  const { activeSession, hasActiveSession } = useActiveSession();
  const { navigate } = useKineticRouter();
  const [locationNoticeOpen, setLocationNoticeOpen] = useState(false);

  const todayKey = getTodayDateString();
  const providerState = activityDataProvider.state;

  const activitySummary = useMemo(
    () => activityDataProvider.getDay(todayKey, state.workouts, state.activities),
    [todayKey, state.workouts, state.activities]
  );

  // Real biometric calorie sum from today's completed workouts + live active session if today
  const todayWorkoutKcal = useMemo(() => {
    const todayWorkouts = state.workouts.filter(
      (w) => w && w.status !== 'cancelled' && w.date === todayKey
    );
    const workoutsForBurn = [...todayWorkouts];
    if (
      activeSession &&
      activeSession.workout.date === todayKey &&
      !workoutsForBurn.some((w) => w.id === activeSession.workout.id)
    ) {
      workoutsForBurn.push(activeSession.workout);
    }

    const totalTenths = workoutsForBurn.reduce((sum, w) => {
      const breakdown = calculateWorkoutCalories(
        w,
        state.exercises,
        state.settings,
        state.bodyMetrics
      );
      return sum + Math.round(breakdown.totalCalories * 10);
    }, 0);

    return totalTenths / 10;
  }, [state.workouts, activeSession, todayKey, state.exercises, state.settings, state.bodyMetrics]);

  const todayWorkoutSeconds = useMemo(
    () => summarizeRecordedWorkoutTime(todayKey, state.workouts),
    [todayKey, state.workouts]
  );

  const totalActiveSeconds =
    todayWorkoutSeconds + (activitySummary.activeMinutes ? activitySummary.activeMinutes * 60 : 0);

  const stepsCount = activitySummary.steps;
  const hasSteps = typeof stepsCount === 'number' && stepsCount > 0;
  const stepPct = hasSteps ? Math.min(100, Math.round((stepsCount / DAILY_STEP_GOAL) * 100)) : 0;

  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference * (1 - stepPct / 100);

  const distanceMeters = activitySummary.distance;
  const hasDistance = typeof distanceMeters === 'number' && distanceMeters > 0;
  const distanceKmText = hasDistance ? (distanceMeters / 1000).toFixed(2) : '—';

  const paceText =
    hasDistance && activitySummary.averagePace
      ? formatPace(distanceMeters, Math.round(activitySummary.averagePace * (distanceMeters / 1000)))
      : '--:-- /km';

  const sourceLabel =
    providerState === 'not-connected'
      ? 'Web Preview · Not Connected'
      : providerState === 'unavailable'
        ? 'Native Sensor Unavailable'
        : 'Connected';

  const sourceChip = (
    <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.15] bg-white/[0.04] px-3.5 py-1.5 text-[11px] uppercase tracking-[0.14em] text-[#cfceca] min-h-[36px]">
      <span
        className="w-1.5 h-1.5 rounded-full bg-white/[0.45]"
        aria-hidden="true"
      />
      <span>{sourceLabel}</span>
    </span>
  );

  return (
    <SectionStage
      stageId="stage.activity"
      eyebrow={`DAILY ACTIVITY // ${todayKey}`}
      title="Daily Activity."
      subtitle="Steps, route readiness and biometric daily burn."
      actionSlot={sourceChip}
      compact
    >
      <div className="space-y-4">
        {/* 1. Daily Steps Hero Tile */}
        <KineticTile
          tileId="activity.steps-hero"
          slotRole="primary"
          surface="elevated"
          elevation="front"
          rim="bright"
          specularBloom
          entranceIndex={0}
          className="rounded-[20px]"
          contentClassName="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5"
        >
          <div className="flex items-center gap-4 sm:gap-6 min-w-0">
            <div className="relative w-[88px] h-[88px] sm:w-[96px] sm:h-[96px] shrink-0">
              <svg viewBox="0 0 96 96" className="w-full h-full -rotate-90 overflow-visible">
                <circle
                  cx="48"
                  cy="48"
                  r={ringRadius}
                  fill="none"
                  stroke="rgba(255,255,255,0.10)"
                  strokeWidth="5"
                />
                <circle
                  cx="48"
                  cy="48"
                  r={ringRadius}
                  fill="none"
                  stroke="#f5f4f0"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringDashOffset}
                  className="transition-[stroke-dashoffset] duration-300"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <Footprints className="w-4 h-4 text-white/[0.62] mb-0.5" />
                <span className="text-[11px] tabular-nums text-white/[0.55]">
                  {hasSteps ? `${stepPct}%` : '—'}
                </span>
              </div>
            </div>

            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10.5px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
                  DAILY STEPS
                </span>
                <span className="rounded-full border border-white/[0.14] bg-white/[0.04] px-2.5 py-0.5 text-[10px] uppercase tracking-[0.12em] text-[#cfceca]">
                  {hasSteps ? 'Synced' : 'Not connected'}
                </span>
              </div>

              <div className="flex items-baseline gap-2">
                <span className="text-[2.15rem] sm:text-[2.6rem] font-light tabular-nums text-[#f5f4f0] leading-none">
                  {hasSteps ? formatNumber(stepsCount, 0) : '—'}
                </span>
                <span className="text-[13px] tabular-nums text-[var(--text-muted)]">
                  / {formatNumber(DAILY_STEP_GOAL, 0)} goal
                </span>
              </div>

              <p className="text-[12.5px] font-light text-[var(--k-silver-500)] max-w-[48ch] leading-snug">
                {hasSteps
                  ? 'Recorded daily movement paired with your active workouts.'
                  : 'Connect Health Connect or native step sensors in the mobile build to stream verified steps without guesswork.'}
              </p>
            </div>
          </div>

          {hasActiveSession && (
            <button
              type="button"
              onClick={() => navigate('/app/workout/active')}
              className="kinetic-pill-smoked shrink-0 inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-[12.5px] text-[#f3f2ee] min-h-[44px]"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--signal-active)] animate-pulse" />
              <span>Return to Live Workout</span>
              <ArrowUpRightThin className="w-3.5 h-3.5" />
            </button>
          )}
        </KineticTile>

        {/* 2. Paired 2-Up Bento Row: Distance + Calories Burned */}
        <div className="grid grid-cols-2 gap-3.5 md:gap-4">
          <KineticTile
            tileId="activity.distance"
            slotRole="metric"
            surface="graphite"
            elevation="workspace"
            rim="default"
            entranceIndex={1}
            className="rounded-[18px]"
            contentClassName="p-4 sm:p-5 flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] sm:text-[10.5px] uppercase tracking-[0.2em] text-[var(--text-muted)] truncate">
                DISTANCE
              </span>
              <Navigation className="w-3.5 h-3.5 text-white/[0.5] shrink-0" />
            </div>

            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-[1.65rem] sm:text-[2.15rem] font-light tabular-nums text-[#f5f4f0] leading-none">
                  {distanceKmText}
                </span>
                <span className="text-[12.5px] text-[var(--text-muted)]">km</span>
              </div>
              <p className="mt-1.5 text-[11.5px] font-light text-[var(--text-muted)] leading-snug">
                {hasDistance ? 'Logged route distance' : 'Ready for GPS tracks'}
              </p>
            </div>
          </KineticTile>

          <KineticTile
            tileId="activity.calories"
            slotRole="metric"
            surface="graphite"
            elevation="workspace"
            rim="default"
            entranceIndex={2}
            className="rounded-[18px]"
            contentClassName="p-4 sm:p-5 flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] sm:text-[10.5px] uppercase tracking-[0.2em] text-[var(--text-muted)] truncate">
                WORKOUT BURN
              </span>
              <Flame className="w-3.5 h-3.5 text-white/[0.5] shrink-0" />
            </div>

            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-[1.65rem] sm:text-[2.15rem] font-light tabular-nums text-[#f5f4f0] leading-none">
                  {formatNumber(todayWorkoutKcal, 1)}
                </span>
                <span className="text-[12.5px] text-[var(--text-muted)]">kcal</span>
              </div>
              <p className="mt-1.5 text-[11.5px] font-light text-[var(--text-muted)] leading-snug tabular-nums">
                {activitySummary.activeCalories
                  ? `Step / NEAT: ${formatNumber(activitySummary.activeCalories, 0)} kcal`
                  : 'Step / NEAT Burn: Pending sync'}
              </p>
            </div>
          </KineticTile>
        </div>

        {/* 3. Pace & Active Time Strip */}
        <KineticTile
          tileId="activity.pace-time"
          slotRole="metric"
          surface="obsidian"
          elevation="workspace"
          rim="subtle"
          entranceIndex={3}
          contentClassName="p-4 sm:p-5 grid grid-cols-3 gap-3 divide-x divide-white/[0.08]"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
              <Activity className="w-3 h-3 shrink-0" />
              <span className="truncate">Pace</span>
            </div>
            <div className="mt-1.5 text-[1.1rem] sm:text-[1.35rem] font-light tabular-nums text-[#f3f2ee] truncate">
              {paceText}
            </div>
          </div>

          <div className="pl-3 sm:pl-5 min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
              <Timer className="w-3 h-3 shrink-0" />
              <span className="truncate">Active Time</span>
            </div>
            <div className="mt-1.5 text-[1.1rem] sm:text-[1.35rem] font-light tabular-nums text-[#f3f2ee] truncate">
              {totalActiveSeconds > 0 ? formatDurationHuman(totalActiveSeconds) : '0m'}
            </div>
          </div>

          <div className="pl-3 sm:pl-5 min-w-0">
            <div className="text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)] truncate">
              Sessions
            </div>
            <div className="mt-1.5 text-[1.1rem] sm:text-[1.35rem] font-light tabular-nums text-[#f3f2ee]">
              {activitySummary.workoutSessions}
            </div>
          </div>
        </KineticTile>

        {/* 4. Route Map Container Tile (Reserved for MapLibre GL JS + OpenFreeMap Dark) */}
        <KineticTile
          tileId="activity.route-map"
          slotRole="panel"
          surface="obsidian"
          elevation="workspace"
          rim="default"
          entranceIndex={4}
          className="rounded-[20px]"
          contentClassName="p-5 space-y-3.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-[10px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
                OUTDOOR ROUTE // GPS MAP
              </span>
              <h2 className="text-[1.15rem] font-normal text-[#f3f2ee] mt-0.5">
                Route Canvas
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setLocationNoticeOpen((v) => !v)}
              className="kinetic-cta-bezel rounded-full p-[3px] cursor-pointer"
            >
              <span className="kinetic-cta-bezel-inner inline-flex items-center gap-2 rounded-full px-4 py-2 text-[12.5px] font-medium text-[#0a0a09] min-h-[40px]">
                <MapPin className="w-3.5 h-3.5 text-[#0a0a09]" />
                <span>{locationNoticeOpen ? 'Hide Location Info' : 'Connect Location'}</span>
              </span>
            </button>
          </div>

          <div
            data-map-container="kinetic-route-map"
            className="relative min-h-[220px] sm:min-h-[280px] w-full rounded-[14px] border border-white/[0.10] bg-[#070709] overflow-hidden flex flex-col justify-between p-4"
          >
            {/* Subtle Monochrome Topographic / Coordinate Grid Placeholder */}
            <svg
              aria-hidden="true"
              viewBox="0 0 640 280"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.42]"
            >
              <defs>
                <pattern id="kinetic-coord-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path
                    d="M 40 0 L 0 0 0 40"
                    fill="none"
                    stroke="rgba(255,255,255,0.06)"
                    strokeWidth="1"
                  />
                </pattern>
              </defs>
              <rect width="640" height="280" fill="url(#kinetic-coord-grid)" />
              <path
                d="M -20 210 C 120 175, 220 235, 360 165 C 470 110, 560 140, 660 88"
                fill="none"
                stroke="rgba(255,255,255,0.10)"
                strokeWidth="1.2"
              />
              <path
                d="M -20 145 C 110 115, 250 175, 390 110 C 500 60, 575 88, 660 45"
                fill="none"
                stroke="rgba(255,255,255,0.07)"
                strokeWidth="1"
              />
              <circle cx="320" cy="140" r="3" fill="rgba(245,244,240,0.45)" />
              <circle cx="320" cy="140" r="14" fill="none" stroke="rgba(245,244,240,0.16)" />
            </svg>

            <div className="relative z-10 flex items-center justify-between gap-2">
              <span className="rounded-full border border-white/[0.14] bg-[#0c0c0e]/90 px-3 py-1 text-[10.5px] uppercase tracking-[0.14em] text-[#cfceca]">
                Standby · No Active GPS Track
              </span>
            </div>

            {locationNoticeOpen && (
              <div className="relative z-10 my-auto mx-auto max-w-md rounded-[12px] border border-white/[0.18] bg-[#0d0d0f]/95 backdrop-blur-md p-3.5 text-[12px] text-[#e0dfda] space-y-1.5">
                <div className="font-medium text-[#f5f4f0]">
                  Foreground Location &amp; Native Route Recording
                </div>
                <p className="font-light text-white/[0.68] leading-relaxed">
                  Kinetic requests location access only when you tap Start Route during an outdoor run or walk, computing live distance and pace via haversine coordinates without simulating synthetic trails.
                </p>
              </div>
            )}

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-white/[0.45]">
              <span>Awaiting route telemetry</span>
              <span>Map engine connects in Phase 3 · OpenFreeMap / © OSM</span>
            </div>
          </div>
        </KineticTile>

        {/* 5. Permissions & Data Sources Tile */}
        <KineticTile
          tileId="activity.permissions"
          slotRole="secondary"
          surface="graphite"
          elevation="workspace"
          rim="subtle"
          entranceIndex={5}
          contentClassName="p-4 sm:p-5 space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
              PERMISSIONS &amp; DATA SOURCES
            </span>
            <ShieldCheck className="w-4 h-4 text-white/[0.55]" />
          </div>

          <div className="divide-y divide-white/[0.08]">
            <div className="py-3 first:pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[13.5px] font-normal text-[#f2f1ed]">
                  Health Connect / Steps
                </div>
                <p className="text-[11.5px] font-light text-[var(--text-muted)] mt-0.5">
                  Reads verified daily step counts and active movement totals to pair NEAT with resistance training.
                </p>
              </div>
              <span className="shrink-0 self-start sm:self-center rounded-full border border-white/[0.14] bg-white/[0.04] px-3 py-1 text-[10.5px] uppercase tracking-[0.12em] text-[#cfceca]">
                {providerState === 'not-connected' ? 'Web Unavailable' : 'Not Connected'}
              </span>
            </div>

            <div className="py-3 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[13.5px] font-normal text-[#f2f1ed]">
                  Location / GPS
                </div>
                <p className="text-[11.5px] font-light text-[var(--text-muted)] mt-0.5">
                  Captures foreground outdoor route coordinates and distance strictly during active sessions you initiate.
                </p>
              </div>
              <span className="shrink-0 self-start sm:self-center rounded-full border border-white/[0.14] bg-white/[0.04] px-3 py-1 text-[10.5px] uppercase tracking-[0.12em] text-[#cfceca]">
                Ready for Capacitor
              </span>
            </div>
          </div>

          <div className="pt-2 border-t border-white/[0.08] flex items-center justify-between gap-3">
            <span className="text-[11.5px] text-[var(--text-muted)]">
              Transparent local-first data stewardship
            </span>
            <button
              type="button"
              onClick={() => navigate('/privacy')}
              className="kinetic-pill-smoked inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[12px] text-[#f2f1ed] hover:text-white min-h-[44px]"
            >
              <span>Privacy Policy</span>
              <ArrowUpRightThin className="w-3.5 h-3.5" />
            </button>
          </div>
        </KineticTile>
      </div>
    </SectionStage>
  );
};
