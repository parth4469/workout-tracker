import React, { useState } from 'react';
import {
  CalendarPlus,
  ChevronUp,
  Clock,
  Dumbbell,
  Layers,
  Moon,
  Play,
  Sparkles,
  X,
} from 'lucide-react';
import { KineticTile } from '../../components/kinetic';
import { ArrowUpRightThin } from '../../components/FeatureIcons';
import {
  CalendarDayRecord,
  MissedReason,
  PlannedWorkout,
  RestReason,
  WeightUnit,
  Workout,
  WorkoutTemplate,
} from '../../domain/models/workout';
import { ResolvedDayStatus } from '../../domain/engines/calendarEngine';
import { convertWeight } from '../../domain/calculations/unitsAndMetrics';
import {
  formatDate,
  formatDurationHuman,
  formatNumber,
} from '../../utils/formatters';
import { DayStatusBadge, DisplayDayStatus } from './CalendarStatusBadge';

const MISSED_REASONS: MissedReason[] = [
  'Busy',
  'Work',
  'College',
  'Travel',
  'Tired',
  'Sore',
  'Sick',
  'No time',
  'Motivation',
  'Other',
];

const REST_REASONS: RestReason[] = ['Planned rest', 'Recovery', 'Personal', 'Other'];

export interface SelectedDayPanelProps {
  selectedDate: string;
  resolved: ResolvedDayStatus;
  displayStatus: DisplayDayStatus;
  cancelledItem?: PlannedWorkout | Workout;
  templates: WorkoutTemplate[];
  unit: WeightUnit;
  onStartWorkout: (params: { name: string; template?: WorkoutTemplate; plannedWorkoutId?: string }) => void;
  onOpenTrainingRoom: () => void;
  onUpsertPlanned: (planned: PlannedWorkout) => void;
  onReschedulePlanned: (plannedWorkoutId: string, newDate: string) => void;
  onUpsertDayRecord: (record: CalendarDayRecord) => void;
}

export const SelectedDayPanel: React.FC<SelectedDayPanelProps> = ({
  selectedDate,
  resolved,
  displayStatus,
  cancelledItem,
  templates,
  unit,
  onStartWorkout,
  onOpenTrainingRoom,
  onUpsertPlanned,
  onReschedulePlanned,
  onUpsertDayRecord,
}) => {
  const [showExercises, setShowExercises] = useState(false);
  const [mode, setMode] = useState<'none' | 'plan' | 'missed' | 'rest' | 'reschedule'>('none');
  const [planTemplateId, setPlanTemplateId] = useState(templates[0]?.id || '');
  const [planName, setPlanName] = useState('');
  const [missedReason, setMissedReason] = useState<MissedReason>('Busy');
  const [missedNotes, setMissedNotes] = useState('');
  const [restReason, setRestReason] = useState<RestReason>('Planned rest');
  const [rescheduleDate, setRescheduleDate] = useState(selectedDate);

  const workout = resolved.workout;
  const planned = resolved.plannedWorkout;
  const dayRecord = resolved.dayRecord;

  const workoutVolume = workout
    ? Math.round(convertWeight(workout.totalVolume || 0, workout.unit || 'kg', unit, 0))
    : 0;

  const plannedTitle =
    planned?.workoutName ||
    resolved.scheduledTemplateName ||
    (cancelledItem
      ? 'workoutName' in cancelledItem
        ? cancelledItem.workoutName
        : cancelledItem.name
      : undefined);

  const matchedTemplate = templates.find(
    (t) => t.id === (planned?.templateId || resolved.scheduledTemplateId)
  );

  const openPlanEditor = () => {
    setPlanTemplateId(matchedTemplate?.id || templates[0]?.id || '');
    setPlanName(planned?.workoutName || resolved.scheduledTemplateName || matchedTemplate?.name || '');
    setMode((prev) => (prev === 'plan' ? 'none' : 'plan'));
  };

  const handleSavePlan = (e: React.FormEvent) => {
    e.preventDefault();
    const tpl = templates.find((t) => t.id === planTemplateId);
    const resolvedName = planName.trim() || tpl?.name || 'Planned Session';
    onUpsertPlanned({
      id: planned?.id && !planned.id.startsWith('auto-missed-') ? planned.id : `planned-${selectedDate}-${Date.now().toString(36)}`,
      date: selectedDate,
      workoutName: resolvedName,
      templateId: tpl?.id,
      exercises: tpl?.exercises,
      status: 'planned',
    });
    setMode('none');
  };

  const handleSaveMissed = (e: React.FormEvent) => {
    e.preventDefault();
    onUpsertDayRecord({
      id: dayRecord?.id || `day-${selectedDate}`,
      date: selectedDate,
      status: 'missed',
      plannedWorkoutName: plannedTitle,
      plannedWorkoutId: planned?.id,
      missedReason,
      missedNotes: missedNotes.trim() || undefined,
    });
    setMode('none');
    setMissedNotes('');
  };

  const handleMarkStatus = (status: 'rest' | 'recovery', reason?: RestReason) => {
    onUpsertDayRecord({
      id: dayRecord?.id || `day-${selectedDate}`,
      date: selectedDate,
      status,
      restReason: status === 'rest' ? reason : undefined,
      recoveryNotes: status === 'recovery' ? 'Scheduled active recovery' : undefined,
    });
    setMode('none');
  };

  const handleCancelPlanned = () => {
    if (!planned || planned.id.startsWith('auto-missed-')) return;
    onUpsertPlanned({ ...planned, status: 'cancelled' });
  };

  const handleRescheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!planned || planned.id.startsWith('auto-missed-') || !rescheduleDate) return;
    onReschedulePlanned(planned.id, rescheduleDate);
    setMode('none');
  };

  return (
    <KineticTile
      tileId="calendar.selected-day"
      slotRole="secondary"
      surface="graphite"
      elevation="workspace"
      rim="bright"
      className="min-w-0 flex-1 flex flex-col"
      contentClassName="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3.5"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <span className="block text-[10px] font-normal uppercase tracking-[0.18em] text-white/[0.5]">
            SELECTED DAY
          </span>
          <h2 className="mt-1 text-[1.2rem] sm:text-[1.32rem] font-light tracking-[-0.02em] text-[#f3f2ee] leading-tight">
            {formatDate(selectedDate)}
          </h2>
        </div>
        <DayStatusBadge status={displayStatus} />
      </div>

      {/* Main Content Card (expands to fill card body cleanly) */}
      <div className="flex-1 rounded-[12px] border border-white/[0.08] bg-[#0a0a09]/92 p-4 flex flex-col justify-between gap-3">
        {workout ? (
          <>
            <div>
              <div className="text-[1.04rem] font-normal uppercase tracking-[0.02em] text-[#f3f2ee]">
                {workout.name}
              </div>
              <div className="text-[11.5px] text-white/[0.52] mt-1">
                {workout.exercises.length} movements · logged {workout.date}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 py-3.5 border-y border-white/[0.07]">
              <div className="text-center">
                <Clock className="w-4 h-4 text-white/[0.72] mx-auto mb-1.5 stroke-[1.5]" />
                <div className="text-[13.5px] font-light tabular-nums text-[#f2f1ed]">
                  {formatDurationHuman(workout.duration)}
                </div>
                <div className="text-[10px] text-white/[0.45] mt-0.5">Duration</div>
              </div>
              <div className="text-center">
                <Dumbbell className="w-4 h-4 text-white/[0.72] mx-auto mb-1.5 stroke-[1.5]" />
                <div className="text-[13.5px] font-light tabular-nums text-[#f2f1ed]">
                  {workout.exercises.length}
                </div>
                <div className="text-[10px] text-white/[0.45] mt-0.5">Exercises</div>
              </div>
              <div className="text-center">
                <Layers className="w-4 h-4 text-white/[0.72] mx-auto mb-1.5 stroke-[1.5]" />
                <div className="text-[13.5px] font-light tabular-nums text-[#f2f1ed]">
                  {formatNumber(workoutVolume)} {unit}
                </div>
                <div className="text-[10px] text-white/[0.45] mt-0.5">Volume</div>
              </div>
            </div>

            <div>
              <button
                type="button"
                onClick={() => setShowExercises((v) => !v)}
                className="w-full pt-0.5 flex items-center justify-center gap-1.5 text-[11.5px] text-[#e6e5e0] hover:text-white transition-colors"
              >
                <span>{showExercises ? 'Hide Details' : 'View Details'}</span>
                {showExercises ? <ChevronUp className="w-3.5 h-3.5" /> : <ArrowUpRightThin className="w-3 h-3" />}
              </button>

              {showExercises && (
                <div className="divide-y divide-white/[0.06] pt-2.5 mt-2 border-t border-white/[0.06] max-h-[140px] overflow-y-auto pr-1">
                  {workout.exercises.map((ex) => {
                    const doneSets = ex.sets.filter((s) => s.completed).length;
                    return (
                      <div key={ex.id} className="py-1.5 flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-[#e0dfda] truncate">{ex.exerciseName}</span>
                        <span className="text-[var(--text-muted)] tabular-nums shrink-0">
                          {doneSets}/{ex.sets.length} sets
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        ) : displayStatus === 'rest' || displayStatus === 'recovery' ? (
          <div className="flex-1 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="text-[1.02rem] font-normal uppercase tracking-[0.02em] text-[#f2f1ed]">
                {displayStatus === 'rest' ? 'Scheduled Rest' : 'Active Recovery'}
              </div>
              <p className="text-[12px] text-white/[0.55] leading-relaxed">
                {dayRecord?.restReason
                  ? `Reason: ${dayRecord.restReason}`
                  : dayRecord?.recoveryNotes
                    ? dayRecord.recoveryNotes
                    : resolved.isScheduledRest || resolved.isScheduledRecovery
                      ? 'Configured by your weekly split.'
                      : 'Allowing muscular recovery and readiness restoration.'}
              </p>
            </div>
            <div className="pt-2.5 border-t border-white/[0.07] text-[10.5px] uppercase tracking-[0.12em] text-white/[0.38]">
              Recovery Window Active
            </div>
          </div>
        ) : displayStatus === 'missed' ? (
          <div className="flex-1 flex flex-col justify-between gap-3">
            <div>
              <div className="text-[1.02rem] font-normal uppercase tracking-[0.02em] text-[#f2f1ed]">
                {plannedTitle || 'Planned Session'}
              </div>
              <p className="text-[12px] text-white/[0.55] leading-relaxed mt-1">
                {dayRecord?.missedReason
                  ? `Reason recorded: ${dayRecord.missedReason}${dayRecord.missedNotes ? ` — ${dayRecord.missedNotes}` : ''}`
                  : 'No completed workout was logged on this scheduled day.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onStartWorkout({
                  name: plannedTitle || 'Planned Session',
                  template: matchedTemplate,
                  plannedWorkoutId: planned && !planned.id.startsWith('auto-missed-') ? planned.id : undefined,
                })
              }
              className="w-full pt-2.5 border-t border-white/[0.07] flex items-center justify-center gap-1.5 text-[11.5px] text-[#eae8e1] hover:text-white transition-colors"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>Start Workout</span>
            </button>
          </div>
        ) : displayStatus === 'scheduled' ? (
          <>
            <div>
              <div className="text-[1.04rem] font-normal uppercase tracking-[0.02em] text-[#f3f2ee]">
                {plannedTitle || 'Planned Workout'}
              </div>
              <div className="text-[11.5px] text-white/[0.52] mt-1">
                {matchedTemplate?.category
                  ? `${matchedTemplate.category.replace('_', ' ')} · Scheduled`
                  : 'Ready to launch or refine'}
              </div>
            </div>

            {matchedTemplate && (
              <div className="grid grid-cols-3 gap-2 py-3.5 border-y border-white/[0.07]">
                <div className="text-center">
                  <Clock className="w-4 h-4 text-white/[0.72] mx-auto mb-1.5 stroke-[1.5]" />
                  <div className="text-[13.5px] font-light tabular-nums text-[#f2f1ed]">
                    ~{matchedTemplate.estimatedDurationMinutes ?? 45}m
                  </div>
                  <div className="text-[10px] text-white/[0.45] mt-0.5">Est. Time</div>
                </div>
                <div className="text-center">
                  <Dumbbell className="w-4 h-4 text-white/[0.72] mx-auto mb-1.5 stroke-[1.5]" />
                  <div className="text-[13.5px] font-light tabular-nums text-[#f2f1ed]">
                    {matchedTemplate.exercises.length}
                  </div>
                  <div className="text-[10px] text-white/[0.45] mt-0.5">Exercises</div>
                </div>
                <div className="text-center">
                  <Layers className="w-4 h-4 text-white/[0.72] mx-auto mb-1.5 stroke-[1.5]" />
                  <div className="text-[13.5px] font-light tabular-nums text-[#f2f1ed]">
                    {matchedTemplate.exercises.reduce((sum, e) => sum + e.targetSets, 0)}
                  </div>
                  <div className="text-[10px] text-white/[0.45] mt-0.5">Target Sets</div>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() =>
                onStartWorkout({
                  name: plannedTitle || 'Planned Session',
                  template: matchedTemplate,
                  plannedWorkoutId: planned && !planned.id.startsWith('auto-missed-') ? planned.id : undefined,
                })
              }
              className="w-full pt-0.5 flex items-center justify-center gap-1.5 text-[11.5px] font-medium text-[#f3f2ee] hover:text-white transition-colors"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>Start Workout</span>
            </button>
          </>
        ) : displayStatus === 'cancelled' ? (
          <div className="flex-1 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="text-[1.02rem] font-normal uppercase tracking-[0.02em] text-[#b8b7b1]">
                {plannedTitle || 'Cancelled Session'}
              </div>
              <p className="text-[12px] text-white/[0.55] leading-relaxed">
                This session was cancelled. Schedule a replacement or mark rest.
              </p>
            </div>
            <div className="pt-2.5 border-t border-white/[0.07] text-[10.5px] uppercase tracking-[0.12em] text-white/[0.38]">
              Session Cleared
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="text-[1.02rem] font-normal uppercase tracking-[0.02em] text-[#e8e7e2]">
                Open Training Day
              </div>
              <p className="text-[12px] text-white/[0.55] leading-relaxed">
                Schedule a session from your templates, or mark rest and active recovery.
              </p>
            </div>
            <div className="pt-2.5 border-t border-white/[0.07] text-[10.5px] uppercase tracking-[0.12em] text-white/[0.38]">
              Ready to Schedule
            </div>
          </div>
        )}
      </div>

      {/* Inline Action Forms */}
      {mode === 'plan' && (
        <form onSubmit={handleSavePlan} className="rounded-[12px] border border-white/15 bg-[#0e0e0d] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
              {planned ? 'Edit Plan' : 'Schedule Workout'}
            </span>
            <button type="button" onClick={() => setMode('none')} aria-label="Close form" className="text-[var(--text-muted)] hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <select
            aria-label="Template"
            value={planTemplateId}
            onChange={(e) => {
              const id = e.target.value;
              setPlanTemplateId(id);
              const tpl = templates.find((t) => t.id === id);
              if (tpl) setPlanName(tpl.name);
            }}
            className="w-full rounded-[8px] border border-white/15 bg-[#151514] px-3 py-2 text-[12px] text-[#f2f1ed]"
          >
            {templates.map((tpl) => (
              <option key={tpl.id} value={tpl.id}>{tpl.name}</option>
            ))}
          </select>
          <input
            type="text"
            aria-label="Workout name"
            value={planName}
            onChange={(e) => setPlanName(e.target.value)}
            placeholder="Custom workout name"
            className="w-full rounded-[8px] border border-white/15 bg-[#151514] px-3 py-2 text-[12px] text-[#f2f1ed]"
          />
          <button
            type="submit"
            className="w-full rounded-full bg-[#eae8e1] text-[#0c0c0b] py-2 text-[12px] font-medium hover:bg-white transition-colors"
          >
            Save Plan
          </button>
        </form>
      )}

      {mode === 'missed' && (
        <form onSubmit={handleSaveMissed} className="rounded-[12px] border border-white/15 bg-[#0e0e0d] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
              Record Missed Reason
            </span>
            <button type="button" onClick={() => setMode('none')} aria-label="Close form" className="text-[var(--text-muted)] hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <select
            aria-label="Missed reason"
            value={missedReason}
            onChange={(e) => setMissedReason(e.target.value as MissedReason)}
            className="w-full rounded-[8px] border border-white/15 bg-[#151514] px-3 py-2 text-[12px] text-[#f2f1ed]"
          >
            {MISSED_REASONS.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
          <input
            type="text"
            aria-label="Optional note"
            value={missedNotes}
            onChange={(e) => setMissedNotes(e.target.value)}
            placeholder="Optional notes"
            className="w-full rounded-[8px] border border-white/15 bg-[#151514] px-3 py-2 text-[12px] text-[#f2f1ed]"
          />
          <button
            type="submit"
            className="w-full rounded-full bg-[#eae8e1] text-[#0c0c0b] py-2 text-[12px] font-medium hover:bg-white transition-colors"
          >
            Save Reason
          </button>
        </form>
      )}

      {mode === 'rest' && (
        <div className="rounded-[12px] border border-white/15 bg-[#0e0e0d] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
              Mark Rest Reason
            </span>
            <button type="button" onClick={() => setMode('none')} aria-label="Close form" className="text-[var(--text-muted)] hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <select
            aria-label="Rest reason"
            value={restReason}
            onChange={(e) => setRestReason(e.target.value as RestReason)}
            className="w-full rounded-[8px] border border-white/15 bg-[#151514] px-3 py-2 text-[12px] text-[#f2f1ed]"
          >
            {REST_REASONS.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => handleMarkStatus('rest', restReason)}
            className="w-full rounded-full bg-[#eae8e1] text-[#0c0c0b] py-2 text-[12px] font-medium hover:bg-white transition-colors"
          >
            Confirm Rest Day
          </button>
        </div>
      )}

      {mode === 'reschedule' && (
        <form onSubmit={handleRescheduleSubmit} className="rounded-[12px] border border-white/15 bg-[#0e0e0d] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
              Reschedule Planned Session
            </span>
            <button type="button" onClick={() => setMode('none')} aria-label="Close form" className="text-[var(--text-muted)] hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <input
            type="date"
            aria-label="New date"
            value={rescheduleDate}
            onChange={(e) => setRescheduleDate(e.target.value)}
            className="w-full rounded-[8px] border border-white/15 bg-[#151514] px-3 py-2 text-[12px] text-[#f2f1ed]"
          />
          <button
            type="submit"
            className="w-full rounded-full bg-[#eae8e1] text-[#0c0c0b] py-2 text-[12px] font-medium hover:bg-white transition-colors"
          >
            Move Session
          </button>
        </form>
      )}

      {/* Secondary Action Pills (refined dark glassmorphic controls evenly balanced at bottom) */}
      <div className="grid grid-cols-3 gap-2">
        {workout ? (
          <button
            type="button"
            onClick={onOpenTrainingRoom}
            className="col-span-3 inline-flex items-center justify-center gap-1.5 rounded-full border border-white/[0.14] bg-white/[0.03] hover:border-white/35 px-3 py-2 text-[11.5px] text-[#e5e4de] transition-colors min-h-[44px] sm:min-h-[34px]"
          >
            <span>Open Training Room</span>
            <ArrowUpRightThin className="w-3 h-3" />
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={openPlanEditor}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/[0.15] bg-white/[0.04] hover:border-white/35 px-2.5 py-2 text-[11px] text-[#eae8e1] transition-colors min-h-[44px] sm:min-h-[34px]"
            >
              <CalendarPlus className="w-3 h-3" />
              <span>{planned ? 'Edit Plan' : 'Plan'}</span>
            </button>
            <button
              type="button"
              onClick={() => setMode((prev) => (prev === 'rest' ? 'none' : 'rest'))}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/[0.12] bg-white/[0.025] hover:border-white/30 px-2.5 py-2 text-[11px] text-white/[0.72] hover:text-white transition-colors min-h-[44px] sm:min-h-[34px]"
            >
              <Moon className="w-3 h-3" />
              <span>Rest</span>
            </button>
            <button
              type="button"
              onClick={() => handleMarkStatus('recovery')}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/[0.12] bg-white/[0.025] hover:border-white/30 px-2.5 py-2 text-[11px] text-white/[0.72] hover:text-white transition-colors min-h-[44px] sm:min-h-[34px]"
            >
              <Sparkles className="w-3 h-3" />
              <span>Recovery</span>
            </button>
            {displayStatus === 'missed' && (
              <button
                type="button"
                onClick={() => setMode((prev) => (prev === 'missed' ? 'none' : 'missed'))}
                className="col-span-3 inline-flex items-center justify-center gap-1 rounded-full border border-dashed border-white/25 px-2.5 py-1 text-[10.5px] text-[#d6d5cf] hover:text-white transition-colors"
              >
                <span>Record Missed Reason</span>
              </button>
            )}
            {planned && !planned.id.startsWith('auto-missed-') && (
              <div className="col-span-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setRescheduleDate(selectedDate);
                    setMode((prev) => (prev === 'reschedule' ? 'none' : 'reschedule'));
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1 rounded-full border border-white/12 px-2.5 py-1 text-[10.5px] text-[var(--text-muted)] hover:text-white transition-colors"
                >
                  <span>Reschedule</span>
                </button>
                <button
                  type="button"
                  onClick={handleCancelPlanned}
                  className="flex-1 inline-flex items-center justify-center gap-1 rounded-full border border-white/10 px-2.5 py-1 text-[10.5px] text-[var(--text-subtle)] hover:text-[#f2b8b8] transition-colors"
                >
                  <span>Cancel</span>
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </KineticTile>
  );
};
