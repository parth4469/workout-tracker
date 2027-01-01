import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  Check,
  ChevronDown,
  Plus,
  Trash2,
} from 'lucide-react';
import { KineticTile } from '../../../components/kinetic';
import { WorkoutExercise } from '../../../domain/models/workout';
import { formatExerciseDisplayName } from '../../../utils/formatters';

export interface ExerciseQueueRailProps {
  exercises: WorkoutExercise[];
  currentExerciseId: string | null;
  onSelectExercise: (workoutExerciseId: string) => void;
  onAddExercise: () => void;
  onSubstituteExercise: (workoutExercise: WorkoutExercise) => void;
  onReorderExercise: (fromIndex: number, toIndex: number) => void;
  onRemoveExercise: (workoutExerciseId: string) => void;
}

/**
 * Interactive mid-workout exercise queue supporting free-order selection,
 * completion progress badges, mid-session add/substitute/reorder/remove.
 */
export const ExerciseQueueRail: React.FC<ExerciseQueueRailProps> = ({
  exercises,
  currentExerciseId,
  onSelectExercise,
  onAddExercise,
  onSubstituteExercise,
  onReorderExercise,
  onRemoveExercise,
}) => {
  const [mobileExpanded, setMobileExpanded] = useState(false);

  const selectedIndex = Math.max(
    0,
    exercises.findIndex((ex) => ex.id === currentExerciseId)
  );
  const currentItem = exercises[selectedIndex] || exercises[0] || null;
  const upNextItem =
    selectedIndex + 1 < exercises.length ? exercises[selectedIndex + 1] : null;

  return (
    <KineticTile
      tileId="active.exercise-queue"
      slotRole="sequence"
      surface="graphite"
      elevation="workspace"
      rim="default"
      animateEntrance={false}
      className="rounded-[18px] lg:col-span-3"
      contentClassName="p-5 flex flex-col gap-3"
    >
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[10.5px] uppercase tracking-[0.22em] text-white/[0.52] truncate">
            QUEUE ({exercises.length})
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onAddExercise}
            className="kinetic-pill-smoked inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-[11.5px] text-[#f2f1ed] hover:text-white min-h-[40px] sm:min-h-[30px]"
          >
            <Plus className="w-3 h-3" />
            <span>Add</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileExpanded((prev) => !prev)}
            aria-expanded={mobileExpanded}
            aria-label="Toggle full exercise queue"
            className="lg:hidden kinetic-icon-circle w-10 h-10 rounded-full flex items-center justify-center text-white/[0.7]"
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform ${mobileExpanded ? 'rotate-180' : ''}`}
            />
          </button>
        </div>
      </div>

      {/* Mobile Compact Quick-Switcher Pills + UP NEXT Preview */}
      {!mobileExpanded && exercises.length > 0 && (
        <div className="lg:hidden space-y-2">
          <div className="flex gap-1.5 overflow-x-auto kinetic-scroll pb-1">
            {exercises.map((ex, idx) => {
              const doneCount = ex.sets.filter((s) => s.completed).length;
              const allDone = ex.sets.length > 0 && doneCount === ex.sets.length;
              const active = ex.id === currentItem?.id;
              return (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => onSelectExercise(ex.id)}
                  className={`shrink-0 inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[12px] border transition-colors min-h-[44px] ${
                    active
                      ? 'border-white/55 bg-white/[0.14] text-white font-medium'
                      : 'border-white/[0.12] bg-white/[0.03] text-white/[0.68]'
                  }`}
                >
                  <span className="font-mono text-[10.5px] text-white/[0.55]">
                    {allDone ? '✓' : String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="max-w-[130px] truncate">
                    {formatExerciseDisplayName(ex.exerciseName)}
                  </span>
                  <span className="tabular-nums text-[10.5px] text-white/[0.48]">
                    {doneCount}/{ex.sets.length}
                  </span>
                </button>
              );
            })}
          </div>

          {upNextItem && (
            <button
              type="button"
              onClick={() => onSelectExercise(upNextItem.id)}
              className="w-full rounded-[12px] border border-white/[0.08] bg-white/[0.025] px-3 py-2.5 flex items-center justify-between gap-2.5 text-left min-h-[44px]"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span className="w-6 h-6 rounded-full border border-white/[0.18] bg-white/[0.04] flex items-center justify-center text-[10px] font-mono tabular-nums text-white/[0.7] shrink-0">
                  {String(selectedIndex + 2).padStart(2, '0')}
                </span>
                <span className="text-[12px] text-white/[0.78] truncate tabular-nums">
                  <span className="text-[9.5px] uppercase tracking-[0.14em] text-white/[0.45] mr-1.5">
                    UP NEXT
                  </span>
                  {formatExerciseDisplayName(upNextItem.exerciseName)} · {upNextItem.sets.length} sets
                </span>
              </span>
              <span className="w-4 h-4 rounded-full border border-white/20 shrink-0" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {/* Full Scrollable Queue (Always shown on lg+, expandable on mobile) */}
      <div
        className={`${
          mobileExpanded ? 'flex' : 'hidden lg:flex'
        } flex-col gap-2 max-h-[540px] overflow-y-auto kinetic-scroll pr-0.5`}
      >
        {exercises.length === 0 ? (
          <div className="rounded-[12px] border border-dashed border-white/[0.14] p-5 text-center space-y-3">
            <p className="text-[12.5px] text-white/[0.55]">No exercises in session.</p>
            <button
              type="button"
              onClick={onAddExercise}
              className="kinetic-pill-smoked inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] text-white"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Exercise</span>
            </button>
          </div>
        ) : (
          exercises.map((ex, idx) => {
            const doneCount = ex.sets.filter((s) => s.completed).length;
            const totalCount = ex.sets.length;
            const isComplete = totalCount > 0 && doneCount === totalCount;
            const isSelected = ex.id === currentItem?.id;

            return (
              <div
                key={ex.id}
                className={`rounded-[12px] border transition-colors ${
                  isSelected
                    ? 'border-white/[0.34] bg-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
                    : 'border-white/[0.08] bg-white/[0.025] hover:border-white/[0.18] hover:bg-white/[0.04]'
                }`}
              >
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelectExercise(ex.id)}
                  className="w-full p-3 flex items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/75 rounded-[12px]"
                >
                  <span
                    className={`w-7 h-7 rounded-full border flex items-center justify-center text-[11px] font-mono tabular-nums shrink-0 ${
                      isComplete
                        ? 'border-white/70 bg-white/[0.2] text-white'
                        : isSelected
                          ? 'border-white/70 bg-white/[0.14] text-white'
                          : 'border-white/[0.15] bg-white/[0.04] text-white/[0.62]'
                    }`}
                  >
                    {isComplete ? <Check className="w-3.5 h-3.5 stroke-[2.2]" /> : String(idx + 1).padStart(2, '0')}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-[13px] leading-tight truncate ${
                        isSelected ? 'text-white font-medium' : 'text-[#f2f1ed]'
                      }`}
                    >
                      {ex.exerciseName}
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-white/[0.48] tabular-nums">
                      <span className="truncate">{ex.muscleGroup}</span>
                      <span className={isComplete ? 'text-white/[0.86]' : ''}>
                        {doneCount}/{totalCount} sets
                      </span>
                    </div>
                  </div>
                </button>

                {/* Inline Queue Controls for Selected Movement */}
                {isSelected && (
                  <div className="px-3 pb-2.5 pt-1 border-t border-white/[0.07] flex items-center justify-between gap-1.5">
                    <button
                      type="button"
                      onClick={() => onSubstituteExercise(ex)}
                      className="inline-flex items-center gap-1 rounded-full border border-white/[0.12] bg-white/[0.03] hover:border-white/35 px-2.5 py-1 text-[10.5px] text-white/[0.75] hover:text-white transition-colors"
                    >
                      <ArrowLeftRight className="w-3 h-3" />
                      <span>Swap</span>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => onReorderExercise(idx, idx - 1)}
                        aria-label={`Move ${ex.exerciseName} up`}
                        className="w-6 h-6 rounded-full border border-white/[0.12] bg-white/[0.03] hover:border-white/35 text-white/[0.62] hover:text-white disabled:opacity-25 disabled:pointer-events-none flex items-center justify-center"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === exercises.length - 1}
                        onClick={() => onReorderExercise(idx, idx + 1)}
                        aria-label={`Move ${ex.exerciseName} down`}
                        className="w-6 h-6 rounded-full border border-white/[0.12] bg-white/[0.03] hover:border-white/35 text-white/[0.62] hover:text-white disabled:opacity-25 disabled:pointer-events-none flex items-center justify-center"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={exercises.length <= 1}
                        onClick={() => onRemoveExercise(ex.id)}
                        aria-label={`Remove ${ex.exerciseName}`}
                        title={exercises.length <= 1 ? 'Keep at least one exercise' : 'Remove exercise'}
                        className="w-6 h-6 rounded-full border border-white/[0.12] bg-white/[0.03] hover:border-white/40 text-white/[0.58] hover:text-white disabled:opacity-25 disabled:pointer-events-none flex items-center justify-center"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </KineticTile>
  );
};
