import React, { useState } from 'react';
import { KineticTile } from '../../components/kinetic';
import { ArrowUpRightThin } from '../../components/FeatureIcons';
import { DailyVolumePoint, PeriodComparison } from '../../domain/engines/analyticsEngine';
import { WeightUnit } from '../../domain/models/workout';
import { formatNumber } from '../../utils/formatters';

export interface TrainingVolumePanelTileProps {
  weeklyVolume: number;
  dailyBars: DailyVolumePoint[];
  comparison: PeriodComparison;
  unit: WeightUnit;
  onOpenAnalytics: () => void;
}

export const TrainingVolumePanelTile: React.FC<TrainingVolumePanelTileProps> = ({
  weeklyVolume,
  dailyBars,
  comparison,
  unit,
  onOpenAnalytics,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const maxBarVol = Math.max(...dailyBars.map((b) => b.volume), 1);
  const inspected = hoverIdx !== null ? dailyBars[hoverIdx] : null;

  return (
    <KineticTile
      tileId="workout.volume-panel"
      layoutId="spatial-workout.volume-panel"
      slotRole="metric"
      surface="graphite"
      elevation="workspace"
      rim="default"
      entranceIndex={1}
      className="h-full min-w-0 rounded-[18px] lg:col-span-4"
      contentClassName="p-4 flex flex-col justify-between gap-2.5 sm:gap-2"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span className="block text-[9.5px] sm:text-[10.5px] uppercase tracking-[0.16em] sm:tracking-[0.22em] text-white/[0.52] truncate">
            TRAINING VOLUME
          </span>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-[1.4rem] sm:text-[1.65rem] xl:text-[1.9rem] font-light tabular-nums text-[#f5f4f0] leading-none truncate">
              {formatNumber(weeklyVolume, 0)}
            </span>
            <span className="text-[12px] sm:text-[13.5px] font-light text-white/[0.62] shrink-0">
              {unit}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 min-h-[18px]">
            {inspected ? (
              <span className="text-[12px] text-[#e8e7e1] tabular-nums">
                {inspected.date} · {formatNumber(inspected.volume, 0)} {unit}
              </span>
            ) : (
              <>
                <span className="text-[12px] text-white/[0.48]">This week</span>
                {comparison.previousVolume > 0 && (
                  <span className="inline-flex items-center rounded-full border border-white/[0.13] bg-white/[0.045] px-2.5 py-0.5 text-[10.5px] tabular-nums text-[#e6e5df] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
                    {comparison.volumeDeltaPercent >= 0 ? '+' : ''}
                    {comparison.volumeDeltaPercent}% vs prev
                  </span>
                )}
              </>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenAnalytics}
          aria-label="Open Progress Analytics"
          className="kinetic-icon-circle w-8 h-8 rounded-full flex items-center justify-center text-[#eae8e1] hover:text-white shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/75"
        >
          <ArrowUpRightThin className="kinetic-arrow w-3.5 h-3.5" />
        </button>
      </div>

      {/* Monochrome vertical column bars with recessed hairline reference guides */}
      <div className="relative pt-1">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-1 bottom-[22px] flex flex-col justify-between"
        >
          <div className="border-t border-white/[0.045]" />
          <div className="border-t border-white/[0.045]" />
          <div className="border-t border-white/[0.045]" />
        </div>

        <div className="relative z-10 h-[58px] xl:h-[68px] grid grid-cols-7 gap-2 items-end border-b border-white/[0.08] pb-1.5">
          {dailyBars.map((bar, idx) => {
            const pct =
              weeklyVolume > 0
                ? Math.max(bar.volume > 0 ? 20 : 10, Math.round((bar.volume / maxBarVol) * 100))
                : 12;
            const active = bar.volume > 0;
            const focused = hoverIdx === idx;
            return (
              <button
                key={bar.date}
                type="button"
                onMouseEnter={() => setHoverIdx(idx)}
                onMouseLeave={() => setHoverIdx(null)}
                onClick={() => setHoverIdx(focused ? null : idx)}
                aria-label={`${bar.date}: ${bar.volume} ${unit}`}
                className="h-full flex flex-col justify-end items-center gap-2 focus:outline-none focus-visible:ring-1 focus-visible:ring-white/60 rounded"
              >
                <div className="w-full flex-1 flex items-end px-0.5">
                  <div
                    className="w-full rounded-t-[3px] border-t transition-all duration-200"
                    style={{
                      height: `${pct}%`,
                      background: active
                        ? focused
                          ? 'linear-gradient(180deg, rgba(255,255,255,0.56) 0%, rgba(180,179,174,0.16) 100%)'
                          : 'linear-gradient(180deg, rgba(242,241,237,0.34) 0%, rgba(110,109,105,0.08) 100%)'
                        : 'linear-gradient(180deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.015) 100%)',
                      borderColor: active
                        ? focused
                          ? 'rgba(255,255,255,0.96)'
                          : 'rgba(255,255,255,0.72)'
                        : 'rgba(255,255,255,0.14)',
                      boxShadow:
                        active && focused
                          ? '0 -3px 10px rgba(255,255,255,0.22)'
                          : active
                            ? '0 -1px 4px rgba(255,255,255,0.1)'
                            : undefined,
                    }}
                  />
                </div>
                <span
                  className={`text-[10px] font-mono leading-none transition-colors ${
                    focused ? 'text-[#ffffff]' : active ? 'text-white/[0.62]' : 'text-white/[0.34]'
                  }`}
                >
                  {bar.dayLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </KineticTile>
  );
};
