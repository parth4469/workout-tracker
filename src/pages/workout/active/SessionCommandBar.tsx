import React from 'react';
import { ArrowLeft, Pause, Play, XCircle } from 'lucide-react';
import { KineticTile } from '../../../components/kinetic';
import { ArrowUpRightThin } from '../../../components/FeatureIcons';
import { useSessionElapsedSeconds } from '../../../store';
import { WeightUnit, Workout } from '../../../domain/models/workout';
import { calculateNormalizedWorkoutVolume } from '../../../domain/calculations/unitsAndMetrics';
import { formatNumber, formatSecondsToTime } from '../../../utils/formatters';

const ActiveElapsedClock: React.FC<{ isPaused: boolean }> = ({ isPaused }) => {
  const elapsedSeconds = useSessionElapsedSeconds();
  return (
    <span
      className={`text-[1.45rem] sm:text-[1.75rem] font-light tabular-nums leading-none ${
        isPaused ? 'text-white/[0.58]' : 'text-[#f5f4f0]'
      }`}
    >
      {formatSecondsToTime(elapsedSeconds)}
    </span>
  );
};

export interface SessionCommandBarProps {
  workout: Workout;
  isPaused: boolean;
  unit: WeightUnit;
  caloriesBurned?: number;
  onBackToTrainingRoom: () => void;
  onTogglePause: () => void;
  onRequestDiscard: () => void;
  onRequestFinish: () => void;
}

/**
 * Top live execution telemetry bar displaying isolated elapsed clock,
 * completed sets counter, normalized tonnage, live biometric calories & Finish CTA.
 */
export const SessionCommandBar: React.FC<SessionCommandBarProps> = ({
  workout,
  isPaused,
  unit,
  caloriesBurned = 0,
  onBackToTrainingRoom,
  onTogglePause,
  onRequestDiscard,
  onRequestFinish,
}) => {
  const totalPlannedSets = workout.exercises.reduce((sum, ex) => sum + ex.sets.length, 0);
  const completedSets = workout.totalSets;
  const normalizedVolume = calculateNormalizedWorkoutVolume(workout, unit);

  return (
    <KineticTile
      tileId="active.command-bar"
      slotRole="primary"
      surface="elevated"
      elevation="front"
      rim="bright"
      specularBloom
      animateEntrance={false}
      contentClassName="p-4 sm:px-6 sm:py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
    >
      {/* Left: Back Navigation & Active Session Identity */}
      <div className="flex flex-wrap items-center gap-2.5 sm:gap-4 min-w-0">
        <button
          type="button"
          onClick={onBackToTrainingRoom}
          className="kinetic-pill-smoked inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] text-[#e6e5df] hover:text-white min-h-[44px] sm:min-h-[36px] shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Training Room</span>
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                isPaused
                  ? 'bg-white/[0.45]'
                  : 'bg-[#f6f5f2] shadow-[0_0_8px_rgba(255,255,255,0.85)] animate-pulse'
              }`}
              aria-hidden="true"
            />
            <span className="text-[10px] uppercase tracking-[0.2em] text-white/[0.58] truncate">
              {isPaused ? 'SESSION PAUSED' : 'LIVE WORKOUT EXECUTION'}
            </span>
          </div>
          <h1 className="text-[1.2rem] sm:text-[1.45rem] font-normal tracking-[-0.02em] text-[#f5f4f0] truncate mt-0.5">
            {workout.name}
          </h1>
        </div>
      </div>

      {/* Center Telemetry Readouts */}
      <div className="grid grid-cols-4 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-7 border-y lg:border-y-0 border-white/[0.08] py-2.5 lg:py-0">
        <div className="min-w-0">
          <div className="text-[9px] sm:text-[9.5px] uppercase tracking-[0.14em] sm:tracking-[0.18em] text-white/[0.45] mb-1 truncate">
            Elapsed
          </div>
          <ActiveElapsedClock isPaused={isPaused} />
        </div>

        <div className="h-7 w-px bg-white/[0.09] hidden sm:block" aria-hidden="true" />

        <div className="min-w-0">
          <div className="text-[9px] sm:text-[9.5px] uppercase tracking-[0.14em] sm:tracking-[0.18em] text-white/[0.45] mb-1 truncate">
            Sets
          </div>
          <div className="text-[1.15rem] sm:text-[1.55rem] font-light tabular-nums text-[#f5f4f0] leading-none">
            {completedSets}
            <span className="text-[11px] sm:text-[13px] text-white/[0.48]">/{totalPlannedSets}</span>
          </div>
        </div>

        <div className="h-7 w-px bg-white/[0.09] hidden sm:block" aria-hidden="true" />

        <div className="min-w-0">
          <div className="text-[9px] sm:text-[9.5px] uppercase tracking-[0.14em] sm:tracking-[0.18em] text-white/[0.45] mb-1 truncate">
            Volume
          </div>
          <div className="text-[1.1rem] sm:text-[1.55rem] font-light tabular-nums text-[#f5f4f0] leading-none truncate">
            {formatNumber(normalizedVolume, 0)}{' '}
            <span className="text-[10.5px] sm:text-[12.5px] text-white/[0.58]">{unit}</span>
          </div>
        </div>

        <div className="h-7 w-px bg-white/[0.09] hidden sm:block" aria-hidden="true" />

        <div className="min-w-0">
          <div className="text-[9px] sm:text-[9.5px] uppercase tracking-[0.14em] sm:tracking-[0.18em] text-white/[0.45] mb-1 truncate">
            Burned
          </div>
          <div className="text-[1.1rem] sm:text-[1.55rem] font-light tabular-nums text-[#f5f4f0] leading-none truncate">
            {formatNumber(caloriesBurned, 0)}{' '}
            <span className="text-[10.5px] sm:text-[12.5px] text-white/[0.58]">kcal</span>
          </div>
        </div>
      </div>

      {/* Right Action Cluster */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onTogglePause}
          className="kinetic-pill-smoked inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-[12.5px] text-[#f2f1ed] hover:text-white min-h-[44px] sm:min-h-[38px]"
        >
          {isPaused ? (
            <>
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Resume</span>
            </>
          ) : (
            <>
              <Pause className="w-3.5 h-3.5" />
              <span>Pause</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onRequestDiscard}
          className="kinetic-pill-smoked inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-[12.5px] text-white/[0.68] hover:text-white min-h-[44px] sm:min-h-[38px]"
        >
          <XCircle className="w-3.5 h-3.5" />
          <span>Discard</span>
        </button>

        <button
          type="button"
          onClick={onRequestFinish}
          className="kinetic-cta-bezel flex-1 sm:flex-initial rounded-full p-[3px] cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/80"
        >
          <span className="kinetic-cta-bezel-inner flex w-full items-center justify-center gap-2 rounded-full px-4 sm:px-5 py-2 text-[13px] font-medium tracking-[0.015em] text-[#0a0a09] min-h-[40px] sm:min-h-[38px]">
            <span>Finish</span>
            <ArrowUpRightThin className="kinetic-arrow w-3.5 h-3.5 text-[#0a0a09]" />
          </span>
        </button>
      </div>
    </KineticTile>
  );
};
