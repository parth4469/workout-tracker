import React, { useMemo, useState } from 'react';
import { KineticTile } from '../../components/kinetic';
import { MonochromeAnatomyDiagram } from '../../components/anatomy/MonochromeAnatomyDiagram';
import {
  buildActivationMapFromMapping,
  getDetailVariantForMuscles,
  getDualSideInfo,
  getPreferredViewForMapping,
} from '../../components/anatomy/anatomyAssets';
import { Exercise, WorkoutAnatomySummary } from '../../domain/models/workout';
import { ANATOMICAL_MUSCLES, resolveExerciseAnatomy } from '../../domain/engines/anatomyEngine';
import { getPreparedMuscleFocusSummary } from '../../domain/engines/workoutPrepEngine';
import { formatExerciseDisplayName } from '../../utils/formatters';

export interface FocusedExerciseRef {
  exerciseId: string;
  exerciseName: string;
  muscleGroup: string;
}

export interface MuscleFocusTileProps {
  anatomySummary: WorkoutAnatomySummary;
  focusedExercise?: FocusedExerciseRef | null;
  exercisesCatalog?: Exercise[];
  onClearFocus?: () => void;
  onOpenAnatomyPage: () => void;
}

export const MuscleFocusTile: React.FC<MuscleFocusTileProps> = ({
  anatomySummary,
  focusedExercise = null,
  exercisesCatalog,
  onClearFocus,
  onOpenAnatomyPage,
}) => {
  const [summaryView, setSummaryView] = useState<'front' | 'back'>('front');
  const [exerciseSideOverride, setExerciseSideOverride] = useState<{
    key: string;
    view: 'front' | 'back';
  } | null>(null);

  const exerciseKey = focusedExercise
    ? `${focusedExercise.exerciseId}:${focusedExercise.exerciseName}:${focusedExercise.muscleGroup}`
    : null;

  const focusedMapping = useMemo(() => {
    if (!focusedExercise) return null;
    return resolveExerciseAnatomy(
      focusedExercise.exerciseId,
      focusedExercise.exerciseName,
      focusedExercise.muscleGroup,
      exercisesCatalog
    );
  }, [focusedExercise, exercisesCatalog]);

  const dualSide = useMemo(
    () => (focusedMapping ? getDualSideInfo(focusedMapping) : null),
    [focusedMapping]
  );

  const activeView: 'front' | 'back' = focusedMapping && exerciseKey
    ? exerciseSideOverride?.key === exerciseKey
      ? exerciseSideOverride.view
      : getPreferredViewForMapping(focusedMapping)
    : summaryView;

  const activeActivationMap = useMemo(
    () =>
      focusedMapping
        ? buildActivationMapFromMapping(focusedMapping)
        : anatomySummary.activationMap,
    [focusedMapping, anatomySummary.activationMap]
  );

  const activeVariant = useMemo(() => {
    if (focusedMapping) {
      return getDetailVariantForMuscles(
        [...focusedMapping.primaryMuscles, ...focusedMapping.secondaryMuscles],
        activeView
      );
    }
    const activeOnSide = (Object.keys(anatomySummary.activationMap) as Array<keyof typeof anatomySummary.activationMap>).filter(
      (m) => (anatomySummary.activationMap[m]?.score ?? 0) > 0 && ANATOMICAL_MUSCLES[m]?.view === activeView
    );
    return getDetailVariantForMuscles(activeOnSide, activeView);
  }, [focusedMapping, anatomySummary.activationMap, activeView]);

  const { labels } = getPreparedMuscleFocusSummary(anatomySummary, 3);

  const primaryText = focusedMapping?.primaryMuscles
    .map((m) => ANATOMICAL_MUSCLES[m]?.label || m)
    .join(' · ');
  const secondaryText = focusedMapping?.secondaryMuscles
    .map((m) => ANATOMICAL_MUSCLES[m]?.label || m)
    .join(' · ');

  const handleSetView = (next: 'front' | 'back') => {
    if (exerciseKey) {
      setExerciseSideOverride({ key: exerciseKey, view: next });
    } else {
      setSummaryView(next);
    }
  };

  return (
    <KineticTile
      tileId="workout.muscle-focus"
      layoutId="spatial-workout.muscle-focus"
      slotRole="anatomy"
      surface="obsidian"
      elevation="workspace"
      rim="default"
      entranceIndex={2}
      className="h-full min-w-0 rounded-[18px] lg:col-span-3"
      contentClassName="p-4 flex flex-col justify-between gap-2 sm:gap-1"
    >
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <span className="text-[9.5px] sm:text-[10.5px] uppercase tracking-[0.16em] sm:tracking-[0.22em] text-white/[0.52] truncate">
          MUSCLE FOCUS
        </span>

        <div
          className="inline-flex rounded-full bg-[#09090a] p-[2.5px] border border-white/[0.12] shadow-[inset_0_1px_2px_rgba(0,0,0,0.85)] text-[9.5px] sm:text-[10.5px]"
          role="group"
          aria-label="Muscle focus view"
        >
          <button
            type="button"
            aria-pressed={activeView === 'front'}
            onClick={() => handleSetView('front')}
            className={`px-2 sm:px-2.5 py-0.5 rounded-full transition-all duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/75 ${
              activeView === 'front'
                ? 'bg-gradient-to-b from-white/[0.22] to-white/[0.10] text-[#f6f5f2] font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_1px_3px_rgba(0,0,0,0.5)]'
                : 'text-white/[0.45] hover:text-white/[0.82]'
            }`}
          >
            Front
            {dualSide?.isDual && (
              <span className="ml-1 inline-block h-1 w-1 rounded-full bg-[#e6e5df]/80 align-middle" />
            )}
          </button>
          <button
            type="button"
            aria-pressed={activeView === 'back'}
            onClick={() => handleSetView('back')}
            className={`px-2 sm:px-2.5 py-0.5 rounded-full transition-all duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/75 ${
              activeView === 'back'
                ? 'bg-gradient-to-b from-white/[0.22] to-white/[0.10] text-[#f6f5f2] font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_1px_3px_rgba(0,0,0,0.5)]'
                : 'text-white/[0.45] hover:text-white/[0.82]'
            }`}
          >
            Back
            {dualSide?.isDual && (
              <span className="ml-1 inline-block h-1 w-1 rounded-full bg-[#e6e5df]/80 align-middle" />
            )}
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={onOpenAnatomyPage}
        aria-label="Inspect full muscle anatomy"
        className="flex-1 flex items-center justify-center py-1 group focus:outline-none focus-visible:ring-1 focus-visible:ring-white/60 rounded-lg"
      >
        <MonochromeAnatomyDiagram
          activationMap={activeActivationMap}
          view={activeView}
          variant={activeVariant}
          className="h-[112px] xl:h-[126px] group-hover:scale-[1.03] motion-reduce:group-hover:scale-100 transition-transform duration-300 motion-reduce:transition-none"
        />
      </button>

      {focusedExercise && focusedMapping ? (
        <div className="space-y-0.5 text-center border-t border-white/[0.07] pt-1.5">
          <div className="flex items-center justify-center gap-1.5 min-w-0">
            <span className="text-[12px] font-normal text-[#f5f4f0] truncate">
              {formatExerciseDisplayName(focusedExercise.exerciseName)}
            </span>
            {onClearFocus && (
              <button
                type="button"
                onClick={onClearFocus}
                className="kinetic-pill-smoked shrink-0 rounded-full px-2 py-0.5 text-[9.5px] uppercase tracking-[0.12em] text-[#e6e5df] hover:text-white"
              >
                All
              </button>
            )}
          </div>
          {primaryText && (
            <div className="text-[10px] font-light text-white/[0.72] leading-snug">
              Primary: {primaryText}
            </div>
          )}
          {secondaryText && (
            <div className="text-[9.5px] font-light text-white/[0.45] leading-snug">
              Secondary: {secondaryText}
            </div>
          )}
        </div>
      ) : (
        <div className="text-center border-t border-white/[0.07] pt-1.5">
          <span className="text-[11px] font-light text-white/[0.66]">
            {labels}
          </span>
        </div>
      )}
    </KineticTile>
  );
};
