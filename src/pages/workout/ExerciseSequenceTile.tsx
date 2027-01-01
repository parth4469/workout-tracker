import React from 'react';
import { Plus } from 'lucide-react';
import { KineticTile } from '../../components/kinetic';
import { ArrowUpRightThin } from '../../components/FeatureIcons';
import { WorkoutTemplateExercise } from '../../domain/models/workout';
import { formatExerciseDisplayName } from '../../utils/formatters';

export interface ExerciseSequenceTileProps {
  exercises: WorkoutTemplateExercise[];
  selectedIndex?: number | null;
  onSelectExercise?: (index: number | null) => void;
  onOpenPreparation: () => void;
  onQuickAddExercise: () => void;
}

export const ExerciseSequenceTile: React.FC<ExerciseSequenceTileProps> = ({
  exercises,
  selectedIndex = null,
  onSelectExercise,
  onOpenPreparation,
  onQuickAddExercise,
}) => {
  const preview = exercises.slice(0, 3);
  const extraCount = Math.max(0, exercises.length - preview.length);

  return (
    <KineticTile
      tileId="workout.exercise-sequence"
      layoutId="spatial-workout.exercise-sequence"
      slotRole="sequence"
      surface="graphite"
      elevation="workspace"
      rim="default"
      entranceIndex={3}
      className="rounded-[20px] lg:col-span-4"
      contentClassName="p-5 sm:p-4 flex flex-col justify-between gap-2.5 sm:gap-2"
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-2 sm:mb-1.5">
          <span className="text-[10.5px] uppercase tracking-[0.22em] text-white/[0.52]">
            EXERCISE SEQUENCE
          </span>

          <button
            type="button"
            onClick={onQuickAddExercise}
            aria-label="Add exercise to sequence"
            className="kinetic-pill-smoked inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-normal text-[#e8e7e1] hover:text-white min-h-[38px] sm:min-h-[30px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/75"
          >
            <Plus className="w-3 h-3 text-white/[0.75]" />
            <span>Add</span>
          </button>
        </div>

        {preview.length === 0 ? (
          <div className="py-5 text-center border border-dashed border-white/15 rounded-[10px]">
            <p className="text-[12.5px] text-white/[0.55]">No exercises queued yet.</p>
            <button
              type="button"
              onClick={onQuickAddExercise}
              className="mt-2 text-[12px] text-[#f2f1ed] underline underline-offset-4 hover:text-white"
            >
              Add from Exercise Library
            </button>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.08]">
            {preview.map((item, idx) => {
              const targetSummary = item.targetDuration
                ? `${item.targetSets} sets · ${item.targetDuration}s hold`
                : `${item.targetSets} sets · ${item.targetReps ?? 10} reps`;
              const isSelected = selectedIndex === idx;

              return (
                <button
                  key={`${item.exerciseId}-${idx}`}
                  type="button"
                  aria-pressed={onSelectExercise ? isSelected : undefined}
                  onClick={() => {
                    if (onSelectExercise) {
                      onSelectExercise(isSelected ? null : idx);
                    } else {
                      onOpenPreparation();
                    }
                  }}
                  className={`group w-full py-3.5 sm:py-1.5 flex items-center gap-3 text-left rounded-[10px] px-2 -mx-2 transition-all duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/70 ${
                    isSelected
                      ? 'bg-white/[0.085] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
                      : 'hover:bg-white/[0.04]'
                  }`}
                >
                  <span
                    className={`w-8 h-8 sm:w-7 sm:h-7 rounded-full border flex items-center justify-center text-[11px] font-mono tabular-nums shrink-0 transition-all duration-150 ${
                      isSelected
                        ? 'border-white/75 bg-white/[0.16] text-white shadow-[0_0_12px_rgba(255,255,255,0.16)]'
                        : 'border-white/[0.16] bg-white/[0.04] text-white/[0.64] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] group-hover:border-white/30 group-hover:text-white/[0.88]'
                    }`}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-[14px] sm:text-[13.5px] font-normal truncate leading-tight transition-colors ${
                        isSelected ? 'text-white' : 'text-[#f2f1ed] group-hover:text-white'
                      }`}
                    >
                      {formatExerciseDisplayName(item.exerciseName)}
                    </div>
                    <div className="text-[11.5px] font-light text-white/[0.5] tabular-nums mt-1 sm:mt-0.5">
                      {targetSummary}
                    </div>
                  </div>
                  <span
                    className={`text-[10px] uppercase tracking-[0.14em] transition-opacity duration-150 shrink-0 ${
                      isSelected
                        ? 'opacity-90 text-white/[0.78]'
                        : 'opacity-0 group-hover:opacity-70 text-white/[0.55]'
                    }`}
                  >
                    {isSelected ? 'Focused' : 'Focus'}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onOpenPreparation}
        className="kinetic-link-arrow inline-flex items-center justify-between w-full border-t border-white/[0.08] pt-2 text-[10.5px] uppercase tracking-[0.16em] text-[#e6e5df] hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/75 rounded-sm"
      >
        <span>
          VIEW COMPLETE WORKOUT{extraCount > 0 ? ` (+${extraCount})` : ''}
        </span>
        <ArrowUpRightThin className="kinetic-arrow w-3.5 h-3.5" />
      </button>
    </KineticTile>
  );
};
