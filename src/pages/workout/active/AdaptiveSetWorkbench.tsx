import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  FileText,
  Flame,
  Minus,
  Plus,
  Timer,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { KineticTile } from '../../../components/kinetic';
import { ArrowUpRightThin } from '../../../components/FeatureIcons';
import {
  WeightUnit,
  Workout,
  WorkoutExercise,
  WorkoutSet,
  WorkoutSetType,
} from '../../../domain/models/workout';
import {
  getLastExercisePerformances,
  getOverloadSuggestion,
} from '../../../domain/engines/overloadEngine';
import { convertWeight } from '../../../domain/calculations/unitsAndMetrics';
import { formatExerciseDisplayName, formatPace, formatSecondsToTime } from '../../../utils/formatters';
import { ActiveSetTimer } from './ActiveSetTimer';

const SET_TYPE_CYCLE: WorkoutSetType[] = ['working', 'warmup', 'dropset', 'failure'];
const RPE_OPTIONS = [6, 7, 7.5, 8, 8.5, 9, 9.5, 10] as const;

function nextSetType(current: WorkoutSetType): WorkoutSetType {
  const idx = SET_TYPE_CYCLE.indexOf(current);
  return SET_TYPE_CYCLE[(idx + 1) % SET_TYPE_CYCLE.length];
}

function getPreviousExerciseSets(
  exerciseId: string,
  workouts: Workout[],
  targetUnit: WeightUnit
): Array<{ weight?: number; reps?: number; duration?: number; distance?: number }> {
  const sorted = [...(workouts || [])]
    .filter((w) => w && w.status !== 'cancelled')
    .sort((a, b) => b.date.localeCompare(a.date) || b.startTime.localeCompare(a.startTime));

  for (const w of sorted) {
    const match = (w.exercises || []).find((ex) => ex && ex.exerciseId === exerciseId);
    if (!match) continue;
    const fromUnit = w.unit || 'kg';
    const completed = (match.sets || []).filter((s) => s && s.completed);
    if (completed.length === 0) continue;
    return completed.map((s) => ({
      weight:
        typeof s.weight === 'number' && s.weight > 0
          ? convertWeight(s.weight, fromUnit, targetUnit, 1)
          : undefined,
      reps: s.reps,
      duration: s.duration,
      distance: s.distance,
    }));
  }
  return [];
}

export interface AdaptiveSetWorkbenchProps {
  exercise: WorkoutExercise;
  workouts: Workout[];
  unit: WeightUnit;
  defaultRestSeconds: number;
  autoRestEnabled: boolean;
  onToggleAutoRest: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onSubstitute: () => void;
  onAddSet: (type?: WorkoutSetType) => void;
  onUpdateSet: (setId: string, patch: Partial<WorkoutSet>) => void;
  onToggleSet: (setId: string, autoStartRest: boolean) => void;
  onRemoveSet: (setId: string) => void;
  onUpdateNotes: (notes: string) => void;
}

/**
 * Interactive center execution bench adapting cleanly to every `trackingMethod`
 * (`weight_reps`, `reps`, `duration`, `duration_reps`, `distance_duration`),
 * paired with overload hints, per-set previous ghost targets, and integrated timer.
 */
export const AdaptiveSetWorkbench: React.FC<AdaptiveSetWorkbenchProps> = ({
  exercise,
  workouts,
  unit,
  defaultRestSeconds,
  autoRestEnabled,
  onToggleAutoRest,
  soundEnabled,
  onToggleSound,
  onSubstitute,
  onAddSet,
  onUpdateSet,
  onToggleSet,
  onRemoveSet,
  onUpdateNotes,
}) => {
  const [notesOpen, setNotesOpen] = useState(Boolean(exercise.notes));
  const [manualTimerOpen, setManualTimerOpen] = useState(false);
  const [showAddedWeightForReps, setShowAddedWeightForReps] = useState(
    exercise.sets.some((s) => (s.weight ?? 0) > 0)
  );

  const method = exercise.trackingMethod;
  const isTimedMethod =
    method === 'duration' || method === 'duration_reps' || method === 'distance_duration';
  const showTimer = isTimedMethod || manualTimerOpen;

  const overload = useMemo(
    () => getOverloadSuggestion(exercise.exerciseId, workouts, unit),
    [exercise.exerciseId, workouts, unit]
  );
  const lastPerf = useMemo(
    () => getLastExercisePerformances(exercise.exerciseId, workouts, unit, 1)[0],
    [exercise.exerciseId, workouts, unit]
  );
  const prevSets = useMemo(
    () => getPreviousExerciseSets(exercise.exerciseId, workouts, unit),
    [exercise.exerciseId, workouts, unit]
  );

  const firstIncompleteSet = exercise.sets.find((s) => !s.completed) || null;
  const completedCount = exercise.sets.filter((s) => s.completed).length;
  const activeSetNumber = firstIncompleteSet
    ? firstIncompleteSet.setNumber
    : Math.max(1, exercise.sets.length);
  const weightStep = unit === 'kg' ? 2.5 : 5;
  const repsWithWeight = method === 'reps' && (showAddedWeightForReps || exercise.sets.some((s) => (s.weight ?? 0) > 0));

  const formatActiveTargetChip = (): string => {
    if (!firstIncompleteSet) return `${completedCount}/${exercise.sets.length} sets logged`;
    if (method === 'distance_duration') {
      const d = firstIncompleteSet.distance ? `${firstIncompleteSet.distance}m` : '';
      const t = firstIncompleteSet.duration ? `${firstIncompleteSet.duration}s` : '';
      return [d, t].filter(Boolean).join(' · ') || 'Timed distance';
    }
    if (method === 'duration') {
      return `${firstIncompleteSet.duration ?? 45}s hold`;
    }
    if (method === 'duration_reps') {
      return `${firstIncompleteSet.duration ?? 45}s · ${firstIncompleteSet.reps ?? 10} reps`;
    }
    if ((firstIncompleteSet.weight ?? 0) > 0 || method === 'weight_reps') {
      return `${firstIncompleteSet.weight ?? 0} ${unit} × ${firstIncompleteSet.reps ?? 0} reps`;
    }
    return `${firstIncompleteSet.reps ?? 0} reps`;
  };

  const formatPrevGhost = (idx: number): string => {
    const prev = prevSets[idx];
    if (!prev) return '—';
    if (method === 'distance_duration') {
      const d = prev.distance ? `${prev.distance}m` : '';
      const t = prev.duration ? formatSecondsToTime(prev.duration) : '';
      return [d, t].filter(Boolean).join(' · ') || '—';
    }
    if (method === 'duration') {
      return prev.duration ? `${prev.duration}s` : '—';
    }
    if (method === 'duration_reps') {
      const t = prev.duration ? `${prev.duration}s` : '';
      const r = prev.reps ? `${prev.reps}r` : '';
      return [t, r].filter(Boolean).join(' · ') || '—';
    }
    if ((prev.weight ?? 0) > 0 && (prev.reps ?? 0) > 0) {
      return `${prev.weight}×${prev.reps}`;
    }
    if ((prev.reps ?? 0) > 0) {
      return `${prev.reps} reps`;
    }
    return '—';
  };

  const handleLogTimerAndComplete = (recordedSeconds: number) => {
    const target = firstIncompleteSet;
    if (!target) return;
    onUpdateSet(target.id, { duration: recordedSeconds });
    onToggleSet(target.id, autoRestEnabled);
  };

  return (
    <KineticTile
      tileId="active.workbench"
      slotRole="primary"
      surface="graphite"
      elevation="workspace"
      rim="bright"
      animateEntrance={false}
      className="rounded-[20px] lg:col-span-6"
      contentClassName="p-5 sm:p-6 flex flex-col gap-4"
    >
      {/* Exercise Title & Action Strip */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] uppercase tracking-[0.2em] text-white/[0.55] tabular-nums">
              CURRENT EXERCISE // SET {activeSetNumber} OF {Math.max(1, exercise.sets.length)}
            </span>
            <span className="rounded-full border border-white/[0.15] bg-white/[0.04] px-2 py-0.5 text-[9.5px] uppercase tracking-[0.14em] text-white/[0.72]">
              {exercise.muscleGroup}
            </span>
          </div>
          <h2 className="text-[1.45rem] sm:text-[1.75rem] font-normal tracking-[-0.02em] text-[#f5f4f0] mt-1 leading-tight">
            {formatExerciseDisplayName(exercise.exerciseName)}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {!isTimedMethod && (
            <button
              type="button"
              aria-pressed={manualTimerOpen}
              onClick={() => setManualTimerOpen((v) => !v)}
              className={`kinetic-pill-smoked inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11.5px] min-h-[40px] sm:min-h-[34px] ${
                manualTimerOpen ? 'border-white/45 text-white' : 'text-[#dcdbd6]'
              }`}
            >
              <Timer className="w-3.5 h-3.5" />
              <span>Timer</span>
            </button>
          )}

          {method === 'reps' && (
            <button
              type="button"
              aria-pressed={repsWithWeight}
              onClick={() => setShowAddedWeightForReps((v) => !v)}
              className={`kinetic-pill-smoked inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11.5px] min-h-[40px] sm:min-h-[34px] ${
                repsWithWeight ? 'border-white/45 text-white' : 'text-[#dcdbd6]'
              }`}
            >
              <Plus className="w-3 h-3" />
              <span>Weight</span>
            </button>
          )}

          <button
            type="button"
            aria-expanded={notesOpen}
            onClick={() => setNotesOpen((v) => !v)}
            className={`kinetic-pill-smoked inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11.5px] min-h-[40px] sm:min-h-[34px] ${
              notesOpen || exercise.notes ? 'border-white/40 text-white' : 'text-[#dcdbd6]'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Notes</span>
          </button>

          <button
            type="button"
            onClick={onSubstitute}
            className="kinetic-pill-smoked inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11.5px] text-[#dcdbd6] hover:text-white min-h-[40px] sm:min-h-[34px]"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>Swap</span>
          </button>
        </div>
      </div>

      {/* Primary One-Thumb Complete Set Bar */}
      {firstIncompleteSet && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[16px] border border-white/[0.12] bg-[#0a0a0c]/85 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] uppercase tracking-[0.18em] text-white/[0.48] sm:hidden">
              ACTIVE SET
            </span>
            <span className="kinetic-pill-smoked inline-flex items-center rounded-full px-3.5 py-1.5 text-[12.5px] font-normal tabular-nums text-[#f2f1ed] min-h-[38px]">
              {formatActiveTargetChip()}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onToggleSet(firstIncompleteSet.id, autoRestEnabled)}
            className="kinetic-cta-bezel w-full sm:w-auto rounded-full p-[3.5px] cursor-pointer"
          >
            <span className="kinetic-cta-bezel-inner flex w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 text-[13.5px] font-medium text-[#0a0a09] min-h-[48px] sm:min-h-[40px]">
              <span>Complete Set</span>
              <ArrowUpRightThin className="kinetic-arrow w-4 h-4 text-[#0a0a09]" />
            </span>
          </button>
        </div>
      )}

      {/* Overload Intelligence & Last Performance Strip */}
      <div className="rounded-[12px] border border-white/[0.10] bg-white/[0.025] px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12px]">
        <div className="flex items-start sm:items-center gap-2.5 min-w-0">
          <TrendingUp className="w-3.5 h-3.5 text-white/[0.68] shrink-0 mt-0.5 sm:mt-0" />
          <div className="min-w-0">
            <span className="text-[#f2f1ed] font-normal">{overload.todayTarget}</span>
            <p className="text-[11px] font-light text-white/[0.5] truncate mt-0.5">
              {overload.coachTip}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {overload.trend === 'deload_advised' && (
            <span className="rounded-full border border-white/[0.28] bg-white/[0.08] px-2.5 py-0.5 text-[10px] uppercase tracking-[0.12em] text-white">
              Consolidate
            </span>
          )}
          {lastPerf && (
            <span className="text-[11px] tabular-nums text-white/[0.45] whitespace-nowrap">
              Last:{' '}
              {lastPerf.maxWeight > 0
                ? `${lastPerf.maxWeight}${unit}×${lastPerf.maxReps}`
                : lastPerf.maxDuration > 0
                  ? `${lastPerf.maxDuration}s`
                  : `${lastPerf.maxReps} reps`}
            </span>
          )}
        </div>
      </div>

      {/* Collapsible Per-Exercise Notes */}
      {notesOpen && (
        <div>
          <input
            type="text"
            aria-label="Exercise form cues or setup notes"
            value={exercise.notes || ''}
            onChange={(e) => onUpdateNotes(e.target.value)}
            placeholder="Seat height, grip width, stance or form cue..."
            className="w-full rounded-[10px] bg-white/[0.04] border border-white/[0.12] px-3.5 py-2 text-[12.5px] text-[#f2f1ed] placeholder:text-white/[0.35] focus:border-white/[0.38] focus:outline-none"
          />
        </div>
      )}

      {/* Built-In Live Exercise Timer (for duration / conditioning or manually toggled) */}
      {showTimer && (
        <ActiveSetTimer
          exerciseKey={`${exercise.id}:${firstIncompleteSet?.id || 'done'}`}
          targetDurationSeconds={firstIncompleteSet?.duration || exercise.sets[0]?.duration || 45}
          hasTargetIncompleteSet={Boolean(firstIncompleteSet)}
          soundEnabled={soundEnabled}
          onToggleSound={onToggleSound}
          onLogAndComplete={handleLogTimerAndComplete}
        />
      )}

      {/* Adaptive Set Table */}
      <div className="space-y-2">
        {/* Column Headers */}
        <div className="hidden sm:grid grid-cols-[44px_minmax(64px,0.8fr)_minmax(0,2.4fr)_86px] gap-2.5 px-2.5 text-[9.5px] uppercase tracking-[0.18em] text-white/[0.42]">
          <span>Set</span>
          <span>Prev</span>
          <span>
            {method === 'weight_reps'
              ? `Weight (${unit})  ·  Reps  ·  RPE`
              : method === 'reps'
                ? `${repsWithWeight ? `Weight (${unit})  ·  ` : ''}Reps  ·  RPE`
                : method === 'duration'
                  ? 'Duration (sec)  ·  RPE'
                  : method === 'duration_reps'
                    ? 'Duration (sec)  ·  Reps'
                    : 'Distance (m)  ·  Duration (sec)  ·  Pace'}
          </span>
          <span className="text-right">Done</span>
        </div>

        {exercise.sets.length === 0 ? (
          <div className="rounded-[12px] border border-dashed border-white/[0.14] py-6 text-center text-[12.5px] text-white/[0.52]">
            No sets yet. Click &ldquo;+ Add Set&rdquo; below to log this exercise.
          </div>
        ) : (
          exercise.sets.map((set, idx) => {
            const setBadgeText =
              set.type === 'warmup'
                ? 'W'
                : set.type === 'dropset'
                  ? 'D'
                  : set.type === 'failure'
                    ? 'F'
                    : String(set.setNumber);

            const setTypeTitle = `${set.type} set (tap to cycle)`;

            return (
              <div
                key={set.id}
                className={`rounded-[12px] border p-3 sm:px-3 sm:py-2.5 flex flex-col sm:grid sm:grid-cols-[44px_minmax(64px,0.8fr)_minmax(0,2.4fr)_86px] sm:items-center gap-2.5 transition-colors ${
                  set.completed
                    ? 'border-white/[0.28] bg-white/[0.065] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
                    : 'border-white/[0.09] bg-white/[0.02] hover:border-white/[0.16]'
                }`}
              >
                {/* Set Type Cycle Badge (+ mobile ghost/status header) */}
                <div className="flex items-center justify-between gap-2 sm:contents">
                  <div className="flex items-center gap-2.5 sm:contents">
                    <button
                      type="button"
                      title={setTypeTitle}
                      aria-label={`Set ${set.setNumber}, ${set.type}. Activate to cycle type`}
                      onClick={() => onUpdateSet(set.id, { type: nextSetType(set.type) })}
                      className={`w-10 h-10 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[11.5px] font-mono tabular-nums transition-colors shrink-0 ${
                        set.type === 'warmup'
                          ? 'border border-dashed border-white/[0.28] bg-white/[0.02] text-white/[0.68]'
                          : set.type === 'dropset' || set.type === 'failure'
                            ? 'border border-white/[0.45] bg-white/[0.12] text-white font-medium'
                            : set.completed
                              ? 'border border-white/60 bg-white/[0.16] text-white'
                              : 'border border-white/[0.16] bg-white/[0.04] text-white/[0.78]'
                      }`}
                    >
                      {setBadgeText}
                    </button>

                    <span className="sm:hidden text-[11px] tabular-nums text-white/[0.5]">
                      Prev: {formatPrevGhost(idx)}
                    </span>
                  </div>

                  {/* Mobile inline Complete/Delete buttons */}
                  <div className="flex sm:hidden items-center gap-1.5">
                    <button
                      type="button"
                      aria-pressed={set.completed}
                      aria-label={set.completed ? `Mark set ${set.setNumber} incomplete` : `Complete set ${set.setNumber}`}
                      onClick={() => onToggleSet(set.id, autoRestEnabled)}
                      className={`w-11 h-11 rounded-[10px] flex items-center justify-center transition-all ${
                        set.completed
                          ? 'bg-[#eae8e1] text-[#0a0a09] shadow-[0_0_12px_rgba(255,255,255,0.28)]'
                          : 'border border-white/[0.18] bg-white/[0.03] text-white/[0.58]'
                      }`}
                    >
                      <Check className="w-4 h-4 stroke-[2.2]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveSet(set.id)}
                      aria-label={`Delete set ${set.setNumber}`}
                      className="w-11 h-11 rounded-[10px] border border-white/[0.08] text-white/[0.42] flex items-center justify-center transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Previous Ghost Column (Desktop) */}
                <div className="hidden sm:block text-[11.5px] tabular-nums text-white/[0.42] truncate">
                  {formatPrevGhost(idx)}
                </div>

                {/* Adaptive Input Matrix */}
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 min-w-0">
                  {(method === 'weight_reps' || repsWithWeight) && (
                    <div className="flex items-center gap-1 flex-1 min-w-[132px] sm:min-w-[116px]">
                      <button
                        type="button"
                        aria-label={`Decrease weight for set ${set.setNumber}`}
                        onClick={() =>
                          onUpdateSet(set.id, {
                            weight: Math.max(0, Math.round(((set.weight ?? 0) - weightStep) * 10) / 10),
                          })
                        }
                        className="w-10 h-11 sm:w-7 sm:h-8 rounded-[8px] border border-white/[0.10] bg-white/[0.03] hover:border-white/30 text-white/[0.58] hover:text-white flex items-center justify-center shrink-0"
                      >
                        <Minus className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                      </button>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.5"
                        min={0}
                        aria-label={`Weight (${unit}) for set ${set.setNumber}`}
                        placeholder={unit}
                        value={set.weight ?? ''}
                        onChange={(e) =>
                          onUpdateSet(set.id, {
                            weight:
                              e.target.value === ''
                                ? undefined
                                : Math.max(0, Number(e.target.value)),
                          })
                        }
                        className="w-full min-w-[54px] min-h-[44px] sm:min-h-0 tabular-nums text-center rounded-[8px] bg-[#0a0a0c] border border-white/[0.12] px-2 py-1.5 text-[16px] sm:text-[13.5px] text-[#f5f4f0] placeholder:text-white/[0.28] focus:border-white/[0.45] focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label={`Increase weight for set ${set.setNumber}`}
                        onClick={() =>
                          onUpdateSet(set.id, {
                            weight: Math.round(((set.weight ?? 0) + weightStep) * 10) / 10,
                          })
                        }
                        className="w-10 h-11 sm:w-7 sm:h-8 rounded-[8px] border border-white/[0.10] bg-white/[0.03] hover:border-white/30 text-white/[0.58] hover:text-white flex items-center justify-center shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                      </button>
                    </div>
                  )}

                  {(method === 'weight_reps' || method === 'reps' || method === 'duration_reps') && (
                    <div className="flex items-center gap-1 flex-1 min-w-[120px] sm:min-w-[100px]">
                      <button
                        type="button"
                        aria-label={`Decrease reps for set ${set.setNumber}`}
                        onClick={() =>
                          onUpdateSet(set.id, {
                            reps: Math.max(0, (set.reps ?? 0) - 1),
                          })
                        }
                        className="w-10 h-11 sm:w-7 sm:h-8 rounded-[8px] border border-white/[0.10] bg-white/[0.03] hover:border-white/30 text-white/[0.58] hover:text-white flex items-center justify-center shrink-0"
                      >
                        <Minus className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                      </button>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        aria-label={`Reps for set ${set.setNumber}`}
                        placeholder="reps"
                        value={set.reps ?? ''}
                        onChange={(e) =>
                          onUpdateSet(set.id, {
                            reps:
                              e.target.value === ''
                                ? undefined
                                : Math.max(0, Math.round(Number(e.target.value))),
                          })
                        }
                        className="w-full min-w-[48px] min-h-[44px] sm:min-h-0 tabular-nums text-center rounded-[8px] bg-[#0a0a0c] border border-white/[0.12] px-2 py-1.5 text-[16px] sm:text-[13.5px] text-[#f5f4f0] placeholder:text-white/[0.28] focus:border-white/[0.45] focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label={`Increase reps for set ${set.setNumber}`}
                        onClick={() =>
                          onUpdateSet(set.id, {
                            reps: (set.reps ?? 0) + 1,
                          })
                        }
                        className="w-10 h-11 sm:w-7 sm:h-8 rounded-[8px] border border-white/[0.10] bg-white/[0.03] hover:border-white/30 text-white/[0.58] hover:text-white flex items-center justify-center shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                      </button>
                    </div>
                  )}

                  {method === 'distance_duration' && (
                    <div className="flex items-center gap-1.5 flex-1 min-w-[110px]">
                      <input
                        type="number"
                        inputMode="decimal"
                        min={0}
                        step={50}
                        aria-label={`Distance in meters for set ${set.setNumber}`}
                        placeholder="meters"
                        value={set.distance ?? ''}
                        onChange={(e) =>
                          onUpdateSet(set.id, {
                            distance:
                              e.target.value === ''
                                ? undefined
                                : Math.max(0, Number(e.target.value)),
                          })
                        }
                        className="w-full min-h-[44px] sm:min-h-0 tabular-nums text-center rounded-[8px] bg-[#0a0a0c] border border-white/[0.12] px-2.5 py-1.5 text-[16px] sm:text-[13.5px] text-[#f5f4f0] placeholder:text-white/[0.28] focus:border-white/[0.45] focus:outline-none"
                      />
                      <span className="text-[11px] text-white/[0.45]">m</span>
                    </div>
                  )}

                  {isTimedMethod && (
                    <div className="flex items-center gap-1 flex-1 min-w-[124px] sm:min-w-[104px]">
                      <button
                        type="button"
                        aria-label={`Decrease duration by 5 seconds for set ${set.setNumber}`}
                        onClick={() =>
                          onUpdateSet(set.id, {
                            duration: Math.max(0, (set.duration ?? 0) - 5),
                          })
                        }
                        className="w-10 h-11 sm:w-7 sm:h-8 rounded-[8px] border border-white/[0.10] bg-white/[0.03] hover:border-white/30 text-white/[0.58] hover:text-white flex items-center justify-center shrink-0"
                      >
                        <Minus className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                      </button>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        aria-label={`Duration in seconds for set ${set.setNumber}`}
                        placeholder="sec"
                        value={set.duration ?? ''}
                        onChange={(e) =>
                          onUpdateSet(set.id, {
                            duration:
                              e.target.value === ''
                                ? undefined
                                : Math.max(0, Math.round(Number(e.target.value))),
                          })
                        }
                        className="w-full min-w-[50px] min-h-[44px] sm:min-h-0 tabular-nums text-center rounded-[8px] bg-[#0a0a0c] border border-white/[0.12] px-2 py-1.5 text-[16px] sm:text-[13.5px] text-[#f5f4f0] placeholder:text-white/[0.28] focus:border-white/[0.45] focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label={`Increase duration by 5 seconds for set ${set.setNumber}`}
                        onClick={() =>
                          onUpdateSet(set.id, {
                            duration: (set.duration ?? 0) + 5,
                          })
                        }
                        className="w-10 h-11 sm:w-7 sm:h-8 rounded-[8px] border border-white/[0.10] bg-white/[0.03] hover:border-white/30 text-white/[0.58] hover:text-white flex items-center justify-center shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                      </button>
                    </div>
                  )}

                  {method === 'distance_duration' && (
                    <span className="text-[11px] tabular-nums text-white/[0.55] px-2 py-1 rounded-[7px] border border-white/[0.09] bg-white/[0.03] whitespace-nowrap">
                      {formatPace(set.distance ?? 0, set.duration ?? 0)}
                    </span>
                  )}

                  {(method === 'weight_reps' || method === 'reps' || method === 'duration') && (
                    <select
                      aria-label={`RPE for set ${set.setNumber}`}
                      value={set.rpe ?? ''}
                      onChange={(e) =>
                        onUpdateSet(set.id, {
                          rpe: e.target.value === '' ? undefined : Number(e.target.value),
                        })
                      }
                      className="w-[74px] sm:w-[62px] min-h-[44px] sm:min-h-0 tabular-nums rounded-[8px] bg-[#0e0e10] border border-white/[0.10] px-1.5 py-1.5 text-[14px] sm:text-[11.5px] text-white/[0.72] focus:border-white/35 focus:outline-none shrink-0"
                    >
                      <option value="" className="bg-[#101012]">
                        RPE
                      </option>
                      {RPE_OPTIONS.map((val) => (
                        <option key={val} value={val} className="bg-[#101012]">
                          @{val}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {/* Desktop Complete Set + Delete Set */}
                <div className="hidden sm:flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    aria-pressed={set.completed}
                    aria-label={set.completed ? `Mark set ${set.setNumber} incomplete` : `Complete set ${set.setNumber}`}
                    onClick={() => onToggleSet(set.id, autoRestEnabled)}
                    className={`w-9 h-8 rounded-[9px] flex items-center justify-center transition-all ${
                      set.completed
                        ? 'bg-[#eae8e1] text-[#0a0a09] shadow-[0_0_12px_rgba(255,255,255,0.28)]'
                        : 'border border-white/[0.18] bg-white/[0.03] text-white/[0.58] hover:border-white/40 hover:text-white'
                    }`}
                  >
                    <Check className="w-4 h-4 stroke-[2.2]" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onRemoveSet(set.id)}
                    aria-label={`Delete set ${set.setNumber}`}
                    className="w-7 h-8 rounded-[8px] border border-white/[0.08] hover:border-white/30 text-white/[0.42] hover:text-white flex items-center justify-center transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Footer Add Set & Auto-Rest Controls */}
      <div className="pt-2 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onAddSet('working')}
            className="kinetic-pill-smoked inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[12px] font-medium text-[#f5f4f0] hover:text-white min-h-[34px]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Set</span>
          </button>

          <button
            type="button"
            onClick={() => onAddSet('warmup')}
            className="rounded-full border border-white/[0.12] bg-white/[0.025] hover:border-white/30 px-3 py-1.5 text-[11.5px] text-white/[0.64] hover:text-white min-h-[34px] transition-colors"
          >
            + Warm-up
          </button>
        </div>

        <button
          type="button"
          aria-pressed={autoRestEnabled}
          onClick={onToggleAutoRest}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11.5px] tabular-nums transition-colors min-h-[34px] ${
            autoRestEnabled
              ? 'border-white/[0.26] bg-white/[0.07] text-[#f2f1ed]'
              : 'border-white/[0.10] bg-transparent text-white/[0.45]'
          }`}
        >
          <Flame className="w-3 h-3 opacity-75" />
          <span>Auto-rest: {autoRestEnabled ? `${defaultRestSeconds}s` : 'Off'}</span>
        </button>
      </div>
    </KineticTile>
  );
};
