import React from 'react';
import { Flame } from 'lucide-react';
import { KineticTile } from '../../components/kinetic';
import { ArrowUpRightThin } from '../../components/FeatureIcons';
import { WeeklyAdherenceMetrics } from '../../domain/engines/analyticsEngine';
import { CalendarStatistics } from '../../domain/models/workout';

export interface ConsistencyTileProps {
  adherence: WeeklyAdherenceMetrics;
  calendarStats: CalendarStatistics;
  onOpenCalendar: () => void;
}

export const ConsistencyTile: React.FC<ConsistencyTileProps> = ({
  adherence,
  calendarStats,
  onOpenCalendar,
}) => {
  const ringRadius = 23;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const pct = Math.min(100, Math.max(0, adherence.targetProgressPercent));
  const ringDashOffset = ringCircumference * (1 - pct / 100);

  return (
    <KineticTile
      tileId="dashboard.consistency"
      layoutId="spatial-dashboard.consistency"
      slotRole="metric"
      surface="graphite"
      elevation="workspace"
      rim="subtle"
      entranceIndex={3}
      className="h-full min-w-0 rounded-[18px] lg:col-span-3"
      contentClassName="p-4 sm:p-6 flex flex-col justify-between gap-3.5 sm:gap-4"
    >
      <div className="space-y-3 sm:space-y-4">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[9.5px] sm:text-[10.5px] uppercase tracking-[0.16em] sm:tracking-[0.22em] text-[var(--text-muted)] truncate">
            CONSISTENCY
          </span>
          <span className="inline-flex items-center gap-1 text-[10.5px] sm:text-[11px] tabular-nums text-[#eae8e1] shrink-0">
            <Flame className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[var(--signal-active)] shrink-0" />
            <span>{calendarStats.currentWorkoutStreak}d</span>
          </span>
        </div>

        {/* Monochrome Ring Gauge + Weekly Target Ratio */}
        <div className="flex items-center gap-3">
          <div className="relative w-14 h-14 sm:w-16 sm:h-16 shrink-0">
            <svg viewBox="0 0 56 56" className="w-full h-full -rotate-90 overflow-visible">
              <circle
                cx="28"
                cy="28"
                r={ringRadius}
                fill="none"
                stroke="rgba(255,255,255,0.10)"
                strokeWidth="3.5"
              />
              <circle
                cx="28"
                cy="28"
                r={ringRadius}
                fill="none"
                stroke="#f5f4f0"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringDashOffset}
                className="transition-[stroke-dashoffset] duration-300"
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-[11.5px] sm:text-[12.5px] font-light tabular-nums text-[#f3f2ee]">
              {adherence.adherencePercent}%
            </span>
          </div>

          <div className="min-w-0">
            <div className="flex items-baseline gap-1">
              <span className="text-[1.4rem] sm:text-[1.85rem] font-light tabular-nums text-[#f3f2ee] leading-none">
                {adherence.completedThisWeek}
              </span>
              <span className="text-[11.5px] sm:text-[13px] text-[var(--text-muted)]">
                / {adherence.weeklyTarget}
              </span>
            </div>
            <div className="mt-1 text-[10px] sm:text-[11px] text-[var(--text-muted)] truncate">
              Weekly goal
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-2.5 border-t border-white/[0.08]">
          <div className="min-w-0">
            <div className="text-[0.95rem] sm:text-[1.15rem] font-light tabular-nums text-[#f2f1ed]">
              {adherence.adherencePercent}%
            </div>
            <div className="text-[9.5px] sm:text-[10.5px] uppercase tracking-[0.08em] sm:tracking-[0.12em] text-[var(--text-muted)] truncate">
              Adherence
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-[0.95rem] sm:text-[1.15rem] font-light tabular-nums text-[#f2f1ed]">
              {calendarStats.longestWorkoutStreak}d
            </div>
            <div className="text-[9.5px] sm:text-[10.5px] uppercase tracking-[0.08em] sm:tracking-[0.12em] text-[var(--text-muted)] truncate">
              Best
            </div>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onOpenCalendar}
        className="inline-flex items-center gap-1.5 text-[11.5px] sm:text-[12px] text-[#e0dfda] hover:text-white transition-colors min-h-[44px] sm:min-h-0"
      >
        <span>Calendar</span>
        <ArrowUpRightThin className="w-3 h-3" />
      </button>
    </KineticTile>
  );
};
