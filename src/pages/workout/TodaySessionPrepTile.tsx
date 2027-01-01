import React from 'react';
import { Dumbbell, Layers, Play, SlidersHorizontal } from 'lucide-react';
import { KineticTile } from '../../components/kinetic';
import { ArrowUpRightThin } from '../../components/FeatureIcons';
import { PreparedWorkoutPlan } from '../../domain/engines/workoutPrepEngine';

export interface TodaySessionPrepTileProps {
  plan: PreparedWorkoutPlan;
  muscleGroupsCount: number;
  isScheduledToday: boolean;
  hasActiveSession: boolean;
  activeSessionName?: string;
  onBeginWorkout: () => void;
  onResumeWorkout: () => void;
  onOpenPreparation: () => void;
}

export const TodaySessionPrepTile: React.FC<TodaySessionPrepTileProps> = ({
  plan,
  muscleGroupsCount,
  isScheduledToday,
  hasActiveSession,
  activeSessionName,
  onBeginWorkout,
  onResumeWorkout,
  onOpenPreparation,
}) => {
  const splitLabel =
    plan.category === 'upper'
      ? 'Strength · Push / Pull'
      : plan.category === 'lower'
        ? 'Strength · Lower Chain'
        : plan.category === 'cardio'
          ? 'Conditioning · Core'
          : plan.category === 'full_body'
            ? 'Strength · Full Body'
            : 'Custom · Athlete Sequence';

  const statusEyebrow = hasActiveSession
    ? 'ACTIVE SESSION IN PROGRESS'
    : plan.isModified
      ? "TODAY'S SESSION · MODIFIED"
      : isScheduledToday
        ? "TODAY'S SESSION · SCHEDULED"
        : "TODAY'S SESSION";

  const totalTargetSets = plan.exercises.reduce(
    (sum, item) => sum + Math.max(0, item.targetSets || 0),
    0
  );
  const focusGroups = Array.from(new Set(plan.exercises.map((e) => e.muscleGroup))).slice(0, 3);

  return (
    <KineticTile
      tileId="workout.session-hero"
      layoutId="spatial-workout.session-hero"
      slotRole="primary"
      surface="elevated"
      elevation="front"
      rim="bright"
      specularBloom
      diagonalFacet
      entranceIndex={0}
      className="rounded-[20px] lg:col-span-5 lg:row-span-2"
      contentClassName="p-5 sm:p-5 xl:p-6 flex flex-col justify-between gap-4 sm:gap-3.5"
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 text-[10.5px] uppercase tracking-[0.22em] text-white/[0.58]">
            {hasActiveSession && (
              <span className="w-1.5 h-1.5 rounded-full bg-[#f6f5f2] shadow-[0_0_8px_rgba(255,255,255,0.85)] animate-pulse" />
            )}
            <span>{statusEyebrow}</span>
          </span>

          <button
            type="button"
            onClick={onOpenPreparation}
            className="kinetic-pill-smoked inline-flex items-center gap-2 rounded-full px-4 py-2 text-[12.5px] font-medium text-[#ecebe5] hover:text-white min-h-[44px] sm:min-h-[36px] shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/75"
          >
            <SlidersHorizontal className="w-[15px] h-[15px] text-white/[0.78]" />
            <span>Prepare</span>
          </button>
        </div>

        <div>
          <h2 className="text-[1.8rem] sm:text-[2.15rem] xl:text-[2.3rem] font-normal tracking-[-0.025em] text-[#f5f4f0] leading-[1.02]">
            {hasActiveSession ? activeSessionName || plan.name : plan.name}
          </h2>
          <p className="mt-1 text-[13px] font-light text-[#cfceca]">
            {splitLabel}
          </p>
          {plan.description && (
            <p className="mt-0.5 text-[12px] font-light text-white/[0.45] truncate">
              {plan.description}
            </p>
          )}
        </div>

        {/* 3-Column Tabular Baseline Metrics */}
        <div className="grid grid-cols-3 gap-3 py-3 border-t border-b border-white/[0.10]">
          <div>
            <div className="text-[1.5rem] sm:text-[1.8rem] font-light tabular-nums text-[#f5f4f0] leading-none">
              {String(plan.exercises.length).padStart(2, '0')}
            </div>
            <div className="mt-1 text-[11px] text-white/[0.5] tracking-[0.04em]">
              Exercises
            </div>
          </div>

          <div>
            <div className="text-[1.5rem] sm:text-[1.8rem] font-light tabular-nums text-[#f5f4f0] leading-none">
              {String(muscleGroupsCount).padStart(2, '0')}
            </div>
            <div className="mt-1 text-[11px] text-white/[0.5] tracking-[0.04em]">
              Muscle Groups
            </div>
          </div>

          <div>
            <div className="text-[1.5rem] sm:text-[1.8rem] font-light tabular-nums text-[#f5f4f0] leading-none">
              {plan.estimatedDurationMinutes}{' '}
              <span className="text-[0.9rem] text-white/[0.62]">min</span>
            </div>
            <div className="mt-1 text-[11px] text-white/[0.5] tracking-[0.04em]">
              Est. Duration
            </div>
          </div>
        </div>
      </div>

      {/* Summary line tucked directly above primary CTA (zero vertical void) */}
      <div className="space-y-2.5">
        {plan.exercises.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11.5px] text-white/[0.58]">
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Layers className="w-3.5 h-3.5 text-white/[0.45]" />
              <span>
                <strong className="font-normal text-[#f2f1ed]">{totalTargetSets}</strong> target sets queued
              </span>
            </span>
            {focusGroups.length > 0 && (
              <span className="inline-flex items-center gap-1.5 truncate">
                <Dumbbell className="w-3.5 h-3.5 text-white/[0.45] shrink-0" />
                <span className="truncate">{focusGroups.join(' · ')}</span>
              </span>
            )}
          </div>
        )}

        <div className="flex flex-col gap-2">
          {hasActiveSession ? (
            <>
              <button
                type="button"
                onClick={onResumeWorkout}
                className="kinetic-cta-bezel group w-full rounded-full p-[3.5px] cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/80"
              >
                <span className="kinetic-cta-bezel-inner relative z-10 flex w-full items-center justify-center gap-3 rounded-full px-6 py-2.5 text-[13.5px] font-medium tracking-[0.02em] text-[#0a0a09] leading-none min-h-[48px] md:min-h-[42px]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#0a0a09] animate-pulse" aria-hidden="true" />
                  <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                  <span>Resume workout</span>
                  <ArrowUpRightThin className="kinetic-arrow w-4 h-4 text-[#0a0a09] shrink-0" />
                </span>
              </button>
              <button
                type="button"
                onClick={onOpenPreparation}
                className="kinetic-pill-smoked inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-2 text-[12px] font-normal text-[#e8e7e1] hover:text-white min-h-[44px] md:min-h-[36px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/75"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-white/[0.65]" />
                <span>Prepare next session</span>
              </button>
            </>
          ) : plan.exercises.length > 0 ? (
            <button
              type="button"
              onClick={onBeginWorkout}
              className="kinetic-cta-bezel group w-full rounded-full p-[3.5px] cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/80"
            >
              <span className="kinetic-cta-bezel-inner relative z-10 flex w-full items-center justify-center gap-3 rounded-full px-6 py-2.5 text-[13.5px] font-medium tracking-[0.02em] text-[#0a0a09] leading-none min-h-[48px] md:min-h-[42px]">
                <span>Begin workout</span>
                <ArrowUpRightThin className="kinetic-arrow w-4 h-4 text-[#0a0a09] shrink-0" />
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenPreparation}
              className="kinetic-cta-bezel group w-full rounded-full p-[3.5px] cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/80"
            >
              <span className="kinetic-cta-bezel-inner relative z-10 flex w-full items-center justify-center gap-3 rounded-full px-6 py-2.5 text-[13.5px] font-medium tracking-[0.02em] text-[#0a0a09] leading-none min-h-[48px] md:min-h-[42px]">
                <span>Select template or add exercises</span>
                <ArrowUpRightThin className="kinetic-arrow w-4 h-4 text-[#0a0a09] shrink-0" />
              </span>
            </button>
          )}
        </div>
      </div>
    </KineticTile>
  );
};
