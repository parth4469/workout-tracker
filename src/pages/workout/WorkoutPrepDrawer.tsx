import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  BookmarkCheck,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { KineticTile } from '../../components/kinetic';
import { MonochromeAnatomyDiagram } from '../../components/anatomy/MonochromeAnatomyDiagram';
import {
  buildActivationMapFromMapping,
  getDetailVariantForMuscles,
  getDualSideInfo,
  getPreferredViewForMapping,
} from '../../components/anatomy/anatomyAssets';
import { ANATOMICAL_MUSCLES, resolveExerciseAnatomy } from '../../domain/engines/anatomyEngine';
import { ArrowUpRightThin } from '../../components/FeatureIcons';
import {
  Exercise,
  WeightUnit,
  Workout,
  WorkoutTemplate,
  WorkoutTemplateExercise,
} from '../../domain/models/workout';
import { PreparedWorkoutPlan } from '../../domain/engines/workoutPrepEngine';
import { getLastExercisePerformances } from '../../domain/engines/overloadEngine';
import { formatDate } from '../../utils/formatters';

export interface WorkoutPrepDrawerProps {
  isOpen: boolean;
  suppressEscape?: boolean;
  plan: PreparedWorkoutPlan;
  templates: WorkoutTemplate[];
  exercisesCatalog: Exercise[];
  workouts: Workout[];
  unit: WeightUnit;
  onSelectTemplate: (template: WorkoutTemplate) => void;
  onCreateBlankPlan: () => void;
  onRenamePlan: (name: string) => void;
  onUpdateItem: (index: number, patch: Partial<WorkoutTemplateExercise>) => void;
  onMoveItem: (fromIndex: number, toIndex: number) => void;
  onRemoveItem: (index: number) => void;
  selectedIndex?: number | null;
  onSelectIndex?: (index: number | null) => void;
  onOpenAddPicker: () => void;
  onOpenSubstitutePicker: (index: number, item: WorkoutTemplateExercise) => void;
  onSaveTemplate: (asNew: boolean) => void;
  onBeginWorkout: () => void;
  onClose: () => void;
}

export const WorkoutPrepDrawer: React.FC<WorkoutPrepDrawerProps> = ({
  isOpen,
  suppressEscape = false,
  plan,
  templates,
  exercisesCatalog,
  workouts,
  unit,
  onSelectTemplate,
  onCreateBlankPlan,
  onRenamePlan,
  onUpdateItem,
  onMoveItem,
  onRemoveItem,
  selectedIndex = null,
  onSelectIndex,
  onOpenAddPicker,
  onOpenSubstitutePicker,
  onSaveTemplate,
  onBeginWorkout,
  onClose,
}) => {
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);
  const [sideOverride, setSideOverride] = useState<{ key: string; view: 'front' | 'back' } | null>(null);

  useEffect(() => {
    if (!isOpen || suppressEscape) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, suppressEscape, onClose]);

  const focusedItem =
    selectedIndex !== null && plan.exercises[selectedIndex]
      ? plan.exercises[selectedIndex]
      : null;

  const focusedMapping = useMemo(() => {
    if (!focusedItem) return null;
    return resolveExerciseAnatomy(
      focusedItem.exerciseId,
      focusedItem.exerciseName,
      focusedItem.muscleGroup,
      exercisesCatalog
    );
  }, [focusedItem, exercisesCatalog]);

  const focusedKey = focusedItem ? `${selectedIndex}:${focusedItem.exerciseId}` : null;
  const dualSide = useMemo(
    () => (focusedMapping ? getDualSideInfo(focusedMapping) : null),
    [focusedMapping]
  );
  const activeView: 'front' | 'back' =
    focusedMapping && focusedKey
      ? sideOverride?.key === focusedKey
        ? sideOverride.view
        : getPreferredViewForMapping(focusedMapping)
      : 'front';
  const focusedActivation = useMemo(
    () => (focusedMapping ? buildActivationMapFromMapping(focusedMapping) : {}),
    [focusedMapping]
  );
  const focusedVariant = useMemo(
    () =>
      focusedMapping
        ? getDetailVariantForMuscles(
            [...focusedMapping.primaryMuscles, ...focusedMapping.secondaryMuscles],
            activeView
          )
        : 'torso-front',
    [focusedMapping, activeView]
  );

  if (!isOpen) return null;

  const catalogMap = new Map(exercisesCatalog.map((e) => [e.id, e]));

  const handleSaveTemplate = (asNew: boolean) => {
    onSaveTemplate(asNew);
    setSavedFeedback(asNew ? 'Saved as new template' : 'Template updated');
    setTimeout(() => setSavedFeedback(null), 2200);
  };

  const modalNode = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Workout Preparation Sequence"
      className="fixed inset-0 z-[var(--k-z-overlay)] flex items-center justify-center p-3 sm:p-6"
    >
      <button
        type="button"
        aria-label="Close preparation panel"
        onClick={onClose}
        className="fixed inset-0 bg-black/75 backdrop-blur-md cursor-default"
      />

      <div className="relative z-10 w-[94vw] max-w-2xl max-h-[90dvh] flex flex-col">
        <KineticTile
          tileId="workout.prep-drawer"
          surface="obsidian"
          elevation="front"
          rim="bright"
          specularBloom
          animateEntrance={false}
          className="flex flex-col max-h-[90dvh] rounded-[18px] overflow-hidden"
          contentClassName="flex flex-col max-h-[90dvh] min-h-0"
        >
          {/* Sticky Top Header */}
          <div className="shrink-0 px-5 sm:px-7 pt-5 sm:pt-6 pb-4 border-b border-white/[0.08] bg-white/[0.015] flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <span className="block text-[10px] uppercase tracking-[0.24em] text-white/[0.52]">
                PREPARE SESSION // SEQUENCE BUILDER
              </span>
              <input
                type="text"
                aria-label="Session Name"
                value={plan.name}
                onChange={(e) => onRenamePlan(e.target.value)}
                className="mt-1 w-full rounded-[8px] px-2.5 py-1 -ml-2.5 bg-transparent text-[1.45rem] sm:text-[1.75rem] font-normal tracking-[-0.02em] text-[#f5f4f0] border border-transparent hover:border-white/[0.10] focus:bg-white/[0.04] focus:border-white/[0.25] focus:outline-none transition-colors"
              />
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close preparation sheet"
              className="kinetic-icon-circle w-9 h-9 rounded-full flex items-center justify-center text-[#dcdbd6] hover:text-white shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/75"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Wrapped Template Selector Bar (Zero Horizontal Scrollbar) */}
          <div className="shrink-0 px-5 sm:px-7 pt-3.5 pb-3 border-b border-white/[0.06] bg-white/[0.01]">
            <div className="text-[10px] uppercase tracking-[0.18em] text-white/[0.45] mb-2">
              Load Template or Start Custom
            </div>
            <div className="flex flex-wrap gap-1.5">
              {templates.map((tpl) => {
                const active = plan.sourceTemplateId === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => onSelectTemplate(tpl)}
                    className={`rounded-full px-3.5 py-1.5 text-[11.5px] transition-all min-h-[32px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/75 ${
                      active
                        ? 'bg-gradient-to-b from-white to-[#e3e2dd] text-[#0a0a09] font-medium border border-white shadow-[0_2px_10px_rgba(255,255,255,0.14)]'
                        : 'kinetic-pill-smoked text-[#d8d7d1] hover:text-white'
                    }`}
                  >
                    {tpl.name}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={onCreateBlankPlan}
                className="rounded-full border border-dashed border-white/[0.24] bg-white/[0.02] hover:border-white/[0.45] hover:bg-white/[0.05] px-3.5 py-1.5 text-[11.5px] text-white/[0.64] hover:text-white min-h-[32px] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/75"
              >
                + Blank Custom
              </button>
            </div>
          </div>

          {/* Optional Selected Exercise Muscle Focus Preview */}
          {focusedItem && focusedMapping && (
            <div className="shrink-0 mx-5 sm:mx-7 mt-3 rounded-[12px] border border-white/[0.10] bg-white/[0.025] px-3.5 py-2.5 flex items-center gap-3.5">
              <div className="w-[68px] h-[70px] shrink-0 flex items-center justify-center">
                <MonochromeAnatomyDiagram
                  variant={focusedVariant}
                  view={activeView}
                  activationMap={focusedActivation}
                  className="h-[68px]"
                />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12.5px] font-medium text-[#f5f4f0] truncate">
                    {focusedItem.exerciseName}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {dualSide?.isDual && focusedKey && (
                      <div
                        className="inline-flex rounded-full bg-[#09090a] p-[2px] border border-white/[0.12] text-[9.5px]"
                        role="group"
                        aria-label="Focused anatomy side"
                      >
                        <button
                          type="button"
                          aria-pressed={activeView === 'front'}
                          onClick={() => setSideOverride({ key: focusedKey, view: 'front' })}
                          className={`px-2 py-0.5 rounded-full ${
                            activeView === 'front' ? 'bg-white/15 text-[#f5f4f0]' : 'text-white/[0.45]'
                          }`}
                        >
                          Front
                        </button>
                        <button
                          type="button"
                          aria-pressed={activeView === 'back'}
                          onClick={() => setSideOverride({ key: focusedKey, view: 'back' })}
                          className={`px-2 py-0.5 rounded-full ${
                            activeView === 'back' ? 'bg-white/15 text-[#f5f4f0]' : 'text-white/[0.45]'
                          }`}
                        >
                          Back
                        </button>
                      </div>
                    )}
                    {onSelectIndex && (
                      <button
                        type="button"
                        onClick={() => onSelectIndex(null)}
                        aria-label="Clear focused exercise"
                        className="p-1 rounded-full text-white/[0.5] hover:text-white transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <div className="text-[10.5px] text-[#dcdbd6] truncate">
                  Primary: {focusedMapping.primaryMuscles.map((m) => ANATOMICAL_MUSCLES[m]?.label || m).join(' · ')}
                </div>
                {focusedMapping.secondaryMuscles.length > 0 && (
                  <div className="text-[10px] text-white/[0.45] truncate">
                    Secondary: {focusedMapping.secondaryMuscles.map((m) => ANATOMICAL_MUSCLES[m]?.label || m).join(' · ')}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Editable Ordered Exercise Sequence (Custom Thin Dark Scrollbar) */}
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain kinetic-scroll px-5 sm:px-7 py-4 space-y-2.5">
            {plan.exercises.length === 0 ? (
              <div className="rounded-[14px] border border-dashed border-white/[0.15] bg-white/[0.02] p-8 text-center">
                <p className="text-[14px] text-[#e8e7e1]">Your exercise sequence is empty.</p>
                <p className="text-[12.5px] text-white/[0.48] mt-1">
                  Choose a split preset above or add movements from the catalog.
                </p>
                <button
                  type="button"
                  onClick={onOpenAddPicker}
                  className="mt-4 kinetic-pill-smoked inline-flex items-center gap-2 rounded-full px-4 py-2 text-[12.5px] font-medium text-[#f2f1ed] hover:text-white"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Exercise</span>
                </button>
              </div>
            ) : (
              plan.exercises.map((item, idx) => {
                const catalogEx = catalogMap.get(item.exerciseId);
                const prevHistory = getLastExercisePerformances(item.exerciseId, workouts, unit, 1);
                const last = prevHistory[0];

                const prevLabel = last
                  ? last.maxWeight > 0
                    ? `Last: ${last.maxWeight} ${unit} × ${last.maxReps} reps (${formatDate(last.date)})`
                    : last.maxDuration > 0
                      ? `Last: ${last.maxDuration}s hold (${formatDate(last.date)})`
                      : `Last: ${last.maxReps} reps (${formatDate(last.date)})`
                  : 'No prior recorded session';

                const isSelected = selectedIndex === idx;

                return (
                  <div
                    key={`${item.exerciseId}-${idx}`}
                    className={`rounded-[14px] border p-3.5 sm:p-4 space-y-3 transition-colors motion-reduce:transition-none ${
                      isSelected
                        ? 'border-white/[0.3] bg-white/[0.055]'
                        : 'border-white/[0.09] bg-white/[0.025] hover:border-white/[0.16]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <button
                        type="button"
                        aria-pressed={onSelectIndex ? isSelected : undefined}
                        onClick={() => onSelectIndex?.(isSelected ? null : idx)}
                        className="flex items-start gap-3 min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/65 rounded-md"
                      >
                        <span
                          className={`w-7 h-7 rounded-full border flex items-center justify-center text-[11px] font-mono tabular-nums shrink-0 mt-0.5 ${
                            isSelected
                              ? 'border-white/75 bg-white/[0.16] text-white'
                              : 'border-white/[0.16] bg-white/[0.04] text-white/[0.64]'
                          }`}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <div className="min-w-0">
                          <div className="text-[14px] font-normal text-[#f5f4f0] truncate">
                            {item.exerciseName}
                          </div>
                          <div className="text-[11px] text-white/[0.5] mt-0.5 truncate">
                            {item.muscleGroup} · {prevLabel}
                          </div>
                        </div>
                      </button>

                      {/* Sequence Controls */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onMoveItem(idx, idx - 1)}
                          disabled={idx === 0}
                          aria-label={`Move ${item.exerciseName} up`}
                          className="w-7 h-7 rounded-full border border-white/[0.12] bg-white/[0.03] hover:border-white/35 hover:bg-white/[0.08] text-white/[0.62] hover:text-white disabled:opacity-25 disabled:pointer-events-none flex items-center justify-center transition-colors"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onMoveItem(idx, idx + 1)}
                          disabled={idx === plan.exercises.length - 1}
                          aria-label={`Move ${item.exerciseName} down`}
                          className="w-7 h-7 rounded-full border border-white/[0.12] bg-white/[0.03] hover:border-white/35 hover:bg-white/[0.08] text-white/[0.62] hover:text-white disabled:opacity-25 disabled:pointer-events-none flex items-center justify-center transition-colors"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenSubstitutePicker(idx, item)}
                          aria-label={`Substitute ${item.exerciseName}`}
                          title="Substitute exercise"
                          className="w-7 h-7 rounded-full border border-white/[0.12] bg-white/[0.03] hover:border-white/35 hover:bg-white/[0.08] text-white/[0.62] hover:text-white flex items-center justify-center transition-colors"
                        >
                          <ArrowLeftRight className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(idx)}
                          aria-label={`Remove ${item.exerciseName}`}
                          className="w-7 h-7 rounded-full border border-white/[0.12] bg-white/[0.03] hover:border-white/40 hover:bg-white/[0.08] text-white/[0.58] hover:text-white flex items-center justify-center transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Recessed Obsidian Targets */}
                    <div className="grid grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[9.5px] uppercase tracking-[0.16em] text-white/[0.45] mb-1">
                          Sets
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={12}
                          value={item.targetSets}
                          onChange={(e) =>
                            onUpdateItem(idx, { targetSets: Math.max(1, Number(e.target.value) || 1) })
                          }
                          className="w-full tabular-nums rounded-[10px] bg-white/[0.04] border border-white/[0.10] px-3 py-1.5 text-[13px] text-[#f3f2ee] focus:border-white/[0.38] focus:bg-white/[0.06] focus:outline-none transition-colors"
                        />
                      </div>

                      {catalogEx?.requiresDuration || item.targetDuration !== undefined ? (
                        <div>
                          <label className="block text-[9.5px] uppercase tracking-[0.16em] text-white/[0.45] mb-1">
                            Hold (sec)
                          </label>
                          <input
                            type="number"
                            min={5}
                            max={3600}
                            value={item.targetDuration ?? 45}
                            onChange={(e) =>
                              onUpdateItem(idx, {
                                targetDuration: Math.max(5, Number(e.target.value) || 30),
                              })
                            }
                            className="w-full tabular-nums rounded-[10px] bg-white/[0.04] border border-white/[0.10] px-3 py-1.5 text-[13px] text-[#f3f2ee] focus:border-white/[0.38] focus:bg-white/[0.06] focus:outline-none transition-colors"
                          />
                        </div>
                      ) : (
                        <div>
                          <label className="block text-[9.5px] uppercase tracking-[0.16em] text-white/[0.45] mb-1">
                            Target Reps
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={200}
                            value={item.targetReps ?? 10}
                            onChange={(e) =>
                              onUpdateItem(idx, {
                                targetReps: Math.max(1, Number(e.target.value) || 1),
                              })
                            }
                            className="w-full tabular-nums rounded-[10px] bg-white/[0.04] border border-white/[0.10] px-3 py-1.5 text-[13px] text-[#f3f2ee] focus:border-white/[0.38] focus:bg-white/[0.06] focus:outline-none transition-colors"
                          />
                        </div>
                      )}

                      {catalogEx?.requiresWeight || item.targetWeight !== undefined ? (
                        <div>
                          <label className="block text-[9.5px] uppercase tracking-[0.16em] text-white/[0.45] mb-1">
                            Weight ({unit})
                          </label>
                          <input
                            type="number"
                            min={0}
                            step="0.5"
                            value={item.targetWeight ?? 0}
                            onChange={(e) =>
                              onUpdateItem(idx, {
                                targetWeight: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-full tabular-nums rounded-[10px] bg-white/[0.04] border border-white/[0.10] px-3 py-1.5 text-[13px] text-[#f3f2ee] focus:border-white/[0.38] focus:bg-white/[0.06] focus:outline-none transition-colors"
                          />
                        </div>
                      ) : (
                        <div>
                          <label className="block text-[9.5px] uppercase tracking-[0.16em] text-white/[0.45] mb-1">
                            Rest (sec)
                          </label>
                          <input
                            type="number"
                            min={15}
                            max={300}
                            step={5}
                            value={item.restTime ?? 60}
                            onChange={(e) =>
                              onUpdateItem(idx, {
                                restTime: Math.max(15, Number(e.target.value) || 60),
                              })
                            }
                            className="w-full tabular-nums rounded-[10px] bg-white/[0.04] border border-white/[0.10] px-3 py-1.5 text-[13px] text-[#f3f2ee] focus:border-white/[0.38] focus:bg-white/[0.06] focus:outline-none transition-colors"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Sticky Frosted Footer Controls */}
          <div className="shrink-0 px-5 sm:px-7 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] border-t border-white/[0.10] bg-[#0a0a0c]/90 backdrop-blur-md space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={onOpenAddPicker}
                className="kinetic-pill-smoked inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-normal text-[#f2f1ed] hover:text-white min-h-[36px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/75"
              >
                <Plus className="w-3.5 h-3.5 text-white/[0.75]" />
                <span>Add Exercise</span>
              </button>

              <div className="flex flex-wrap items-center gap-2">
                {savedFeedback && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.18] bg-white/[0.06] px-2.5 py-1 text-[11px] text-[#f5f4f0]">
                    <BookmarkCheck className="w-3.5 h-3.5" />
                    <span>{savedFeedback}</span>
                  </span>
                )}
                {plan.sourceTemplateId && (
                  <button
                    type="button"
                    onClick={() => handleSaveTemplate(false)}
                    disabled={plan.exercises.length === 0}
                    className="kinetic-pill-smoked rounded-full px-3 py-1.5 text-[11.5px] text-[#dcdbd6] hover:text-white disabled:opacity-35 disabled:pointer-events-none min-h-[32px]"
                  >
                    Update template
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleSaveTemplate(true)}
                  disabled={plan.exercises.length === 0}
                  className="kinetic-pill-smoked rounded-full px-3 py-1.5 text-[11.5px] text-[#dcdbd6] hover:text-white disabled:opacity-35 disabled:pointer-events-none min-h-[32px]"
                >
                  Save as template
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={onBeginWorkout}
              disabled={plan.exercises.length === 0}
              className="kinetic-cta-bezel group w-full rounded-full p-[3.5px] cursor-pointer disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/80"
            >
              <span className="kinetic-cta-bezel-inner relative z-10 flex w-full items-center justify-center gap-3 rounded-full px-6 py-3 text-[13.5px] font-medium tracking-[0.02em] text-[#0a0a09] leading-none min-h-[44px]">
                <span>Begin workout ({plan.exercises.length} exercises)</span>
                <ArrowUpRightThin className="kinetic-arrow w-4 h-4 text-[#0a0a09] shrink-0" />
              </span>
            </button>
          </div>
        </KineticTile>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalNode, document.body);
  }
  return modalNode;
};
