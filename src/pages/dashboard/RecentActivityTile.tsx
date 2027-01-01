import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight, X } from 'lucide-react';
import { KineticTile } from '../../components/kinetic';
import { ArrowUpRightThin } from '../../components/FeatureIcons';
import { WeightUnit, Workout } from '../../domain/models/workout';
import { formatDate, formatDurationHuman, formatNumber } from '../../utils/formatters';

export interface RecentActivityTileProps {
  workouts: Workout[];
  unit: WeightUnit;
  onStartWorkout: () => void;
  onOpenAnalytics: () => void;
}

export const RecentActivityTile: React.FC<RecentActivityTileProps> = ({
  workouts,
  unit,
  onStartWorkout,
  onOpenAnalytics,
}) => {
  const [selectedWorkout, setSelectedWorkout] = useState<Workout | null>(null);

  useEffect(() => {
    if (!selectedWorkout) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedWorkout(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedWorkout]);

  const modalNode = selectedWorkout ? (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Session details for ${selectedWorkout.name}`}
      className="fixed inset-0 z-[var(--k-z-overlay)] flex items-center justify-center p-4"
    >
      <button
        type="button"
        aria-label="Close session detail"
        onClick={() => setSelectedWorkout(null)}
        className="fixed inset-0 bg-black/80 backdrop-blur-sm"
      />
      <div className="relative z-10 w-full max-w-lg max-h-[90dvh] flex flex-col">
        <KineticTile
          tileId="dashboard.session-detail-modal"
          surface="elevated"
          elevation="front"
          rim="bright"
          animateEntrance={false}
          className="flex flex-col max-h-[90dvh] overflow-hidden"
          contentClassName="p-5 sm:p-6 space-y-4 overflow-y-auto overscroll-contain kinetic-scroll"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-[10.5px] uppercase tracking-[0.2em] text-[var(--text-muted)]">
                {formatDate(selectedWorkout.date)}
              </span>
              <h4 className="text-[1.45rem] font-normal text-[#f3f2ee] mt-1">
                {selectedWorkout.name}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setSelectedWorkout(null)}
              aria-label="Close"
              className="w-11 h-11 rounded-full border border-white/10 text-[var(--text-muted)] hover:text-white flex items-center justify-center shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3 py-3 border-y border-white/10 text-center sm:text-left">
            <div>
              <div className="text-[1.15rem] tabular-nums text-[#f3f2ee]">
                {formatDurationHuman(selectedWorkout.duration)}
              </div>
              <div className="text-[10.5px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                Duration
              </div>
            </div>
            <div>
              <div className="text-[1.15rem] tabular-nums text-[#f3f2ee]">
                {formatNumber(selectedWorkout.totalVolume, 0)} {selectedWorkout.unit || unit}
              </div>
              <div className="text-[10.5px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                Volume
              </div>
            </div>
            <div>
              <div className="text-[1.15rem] tabular-nums text-[#f3f2ee]">
                {selectedWorkout.totalSets} sets
              </div>
              <div className="text-[10.5px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                Completed
              </div>
            </div>
          </div>

          <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
            {selectedWorkout.exercises.map((ex) => {
              const doneSets = ex.sets.filter((s) => s.completed);
              return (
                <div
                  key={ex.id}
                  className="rounded-[10px] border border-white/10 bg-[#0b0b0a] px-3.5 py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-[13.5px] text-[#eae8e1] truncate">
                      {ex.exerciseName}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      {ex.muscleGroup}
                    </div>
                  </div>
                  <span className="text-[12px] tabular-nums text-[var(--text-secondary)] shrink-0">
                    {doneSets.length} sets
                  </span>
                </div>
              );
            })}
          </div>
        </KineticTile>
      </div>
    </div>
  ) : null;

  return (
    <>
      <KineticTile
        tileId="dashboard.recent-log"
        layoutId="spatial-dashboard.recent-log"
        slotRole="recent"
        surface="graphite"
        elevation="workspace"
        rim="default"
        entranceIndex={4}
        className="rounded-[20px] lg:col-span-12"
        contentClassName="p-5 sm:p-6"
      >
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <span className="text-[10.5px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
              RECENT ACTIVITY
            </span>
            <h3 className="mt-1 text-[1.15rem] font-normal text-[#f3f2ee]">
              Completed Sessions
            </h3>
          </div>

          {workouts.length > 0 && (
            <button
              type="button"
              onClick={onOpenAnalytics}
              className="inline-flex items-center gap-1.5 text-[12px] text-[var(--text-secondary)] hover:text-white transition-colors min-h-[44px] sm:min-h-0"
            >
              <span>Full history</span>
              <ArrowUpRightThin className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {workouts.length === 0 ? (
          <div className="rounded-[12px] border border-white/10 bg-white/[0.02] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-[14px] text-[#eae8e1]">No completed workouts recorded yet.</p>
              <p className="text-[12.5px] font-light text-[var(--text-muted)] mt-1">
                Complete your first session to populate tonnage history, muscle recovery, and personal records.
              </p>
            </div>
            <button
              type="button"
              onClick={onStartWorkout}
              className="kinetic-cta-solid shrink-0 inline-flex items-center justify-center gap-2 rounded-full bg-[#eae8e1] px-4 py-2 text-[13px] font-medium text-[#0a0a09] min-h-[44px]"
            >
              <span>Log first workout</span>
              <ArrowUpRightThin className="kinetic-arrow w-3.5 h-3.5 text-[#0a0a09]" />
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {workouts.slice(0, 3).map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => setSelectedWorkout(w)}
                className="text-left rounded-[12px] border border-white/10 bg-[#0b0b0a]/80 hover:border-white/30 px-4 py-3.5 transition-colors flex flex-col justify-between gap-3 group min-h-[92px]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[14px] font-medium text-[#f2f1ed] truncate">
                      {w.name}
                    </div>
                    <div className="text-[11.5px] text-[var(--text-muted)] mt-0.5">
                      {formatDate(w.date)}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[var(--text-subtle)] group-hover:text-white transition-colors shrink-0 mt-0.5" />
                </div>

                <div className="flex items-center gap-3 sm:gap-4 text-[12px] tabular-nums text-[var(--text-secondary)]">
                  <span>{formatDurationHuman(w.duration)}</span>
                  <span className="text-white/20">·</span>
                  <span>
                    {formatNumber(w.totalVolume, 0)} {w.unit || unit}
                  </span>
                  <span className="text-white/20">·</span>
                  <span>{w.exercises.length} ex</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </KineticTile>

      {typeof document !== 'undefined' && modalNode ? createPortal(modalNode, document.body) : modalNode}
    </>
  );
};
