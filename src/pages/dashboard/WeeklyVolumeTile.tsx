import React, { useState } from 'react';
import { KineticTile } from '../../components/kinetic';
import { ArrowUpRightThin } from '../../components/FeatureIcons';
import { DailyVolumePoint, PeriodComparison } from '../../domain/engines/analyticsEngine';
import { WeightUnit } from '../../domain/models/workout';
import { formatNumber } from '../../utils/formatters';

export interface WeeklyVolumeTileProps {
  weeklyVolume: number;
  dailyBars: DailyVolumePoint[];
  comparison: PeriodComparison;
  unit: WeightUnit;
  onOpenAnalytics: () => void;
}

export const WeeklyVolumeTile: React.FC<WeeklyVolumeTileProps> = ({
  weeklyVolume,
  dailyBars,
  comparison,
  unit,
  onOpenAnalytics,
}) => {
  const [selectedIdx, setSelectedIdx] = useState<number>(Math.max(0, dailyBars.length - 1));
  const maxBarVol = Math.max(...dailyBars.map((b) => b.volume), 1);
  const activeDay = dailyBars[selectedIdx] ?? dailyBars[dailyBars.length - 1];

  const deltaLabel =
    comparison.previousVolume > 0
      ? `${comparison.volumeDeltaPercent >= 0 ? '+' : ''}${comparison.volumeDeltaPercent}% vs prev 7d`
      : weeklyVolume > 0
        ? `${comparison.currentSessions} session${comparison.currentSessions === 1 ? '' : 's'} logged`
        : 'No weekly load recorded yet';

  return (
    <KineticTile
      tileId="dashboard.volume-snapshot"
      layoutId="spatial-dashboard.volume-snapshot"
      slotRole="metric"
      surface="graphite"
      elevation="workspace"
      rim="default"
      entranceIndex={1}
      className="h-full min-w-0 rounded-[18px] lg:col-span-6"
      contentClassName="p-4 sm:p-6 flex flex-col justify-between gap-3.5 sm:gap-5"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span className="block text-[9.5px] sm:text-[10.5px] uppercase tracking-[0.16em] sm:tracking-[0.22em] text-[var(--text-muted)] truncate">
            VOLUME · 7D
          </span>
          <div className="mt-1.5 sm:mt-2 flex items-baseline gap-1.5">
            <span className="text-[1.45rem] sm:text-[2.4rem] font-light tabular-nums text-[#f3f2ee] leading-none truncate">
              {formatNumber(weeklyVolume, 0)}
            </span>
            <span className="text-[12px] sm:text-[14px] font-normal text-[var(--text-muted)] shrink-0">
              {unit}
            </span>
          </div>
          <p className="mt-1 text-[10.5px] sm:text-[12px] text-[var(--text-secondary)] truncate">
            {deltaLabel}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAnalytics}
          aria-label="Open Progress Analytics"
          className="kinetic-icon-circle w-10 h-10 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-[#eae8e1] hover:text-white shrink-0"
        >
          <ArrowUpRightThin className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Monochrome 7-Day Vertical Bars */}
      <div className="min-w-0">
        <div className="h-[68px] sm:h-[88px] grid grid-cols-7 gap-1 sm:gap-2 items-end">
          {dailyBars.map((bar, idx) => {
            const pct = weeklyVolume > 0 ? Math.max(bar.volume > 0 ? 16 : 6, Math.round((bar.volume / maxBarVol) * 100)) : 8;
            const isSelected = idx === selectedIdx;
            const hasLoad = bar.volume > 0;
            return (
              <button
                key={bar.date}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                aria-label={`${bar.date}: ${bar.volume} ${unit}`}
                className="group h-full flex flex-col justify-end items-center gap-1 focus:outline-none min-w-0"
              >
                <div className="w-full flex-1 flex items-end">
                  <div
                    className="w-full rounded-t-[4px] sm:rounded-t-[5px] border-t transition-all duration-200"
                    style={{
                      height: `${pct}%`,
                      background: hasLoad
                        ? isSelected
                          ? 'linear-gradient(180deg, rgba(246,245,242,0.85) 0%, rgba(200,198,192,0.32) 100%)'
                          : 'linear-gradient(180deg, rgba(242,241,237,0.28) 0%, rgba(120,118,114,0.1) 100%)'
                        : 'rgba(255,255,255,0.04)',
                      borderColor: hasLoad
                        ? isSelected
                          ? 'rgba(255,255,255,0.95)'
                          : 'rgba(246,245,242,0.3)'
                        : 'rgba(255,255,255,0.08)',
                    }}
                  />
                </div>
                <span
                  className={`text-[9px] sm:text-[10.5px] font-mono leading-none ${
                    isSelected ? 'text-[#f3f2ee] font-medium' : 'text-[var(--text-subtle)]'
                  }`}
                >
                  {bar.dayLabel.slice(0, 1)}
                </span>
              </button>
            );
          })}
        </div>

        {activeDay && (
          <div className="mt-2.5 sm:mt-3 pt-2 sm:pt-2.5 border-t border-white/[0.08] flex items-center justify-between gap-1 text-[10.5px] sm:text-[12px] text-[var(--text-muted)]">
            <span className="tabular-nums truncate">{activeDay.date.slice(5)}</span>
            <span className="tabular-nums text-[var(--text-secondary)] truncate">
              {activeDay.sessions > 0
                ? `${formatNumber(activeDay.volume, 0)} ${unit}`
                : 'Rest'}
            </span>
          </div>
        )}
      </div>
    </KineticTile>
  );
};
