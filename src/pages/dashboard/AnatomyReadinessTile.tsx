import React from 'react';
import { KineticTile } from '../../components/kinetic';
import { ArrowUpRightThin } from '../../components/FeatureIcons';
import { AnatomicalMuscle, MusclePeriodStatus, WeightUnit } from '../../domain/models/workout';
import { formatNumber } from '../../utils/formatters';

export interface AnatomyReadinessTileProps {
  muscleReadiness: Record<AnatomicalMuscle, MusclePeriodStatus>;
  unit: WeightUnit;
  onOpenAnatomy: () => void;
}

export const AnatomyReadinessTile: React.FC<AnatomyReadinessTileProps> = ({
  muscleReadiness,
  unit,
  onOpenAnatomy,
}) => {
  const allMuscles = Object.values(muscleReadiness);
  const trainedMuscles = allMuscles
    .filter((m) => m.weeklySets > 0 || m.lastTrainedDate !== null)
    .sort((a, b) => b.weeklySets - a.weeklySets || a.readinessScore - b.readinessScore)
    .slice(0, 4);

  const avgReadiness = Math.round(
    allMuscles.reduce((sum, m) => sum + m.readinessScore, 0) / Math.max(1, allMuscles.length)
  );

  const formatRecency = (days: number | null) => {
    if (days === null) return 'Fresh';
    if (days === 0) return 'Today';
    if (days === 1) return '1d ago';
    return `${days}d ago`;
  };

  return (
    <KineticTile
      tileId="dashboard.anatomy-preview"
      layoutId="spatial-dashboard.anatomy-preview"
      slotRole="anatomy"
      surface="obsidian"
      elevation="workspace"
      rim="subtle"
      entranceIndex={2}
      className="rounded-[18px] lg:col-span-3"
      contentClassName="p-5 sm:p-6 flex flex-col justify-between gap-4"
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-[10.5px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
            ANATOMY READINESS
          </span>
          <span className="text-[11px] tabular-nums text-[var(--signal-active)] font-medium">
            {avgReadiness}% Ready
          </span>
        </div>

        {trainedMuscles.length > 0 ? (
          <div className="divide-y divide-white/[0.07]">
            {trainedMuscles.map((m, idx) => {
              const dotColor =
                m.fatigueLevel === 'fresh'
                  ? 'bg-[var(--signal-active)]'
                  : m.fatigueLevel === 'recovering'
                    ? 'bg-[var(--signal-warning)]'
                    : 'bg-[var(--signal-missed)]';
              return (
                <div key={m.muscle} className="py-2.5 first:pt-1 last:pb-1 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[12.5px]">
                    <span className="flex items-center gap-2 text-[#e0dfda] min-w-0">
                      <span className="text-[10px] font-mono tabular-nums text-[var(--text-subtle)] shrink-0">
                        {String(idx + 1).padStart(2, '0')} /
                      </span>
                      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColor}`} />
                      <span className="truncate">{m.label}</span>
                    </span>
                    <span className="tabular-nums text-[11.5px] text-[var(--text-muted)] shrink-0">
                      {formatRecency(m.daysSinceLastTrained)} · {m.weeklySets}s
                    </span>
                  </div>
                  <div className="h-1 w-full rounded-full bg-white/[0.06] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#cfceca]/70 transition-all duration-300"
                      style={{ width: `${m.readinessScore}%` }}
                    />
                  </div>
                  {m.weeklyVolume > 0 && (
                    <div className="text-[10.5px] tabular-nums text-[var(--text-subtle)]">
                      {formatNumber(m.weeklyVolume, 0)} {unit} / 7d
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="mt-4 py-3 text-[12.5px] font-light text-[var(--text-muted)] leading-relaxed">
            All 16 tracked muscle regions are at 100% baseline readiness. Log a session to model stimulus & recovery.
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onOpenAnatomy}
        className="inline-flex items-center gap-1.5 text-[12px] text-[#e0dfda] hover:text-white transition-colors pt-1 min-h-[44px] sm:min-h-0"
      >
        <span>Inspect Anatomy</span>
        <ArrowUpRightThin className="w-3 h-3" />
      </button>
    </KineticTile>
  );
};
