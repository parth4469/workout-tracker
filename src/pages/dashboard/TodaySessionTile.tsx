import React from 'react';
import { CheckCircle2, Clock, Play, SlidersHorizontal } from 'lucide-react';
import { KineticTile } from '../../components/kinetic';
import { ArrowUpRightThin } from '../../components/FeatureIcons';
import { ResolvedDayStatus } from '../../domain/engines/calendarEngine';
import { WorkoutTemplate } from '../../domain/models/workout';
import { formatDurationHuman, formatExerciseDisplayName } from '../../utils/formatters';

export interface TodaySessionTileProps {
  todayStatus: ResolvedDayStatus;
  templates: WorkoutTemplate[];
  hasActiveSession: boolean;
  activeSessionName?: string;
  onOpenTrainingRoom: () => void;
  onStartTemplate: (template?: WorkoutTemplate) => void;
  onResumeActive: () => void;
}

export const TodaySessionTile: React.FC<TodaySessionTileProps> = ({
  todayStatus,
  templates,
  hasActiveSession,
  activeSessionName,
  onOpenTrainingRoom,
  onStartTemplate,
  onResumeActive,
}) => {
  const matchedTemplate =
    templates.find((t) => t.id === (todayStatus.plannedWorkout?.templateId || todayStatus.scheduledTemplateId)) ||
    templates.find(
      (t) =>
        t.name.toLowerCase() ===
        (todayStatus.plannedWorkout?.workoutName || todayStatus.scheduledTemplateName || '').toLowerCase()
    );

  const completedToday = todayStatus.status === 'completed' ? todayStatus.workout : undefined;
  const isRestOrRecovery = todayStatus.status === 'rest' || todayStatus.status === 'recovery';

  const displayName = hasActiveSession
    ? activeSessionName || 'Active Session'
    : completedToday
      ? completedToday.name
      : todayStatus.plannedWorkout?.workoutName ||
        todayStatus.scheduledTemplateName ||
        matchedTemplate?.name ||
        (isRestOrRecovery
          ? todayStatus.status === 'rest'
            ? 'Planned Rest Day'
            : 'Active Recovery'
          : 'Open Training Slot');

  const splitSubtitle = hasActiveSession
    ? 'Live session in progress'
    : completedToday
      ? `Completed · ${completedToday.totalSets} sets logged`
      : matchedTemplate?.description ||
        (isRestOrRecovery
          ? 'Recovery day scheduled to preserve nervous-system readiness.'
          : 'No session fixed for today — launch a split or build from scratch.');

  const exerciseItems = completedToday
    ? completedToday.exercises.map((e) => ({
        name: e.exerciseName,
        muscleGroup: e.muscleGroup,
        meta: `${e.sets.filter((s) => s.completed).length} sets`,
      }))
    : matchedTemplate
      ? matchedTemplate.exercises.map((e) => ({
          name: e.exerciseName,
          muscleGroup: e.muscleGroup,
          meta: e.targetDuration
            ? `${e.targetSets} × ${e.targetDuration}s`
            : `${e.targetSets} × ${e.targetReps ?? 10} reps`,
        }))
      : [];

  const uniqueMuscles = Array.from(new Set(exerciseItems.map((e) => e.muscleGroup)));
  const estMinutes = completedToday
    ? Math.max(1, Math.round(completedToday.duration / 60))
    : matchedTemplate?.estimatedDurationMinutes ?? 40;

  const badgeLabel = hasActiveSession
    ? 'SESSION LIVE'
    : completedToday
      ? 'COMPLETED TODAY'
      : todayStatus.status === 'scheduled'
        ? "TODAY'S TRAINING"
        : todayStatus.status === 'rest'
          ? 'SCHEDULED REST'
          : todayStatus.status === 'recovery'
            ? 'ACTIVE RECOVERY'
            : 'READY TO TRAIN';

  const totalPlannedSets = completedToday
    ? completedToday.totalSets
    : matchedTemplate
      ? matchedTemplate.exercises.reduce((sum, e) => sum + e.targetSets, 0)
      : 0;

  return (
    <KineticTile
      tileId="dashboard.readiness"
      layoutId="spatial-dashboard.readiness"
      slotRole="primary"
      surface="elevated"
      elevation="front"
      rim="bright"
      specularBloom
      diagonalFacet
      entranceIndex={0}
      className="rounded-[20px] lg:col-span-6 lg:row-span-2"
      contentClassName="p-5 sm:p-7 flex flex-col justify-between gap-5 sm:gap-6"
    >
      <div className="space-y-4 sm:space-y-5">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 text-[10px] sm:text-[10.5px] uppercase tracking-[0.2em] text-[var(--text-muted)]">
            {hasActiveSession && (
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--signal-active)] animate-pulse" />
            )}
            {completedToday && <CheckCircle2 className="w-3.5 h-3.5 text-[var(--signal-active)]" />}
            <span>{badgeLabel}</span>
          </span>

          <button
            type="button"
            onClick={onOpenTrainingRoom}
            className="kinetic-pill-smoked inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-medium text-[#ecebe5] hover:text-white min-h-[38px] shrink-0"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-white/[0.75]" />
            <span>Prepare</span>
          </button>
        </div>

        <div>
          <h2 className="text-[1.7rem] sm:text-[2.25rem] font-normal tracking-[-0.02em] text-[#f3f2ee] leading-[1.06]">
            {displayName}
          </h2>
          <p className="mt-1.5 sm:mt-2 text-[13px] sm:text-[14px] font-light text-[var(--k-silver-500)] max-w-[46ch] line-clamp-1 sm:line-clamp-none">
            {splitSubtitle}
          </p>
        </div>

        {/* Clean 3-column numerical baseline */}
        <div className="grid grid-cols-3 gap-3 py-4 border-y border-white/[0.08]">
          <div className="min-w-0">
            <div className="text-[1.45rem] sm:text-[1.75rem] font-light tabular-nums text-[#f3f2ee] leading-none">
              {String(exerciseItems.length).padStart(2, '0')}
            </div>
            <div className="mt-1.5 text-[10.5px] sm:text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)] truncate">
              Exercises
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-[1.45rem] sm:text-[1.75rem] font-light tabular-nums text-[#f3f2ee] leading-none">
              {String(uniqueMuscles.length).padStart(2, '0')}
            </div>
            <div className="mt-1.5 text-[10.5px] sm:text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)] truncate">
              Muscle Groups
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-[1.35rem] sm:text-[1.75rem] font-light tabular-nums text-[#f3f2ee] leading-none truncate">
              {completedToday ? formatDurationHuman(completedToday.duration) : `${estMinutes} min`}
            </div>
            <div className="mt-1.5 text-[10.5px] sm:text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)] truncate">
              {completedToday ? 'Duration' : 'Est. Duration'}
            </div>
          </div>
        </div>

        {/* Mobile single-line meta summary (avoids cramped 4-row dump on mobile) */}
        {exerciseItems.length > 0 && (
          <div className="md:hidden flex items-center justify-between gap-2 text-[11.5px] text-[var(--text-muted)] tabular-nums">
            <span>
              <strong className="font-normal text-[#eae8e1]">{totalPlannedSets}</strong> target sets queued
            </span>
            {uniqueMuscles.length > 0 && (
              <span className="truncate max-w-[54%] text-right">
                {uniqueMuscles.slice(0, 3).join(' · ')}
              </span>
            )}
          </div>
        )}

        {/* Desktop planned exercises sequence OR quick template starter */}
        {exerciseItems.length > 0 ? (
          <div className="hidden md:block space-y-2">
            {exerciseItems.slice(0, 4).map((item, idx) => (
              <div
                key={`${item.name}-${idx}`}
                className="flex items-center justify-between gap-3 py-1.5 border-b border-white/[0.06] last:border-b-0"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-[11px] font-mono tabular-nums text-[var(--text-subtle)] w-5">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="text-[13.5px] font-normal text-[#eae8e1] truncate">
                    {formatExerciseDisplayName(item.name)}
                  </span>
                </div>
                <span className="text-[12px] tabular-nums text-[var(--text-muted)] shrink-0">
                  {item.meta}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-[12px] border border-white/10 bg-white/[0.02] p-3.5">
            <div className="flex items-center gap-2 text-[12px] text-[var(--text-secondary)] mb-2.5">
              <Clock className="w-3.5 h-3.5 text-[var(--text-muted)]" />
              <span>Quick-launch a calibrated split</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {templates.slice(0, 3).map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => onStartTemplate(tpl)}
                  className="px-3 py-1.5 rounded-full border border-white/15 bg-[#0b0b0a] text-[12px] text-[#e0dfda] hover:border-white/40 transition-colors min-h-[38px]"
                >
                  {tpl.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center gap-3 pt-1">
        <button
          type="button"
          onClick={onOpenTrainingRoom}
          className="hidden md:inline-flex kinetic-pill-smoked items-center justify-center gap-2 rounded-full px-5 py-2.5 text-[13px] font-normal text-[var(--cta-ghost-fg)] min-h-[44px]"
        >
          <span>Open Training Room</span>
          <ArrowUpRightThin className="kinetic-arrow w-3.5 h-3.5" />
        </button>

        {hasActiveSession ? (
          <button
            type="button"
            onClick={onResumeActive}
            className="kinetic-cta-bezel w-full md:w-auto flex-1 md:flex-initial rounded-full p-[3.5px] cursor-pointer"
          >
            <span className="kinetic-cta-bezel-inner flex w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 text-[13.5px] font-medium text-[#0a0a09] min-h-[48px] md:min-h-[42px]">
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Resume workout</span>
              <ArrowUpRightThin className="kinetic-arrow w-3.5 h-3.5 text-[#0a0a09]" />
            </span>
          </button>
        ) : (
          !completedToday && (
            <button
              type="button"
              onClick={() => onStartTemplate(matchedTemplate)}
              className="kinetic-cta-bezel w-full md:w-auto flex-1 md:flex-initial rounded-full p-[3.5px] cursor-pointer"
            >
              <span className="kinetic-cta-bezel-inner flex w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 text-[13.5px] font-medium text-[#0a0a09] min-h-[48px] md:min-h-[42px]">
                <span>{matchedTemplate ? 'Begin workout' : 'Start empty workout'}</span>
                <ArrowUpRightThin className="kinetic-arrow w-3.5 h-3.5 text-[#0a0a09]" />
              </span>
            </button>
          )
        )}
      </div>
    </KineticTile>
  );
};
