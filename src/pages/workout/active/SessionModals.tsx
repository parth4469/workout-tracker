import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Award, CheckCircle2, X } from 'lucide-react';
import { KineticTile } from '../../../components/kinetic';
import { ArrowUpRightThin } from '../../../components/FeatureIcons';
import { PersonalRecord, WeightUnit, Workout } from '../../../domain/models/workout';
import { calculateNormalizedWorkoutVolume } from '../../../domain/calculations/unitsAndMetrics';
import { WorkoutCalorieBreakdown } from '../../../domain/engines/calorieEngine';
import { formatDurationHuman, formatNumber } from '../../../utils/formatters';

interface DiscardConfirmModalProps {
  isOpen: boolean;
  workoutName: string;
  completedSets: number;
  onConfirmDiscard: () => void;
  onClose: () => void;
}

export const DiscardConfirmModal: React.FC<DiscardConfirmModalProps> = ({
  isOpen,
  workoutName,
  completedSets,
  onConfirmDiscard,
  onClose,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const node = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Discard active workout"
      className="fixed inset-0 z-[calc(var(--k-z-overlay)+15)] flex items-center justify-center p-4"
    >
      <button
        type="button"
        aria-label="Keep training"
        onClick={onClose}
        className="fixed inset-0 bg-black/75 backdrop-blur-md cursor-default"
      />
      <div className="relative z-10 w-[92vw] max-w-md max-h-[90dvh] flex flex-col">
        <KineticTile
          tileId="active.discard-modal"
          surface="obsidian"
          elevation="front"
          rim="bright"
          specularBloom
          animateEntrance={false}
          className="rounded-[18px] overflow-hidden max-h-[90dvh] flex flex-col"
          contentClassName="p-5 sm:p-6 space-y-5 overflow-y-auto overscroll-contain kinetic-scroll"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-[10px] uppercase tracking-[0.22em] text-white/[0.5]">
                SESSION SAFETY
              </span>
              <h3 className="text-[1.3rem] font-normal text-[#f5f4f0] mt-1">
                Discard {workoutName}?
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cancel discard"
              className="kinetic-icon-circle w-8 h-8 rounded-full flex items-center justify-center text-white/[0.65] hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-[13px] font-light text-white/[0.65] leading-relaxed">
            {completedSets > 0
              ? `You have ${completedSets} completed set${completedSets === 1 ? '' : 's'} in this live workout. Discarding removes this session without saving it to your history.`
              : 'Discarding closes this active workout session and returns you to The Training Room.'}
          </p>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="kinetic-pill-smoked rounded-full px-4 py-2 text-[12.5px] text-[#f2f1ed] hover:text-white min-h-[38px]"
            >
              Keep Training
            </button>
            <button
              type="button"
              onClick={onConfirmDiscard}
              className="rounded-full border border-white/35 bg-white/[0.14] hover:bg-white/[0.24] px-4 py-2 text-[12.5px] font-medium text-white min-h-[38px] transition-colors"
            >
              Discard Session
            </button>
          </div>
        </KineticTile>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(node, document.body) : node;
};

interface FinishConfirmModalProps {
  isOpen: boolean;
  initialName: string;
  completedSets: number;
  incompleteSets: number;
  onConfirmFinish: (meta: { name: string; rpe?: number; notes?: string }) => void;
  onClose: () => void;
}

export const FinishConfirmModal: React.FC<FinishConfirmModalProps> = ({
  isOpen,
  initialName,
  completedSets,
  incompleteSets,
  onConfirmFinish,
  onClose,
}) => {
  const [name, setName] = useState(initialName);
  const [rpe, setRpe] = useState<string>('8');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (isOpen) {
      setName(initialName);
    }
  }, [isOpen, initialName]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericRpe = Number(rpe);
    onConfirmFinish({
      name: name.trim() || initialName,
      rpe: Number.isFinite(numericRpe) && numericRpe >= 1 && numericRpe <= 10 ? numericRpe : undefined,
      notes: notes.trim() || undefined,
    });
  };

  const node = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Finish Workout Review"
      className="fixed inset-0 z-[calc(var(--k-z-overlay)+15)] flex items-center justify-center p-4"
    >
      <button
        type="button"
        aria-label="Continue training"
        onClick={onClose}
        className="fixed inset-0 bg-black/75 backdrop-blur-md cursor-default"
      />

      <div className="relative z-10 w-[94vw] max-w-lg max-h-[90dvh] flex flex-col">
        <KineticTile
          tileId="active.finish-modal"
          surface="obsidian"
          elevation="front"
          rim="bright"
          specularBloom
          animateEntrance={false}
          className="rounded-[18px] overflow-hidden max-h-[90dvh] flex flex-col"
          contentClassName="p-5 sm:p-6 space-y-5 overflow-y-auto overscroll-contain kinetic-scroll"
        >
          <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] pb-3.5">
            <div>
              <span className="text-[10px] uppercase tracking-[0.22em] text-white/[0.52]">
                COMPLETE SESSION
              </span>
              <h3 className="text-[1.35rem] font-normal text-[#f5f4f0] mt-1">
                Review & Save Workout
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Back to workout"
              className="kinetic-icon-circle w-8 h-8 rounded-full flex items-center justify-center text-white/[0.65] hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="rounded-[12px] border border-white/[0.10] bg-white/[0.03] px-3.5 py-2.5 text-[12px] text-white/[0.72]">
              <strong className="font-medium text-white tabular-nums">{completedSets}</strong> completed set
              {completedSets === 1 ? '' : 's'} will be logged
              {incompleteSets > 0 && (
                <span className="text-white/[0.5]">
                  {' '}
                  · {incompleteSets} uncompleted set{incompleteSets === 1 ? '' : 's'} will be omitted from tonnage & PRs.
                </span>
              )}
            </div>

            <div>
              <label htmlFor="finish-name" className="block text-[10px] uppercase tracking-[0.18em] text-white/[0.48] mb-1.5">
                Workout Title
              </label>
              <input
                id="finish-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-[10px] bg-white/[0.04] border border-white/[0.12] px-3.5 py-2 text-[14px] text-[#f5f4f0] focus:border-white/[0.4] focus:outline-none"
              />
            </div>

            <div>
              <span
                id="finish-rpe-label"
                className="block text-[10px] uppercase tracking-[0.18em] text-white/[0.48] mb-1.5"
              >
                Session RPE (1–10 Effort)
              </span>
              <div
                role="group"
                aria-labelledby="finish-rpe-label"
                className="flex flex-wrap gap-1.5"
              >
                {['6', '7', '8', '8.5', '9', '9.5', '10'].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setRpe(val)}
                    className={`rounded-full px-3 py-1 text-[12px] tabular-nums border transition-colors ${
                      rpe === val
                        ? 'bg-[#eae8e1] border-[#eae8e1] text-[#0a0a09] font-medium'
                        : 'border-white/[0.12] bg-white/[0.03] text-white/[0.68] hover:text-white'
                    }`}
                  >
                    {val}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="finish-notes" className="block text-[10px] uppercase tracking-[0.18em] text-white/[0.48] mb-1.5">
                Session Notes (Optional)
              </label>
              <textarea
                id="finish-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Energy levels, bar speed, cues for next session..."
                className="w-full rounded-[10px] bg-white/[0.04] border border-white/[0.12] px-3.5 py-2 text-[13px] text-[#f5f4f0] placeholder:text-white/[0.35] focus:border-white/[0.4] focus:outline-none resize-none"
              />
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="kinetic-pill-smoked rounded-full px-4 py-2.5 text-[12.5px] text-[#dcdbd6] hover:text-white min-h-[42px]"
              >
                Keep Logging
              </button>
              <button
                type="submit"
                className="kinetic-cta-bezel flex-1 rounded-full p-[3px] cursor-pointer"
              >
                <span className="kinetic-cta-bezel-inner flex w-full items-center justify-center gap-2.5 rounded-full px-5 py-2.5 text-[13.5px] font-medium text-[#0a0a09] min-h-[40px]">
                  <span>Save & Finish Workout</span>
                  <ArrowUpRightThin className="kinetic-arrow w-4 h-4 text-[#0a0a09]" />
                </span>
              </button>
            </div>
          </form>
        </KineticTile>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(node, document.body) : node;
};

export interface SessionSummaryViewProps {
  savedWorkout: Workout;
  newRecords: PersonalRecord[];
  calorieBreakdown?: WorkoutCalorieBreakdown;
  unit: WeightUnit;
  onViewDashboard: () => void;
  onBackToTrainingRoom: () => void;
}

export const SessionSummaryView: React.FC<SessionSummaryViewProps> = ({
  savedWorkout,
  newRecords,
  calorieBreakdown,
  unit,
  onViewDashboard,
  onBackToTrainingRoom,
}) => {
  const normalizedVol = calculateNormalizedWorkoutVolume(savedWorkout, unit);
  const muscleGroups = Array.from(new Set(savedWorkout.exercises.map((e) => e.muscleGroup)));
  const totalCalories = calorieBreakdown?.totalCalories ?? 0;

  return (
    <div className="max-w-3xl mx-auto py-4">
      <KineticTile
        tileId="active.session-summary"
        slotRole="primary"
        surface="elevated"
        elevation="front"
        rim="bright"
        specularBloom
        className="rounded-[18px] overflow-hidden"
        contentClassName="p-6 sm:p-8 space-y-6"
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.10] pb-5">
          <div>
            <span className="inline-flex items-center gap-2 text-[10.5px] uppercase tracking-[0.24em] text-white/[0.64]">
              <CheckCircle2 className="w-3.5 h-3.5 text-white" />
              <span>SESSION RECORDED · HISTORY SYNCED</span>
            </span>
            <h2 className="text-[1.9rem] sm:text-[2.35rem] font-normal tracking-[-0.02em] text-[#f5f4f0] mt-2 leading-tight">
              {savedWorkout.name}
            </h2>
            {muscleGroups.length > 0 && (
              <p className="text-[13px] font-light text-white/[0.58] mt-1">
                {muscleGroups.join(' · ')}
              </p>
            )}
          </div>
        </div>

        {/* Summary Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 py-2">
          <div>
            <div className="text-[1.5rem] font-light tabular-nums text-[#f5f4f0] leading-none">
              {formatDurationHuman(savedWorkout.duration)}
            </div>
            <div className="mt-1.5 text-[11px] text-white/[0.5]">Net Duration</div>
          </div>

          <div>
            <div className="text-[1.5rem] font-light tabular-nums text-[#f5f4f0] leading-none">
              {savedWorkout.totalSets}
            </div>
            <div className="mt-1.5 text-[11px] text-white/[0.5]">Completed Sets</div>
          </div>

          <div>
            <div className="text-[1.5rem] font-light tabular-nums text-[#f5f4f0] leading-none">
              {formatNumber(normalizedVol, 0)} <span className="text-[0.9rem] text-white/[0.58]">{unit}</span>
            </div>
            <div className="mt-1.5 text-[11px] text-white/[0.5]">Total Volume</div>
          </div>

          <div>
            <div className="text-[1.5rem] font-light tabular-nums text-[#f5f4f0] leading-none">
              {formatNumber(totalCalories, 1)} <span className="text-[0.9rem] text-white/[0.58]">kcal</span>
            </div>
            <div className="mt-1.5 text-[11px] text-white/[0.5]">Energy Expended</div>
          </div>

          <div>
            <div className="text-[1.5rem] font-light tabular-nums text-[#f5f4f0] leading-none">
              {newRecords.length}
            </div>
            <div className="mt-1.5 text-[11px] text-white/[0.5]">New PRs</div>
          </div>
        </div>

        {/* Per-Exercise Biometric Calorie Breakdown */}
        {calorieBreakdown && calorieBreakdown.exercises.some((ex) => ex.completedSets > 0) && (
          <div className="rounded-[14px] border border-white/[0.11] bg-white/[0.025] p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.2em] text-white/[0.56]">
              <span>PER-EXERCISE ENERGY EXPENDITURE</span>
              <span className="tabular-nums text-white/[0.45]">
                BMR {formatNumber(calorieBreakdown.biometrics.bmr, 0)} kcal/d · {calorieBreakdown.biometrics.weightKg} kg
              </span>
            </div>
            <div className="divide-y divide-white/[0.07]">
              {calorieBreakdown.exercises
                .filter((ex) => ex.completedSets > 0)
                .map((ex) => (
                  <div
                    key={ex.workoutExerciseId}
                    className="py-2 flex flex-wrap items-center justify-between gap-2 text-[12px]"
                  >
                    <div className="min-w-0">
                      <span className="text-[#f5f4f0] font-normal">{ex.exerciseName}</span>
                      <span className="ml-2 text-[10.5px] text-white/[0.45] tabular-nums">
                        {ex.completedSets} sets{ex.totalReps > 0 ? ` · ${ex.totalReps} reps` : ''}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 tabular-nums text-white/[0.7] shrink-0">
                      <span className="text-[11px] text-white/[0.46]">
                        {ex.avgCaloriesPerRep !== null
                          ? `${ex.avgCaloriesPerRep} kcal/rep`
                          : ex.avgCaloriesPerMinute !== null
                            ? `${ex.avgCaloriesPerMinute} kcal/min`
                            : `${ex.avgCaloriesPerSet} kcal/set`}
                      </span>
                      <span className="font-medium text-[#f5f4f0]">
                        {formatNumber(ex.totalCalories, 1)} kcal
                      </span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Monochrome New Personal Records */}
        {newRecords.length > 0 && (
          <div className="rounded-[14px] border border-white/[0.16] bg-white/[0.03] p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-[10.5px] uppercase tracking-[0.2em] text-white/[0.72]">
              <Award className="w-3.5 h-3.5" />
              <span>PERSONAL RECORDS BROKEN</span>
            </div>
            <div className="divide-y divide-white/[0.07]">
              {newRecords.slice(0, 6).map((pr) => (
                <div key={pr.id} className="py-2 flex items-center justify-between gap-3 text-[12.5px]">
                  <div className="min-w-0">
                    <span className="text-[#f5f4f0] font-normal">{pr.exerciseName}</span>
                    <span className="ml-2 text-[10.5px] uppercase tracking-[0.12em] text-white/[0.48]">
                      {pr.type.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="tabular-nums text-white shrink-0">
                    {pr.previousValue !== undefined && (
                      <span className="text-white/[0.42] mr-2 line-through">
                        {pr.previousValue}
                      </span>
                    )}
                    <span className="font-medium">
                      {pr.value} {pr.unit}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
          <button
            type="button"
            onClick={onViewDashboard}
            className="kinetic-cta-bezel flex-1 rounded-full p-[3px] cursor-pointer"
          >
            <span className="kinetic-cta-bezel-inner flex w-full items-center justify-center gap-2.5 rounded-full px-6 py-3 text-[13.5px] font-medium text-[#0a0a09] min-h-[44px]">
              <span>View Dashboard</span>
              <ArrowUpRightThin className="kinetic-arrow w-4 h-4 text-[#0a0a09]" />
            </span>
          </button>

          <button
            type="button"
            onClick={onBackToTrainingRoom}
            className="kinetic-pill-smoked rounded-full px-5 py-3 text-[13px] text-[#eae8e1] hover:text-white min-h-[44px]"
          >
            Back to Training Room
          </button>
        </div>
      </KineticTile>
    </div>
  );
};
