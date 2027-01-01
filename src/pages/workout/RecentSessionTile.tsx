import React from 'react';
import { ChevronRight, Clock, Dumbbell } from 'lucide-react';
import { KineticTile } from '../../components/kinetic';
import { WeightUnit, Workout } from '../../domain/models/workout';
import {
  formatDate,
  formatDurationHuman,
  formatNumber,
  getTodayDateString,
  addDaysToDateKey,
} from '../../utils/formatters';

export interface RecentSessionTileProps {
  latestWorkout: Workout | null;
  unit: WeightUnit;
  onOpenAnalytics: () => void;
}

export const RecentSessionTile: React.FC<RecentSessionTileProps> = ({
  latestWorkout,
  unit,
  onOpenAnalytics,
}) => {
  const formatRelativeDate = (dateStr: string) => {
    const today = getTodayDateString();
    if (dateStr === today) return 'Today';
    if (dateStr === addDaysToDateKey(today, -1)) return 'Yesterday';
    return formatDate(dateStr);
  };

  return (
    <KineticTile
      tileId="workout.recent-session"
      layoutId="spatial-workout.recent-session"
      slotRole="recent"
      surface="graphite"
      elevation="workspace"
      rim="default"
      entranceIndex={4}
      className="rounded-[18px] lg:col-span-3"
      contentClassName="p-5 sm:p-4 flex flex-col justify-between gap-2.5 sm:gap-2"
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10.5px] uppercase tracking-[0.22em] text-white/[0.52]">
            RECENT SESSION
          </span>

          <button
            type="button"
            onClick={onOpenAnalytics}
            aria-label="View completed workout history"
            className="kinetic-icon-circle w-10 h-10 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[#eae8e1] hover:text-white shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/75"
          >
            <ChevronRight className="kinetic-chevron w-3.5 h-3.5" />
          </button>
        </div>

        {latestWorkout ? (
          <div className="mt-1.5">
            <h3 className="text-[1.1rem] sm:text-[1.2rem] font-normal tracking-[-0.015em] text-[#f5f4f0] leading-tight truncate">
              {latestWorkout.name}
            </h3>
            <p className="text-[11.5px] font-light text-white/[0.5] mt-1 tabular-nums">
              {formatRelativeDate(latestWorkout.date)} · {latestWorkout.exercises.length} exercises
            </p>
          </div>
        ) : (
          <div className="mt-1.5">
            <h3 className="text-[1.05rem] font-normal text-[#e8e7e1]">No sessions yet</h3>
            <p className="text-[11.5px] font-light text-white/[0.48] mt-1 leading-relaxed">
              Complete your first workout to populate recent telemetry.
            </p>
          </div>
        )}
      </div>

      {latestWorkout && (
        <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/[0.08] text-[11.5px] tabular-nums text-[#dcdbd6]">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-white/[0.46]" />
            <span>{formatDurationHuman(latestWorkout.duration)}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Dumbbell className="w-3.5 h-3.5 text-white/[0.46]" />
            <span>
              {formatNumber(latestWorkout.totalVolume, 0)} {latestWorkout.unit || unit}
            </span>
          </span>
        </div>
      )}
    </KineticTile>
  );
};
