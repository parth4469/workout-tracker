import React from 'react';
import { Check, Flame, Layers, Settings2 } from 'lucide-react';
import { KineticTile } from '../../components/kinetic';
import {
  CalendarStatistics,
  DayOfWeek,
  ScheduleActionType,
  TrainingProgram,
  WeeklySchedule,
  WeightUnit,
  WorkoutTemplate,
} from '../../domain/models/workout';
import { formatNumber } from '../../utils/formatters';

const DAYS_ORDER: DayOfWeek[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export const CalendarOverviewSection: React.FC<{
  monthLabel: string;
  monthStats: CalendarStatistics;
  monthVolume: number;
  monthPRCount: number;
  unit: WeightUnit;
}> = ({ monthLabel, monthStats, monthVolume, monthPRCount, unit }) => {
  const rows = [
    { label: 'Completed Workouts', value: monthStats.completed, note: 'Logged non-cancelled sessions' },
    { label: 'Planned Days', value: monthStats.planned, note: 'Scheduled or assigned days up to today' },
    { label: 'Missed Days', value: monthStats.missed, note: 'Past planned days without a completed session' },
    { label: 'Rest Days', value: monthStats.rest, note: 'Excluded from adherence denominator' },
    { label: 'Active Recovery', value: monthStats.recovery, note: 'Excluded from adherence denominator' },
    { label: 'Partial Sessions', value: monthStats.partial, note: 'Marked partial in day records' },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <KineticTile
        tileId="calendar.overview-stats"
        slotRole="primary"
        surface="graphite"
        elevation="workspace"
        rim="bright"
        className="lg:col-span-7"
        contentClassName="p-6 space-y-4"
      >
        <div>
          <span className="text-[10px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
            MONTHLY BREAKDOWN · {monthLabel.toUpperCase()}
          </span>
          <h2 className="mt-1 text-[1.4rem] font-light text-[#f3f2ee]">Training Adherence</h2>
        </div>

        <div className="divide-y divide-white/[0.08]">
          {rows.map((row) => (
            <div key={row.label} className="py-3 flex items-center justify-between gap-4">
              <div>
                <div className="text-[13.5px] text-[#f2f1ed]">{row.label}</div>
                <div className="text-[11px] text-[var(--text-muted)]">{row.note}</div>
              </div>
              <span className="text-[1.25rem] font-light tabular-nums text-[#f3f2ee]">
                {row.value}
              </span>
            </div>
          ))}
        </div>
      </KineticTile>

      <KineticTile
        tileId="calendar.overview-summary"
        slotRole="secondary"
        surface="obsidian"
        elevation="workspace"
        rim="default"
        className="lg:col-span-5"
        contentClassName="p-6 flex flex-col justify-between gap-5"
      >
        <div className="space-y-4">
          <span className="text-[10px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
            PERFORMANCE SUMMARY
          </span>
          <div>
            <div className="text-[2.6rem] font-light tabular-nums text-[#f3f2ee] leading-none">
              {monthStats.consistency}%
            </div>
            <div className="text-[12px] text-[var(--text-muted)] mt-2">
              Adherence across planned sessions in {monthLabel}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/[0.08]">
            <div>
              <div className="text-[1.2rem] font-light tabular-nums text-[#f2f1ed]">
                {formatNumber(monthVolume)} {unit}
              </div>
              <div className="text-[10.5px] text-[var(--text-muted)] mt-0.5">Total Volume</div>
            </div>
            <div>
              <div className="text-[1.2rem] font-light tabular-nums text-[#f2f1ed]">
                {monthPRCount} PRs
              </div>
              <div className="text-[10.5px] text-[var(--text-muted)] mt-0.5">This Month</div>
            </div>
          </div>
        </div>
      </KineticTile>
    </div>
  );
};

export const CalendarStreaksSection: React.FC<{
  monthStats: CalendarStatistics;
  recentDays: Array<{ date: string; completed: boolean; label: string }>;
}> = ({ monthStats, recentDays }) => (
  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
    <KineticTile
      tileId="calendar.streaks-main"
      slotRole="primary"
      surface="graphite"
      elevation="workspace"
      rim="bright"
      className="lg:col-span-12"
      contentClassName="p-6 space-y-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="text-[10px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
            CONSISTENCY CADENCE
          </span>
          <h2 className="mt-1 text-[1.4rem] font-light text-[#f3f2ee]">Training Streaks</h2>
        </div>
        <Flame className="w-5 h-5 text-[#e5e4de]" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'Current Workout Streak', value: `${monthStats.currentWorkoutStreak} Days` },
          { label: 'Longest Workout Streak', value: `${monthStats.longestWorkoutStreak} Days` },
          { label: 'Consistency Streak', value: `${monthStats.currentConsistencyStreak} Planned` },
        ].map((item) => (
          <div key={item.label} className="rounded-[12px] border border-white/10 bg-[#0c0c0b]/85 p-4">
            <div className="text-[1.6rem] font-light tabular-nums text-[#f3f2ee]">{item.value}</div>
            <div className="text-[11px] text-[var(--text-muted)] mt-1">{item.label}</div>
          </div>
        ))}
      </div>

      <div>
        <div className="text-[10px] uppercase tracking-[0.2em] text-[var(--text-muted)] mb-3">
          Last 14 Days
        </div>
        <div className="grid grid-cols-7 md:grid-cols-[repeat(14,minmax(0,1fr))] gap-2">
          {recentDays.map((d) => (
            <div
              key={d.date}
              title={`${d.date}: ${d.completed ? 'Completed' : 'No workout'}`}
              className={`rounded-[8px] border py-2.5 text-center text-[10px] tabular-nums ${
                d.completed
                  ? 'border-[#eae8e1]/45 bg-[#eae8e1]/15 text-[#f3f2ee]'
                  : 'border-white/10 bg-white/[0.02] text-[var(--text-subtle)]'
              }`}
            >
              {d.label}
            </div>
          ))}
        </div>
      </div>
    </KineticTile>
  </div>
);

export const CalendarPlansSection: React.FC<{
  weeklySchedule: WeeklySchedule;
  templates: WorkoutTemplate[];
  programs: TrainingProgram[];
  onUpdateSchedule: (next: WeeklySchedule) => void;
  onActivateProgram: (programId: string) => void;
}> = ({ weeklySchedule, templates, programs, onUpdateSchedule, onActivateProgram }) => {
  const handleDayChange = (day: DayOfWeek, value: string) => {
    const isAction = value === 'rest' || value === 'recovery' || value === 'none';
    const tpl = isAction ? undefined : templates.find((t) => t.id === value);
    onUpdateSchedule({
      ...weeklySchedule,
      enabled: true,
      days: {
        ...weeklySchedule.days,
        [day]: {
          dayOfWeek: day,
          action: (isAction ? value : 'template') as ScheduleActionType,
          templateId: tpl?.id,
          templateName: tpl?.name,
        },
      },
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <KineticTile
        tileId="calendar.plans-split"
        slotRole="primary"
        surface="graphite"
        elevation="workspace"
        rim="bright"
        className="lg:col-span-7"
        contentClassName="p-6 space-y-4"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <span className="text-[10px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
              WEEKLY SPLIT
            </span>
            <h2 className="mt-1 text-[1.35rem] font-light text-[#f3f2ee]">Recurring Schedule</h2>
          </div>
          <button
            type="button"
            onClick={() =>
              onUpdateSchedule({ ...weeklySchedule, enabled: !weeklySchedule.enabled })
            }
            className={`rounded-full border px-3 py-1 text-[11px] ${
              weeklySchedule.enabled
                ? 'border-[#eae8e1]/45 bg-[#eae8e1]/12 text-[#f3f2ee]'
                : 'border-white/15 bg-white/[0.03] text-[var(--text-muted)]'
            }`}
          >
            {weeklySchedule.enabled ? 'Enabled' : 'Paused'}
          </button>
        </div>

        <div className="divide-y divide-white/[0.08]">
          {DAYS_ORDER.map((day) => {
            const cfg = weeklySchedule.days[day];
            const currentVal =
              cfg?.action === 'template' && cfg.templateId
                ? cfg.templateId
                : cfg?.action === 'rest' || cfg?.action === 'recovery'
                  ? cfg.action
                  : 'none';
            return (
              <div key={day} className="py-2.5 flex items-center justify-between gap-3">
                <span className="text-[13px] text-[#f2f1ed] w-28 shrink-0">{day}</span>
                <select
                  aria-label={`${day} assignment`}
                  value={currentVal}
                  onChange={(e) => handleDayChange(day, e.target.value)}
                  className="flex-1 min-w-0 rounded-[8px] border border-white/15 bg-[#0e0e0d] px-3 py-1.5 text-[12px] text-[#e5e4de]"
                >
                  <option value="none">Unplanned</option>
                  <option value="rest">Rest Day</option>
                  <option value="recovery">Active Recovery</option>
                  {templates.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.name}
                    </option>
                  ))}
                </select>
              </div>
            );
          })}
        </div>
      </KineticTile>

      <KineticTile
        tileId="calendar.plans-programs"
        slotRole="secondary"
        surface="obsidian"
        elevation="workspace"
        rim="default"
        className="lg:col-span-5"
        contentClassName="p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
              TRAINING PROGRAMS
            </span>
            <h2 className="mt-1 text-[1.35rem] font-light text-[#f3f2ee]">Active Split</h2>
          </div>
          <Layers className="w-4 h-4 text-[var(--text-muted)]" />
        </div>

        <div className="space-y-3">
          {programs.map((program) => (
            <div
              key={program.id}
              className={`rounded-[12px] border p-4 space-y-2 ${
                program.isActive
                  ? 'border-[#eae8e1]/40 bg-white/[0.05]'
                  : 'border-white/10 bg-[#0c0c0b]/80'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[13.5px] text-[#f3f2ee]">{program.name}</div>
                  <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                    {program.daysPerWeek} days/wk · {program.durationWeeks} weeks
                  </div>
                </div>
                {program.isActive ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#eae8e1]/35 bg-[#eae8e1]/12 px-2 py-0.5 text-[10px] text-[#f3f2ee]">
                    <Check className="w-3 h-3" /> Active
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onActivateProgram(program.id)}
                    className="rounded-full border border-white/20 px-2.5 py-1 text-[10.5px] text-[#e5e4de] hover:border-white/40"
                  >
                    Activate
                  </button>
                )}
              </div>
              <p className="text-[11px] text-[var(--text-subtle)] leading-relaxed">
                {program.description}
              </p>
            </div>
          ))}
        </div>
      </KineticTile>
    </div>
  );
};

export const CalendarSettingsSection: React.FC<{
  weekStartsOnMonday: boolean;
  onToggleWeekStart: (monday: boolean) => void;
  weeklyWorkoutTarget: number;
  onUpdateWeeklyTarget: (target: number) => void;
  scheduleEnabled: boolean;
  onToggleScheduleEnabled: (enabled: boolean) => void;
}> = ({
  weekStartsOnMonday,
  onToggleWeekStart,
  weeklyWorkoutTarget,
  onUpdateWeeklyTarget,
  scheduleEnabled,
  onToggleScheduleEnabled,
}) => (
  <KineticTile
    tileId="calendar.settings-panel"
    slotRole="primary"
    surface="graphite"
    elevation="workspace"
    rim="bright"
    contentClassName="p-6 space-y-5 max-w-2xl"
  >
    <div className="flex items-start justify-between">
      <div>
        <span className="text-[10px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
          CALENDAR PREFERENCES
        </span>
        <h2 className="mt-1 text-[1.4rem] font-light text-[#f3f2ee]">Display & Targets</h2>
      </div>
      <Settings2 className="w-4 h-4 text-[var(--text-muted)]" />
    </div>

    <div className="divide-y divide-white/[0.08]">
      <div className="py-4 flex items-center justify-between gap-4">
        <div>
          <div className="text-[13.5px] text-[#f2f1ed]">Weekly Workout Target</div>
          <div className="text-[11px] text-[var(--text-muted)]">
            Persisted in Athlete Settings. Drives the Weekly Overview ring.
          </div>
        </div>
        <select
          aria-label="Weekly workout target"
          value={weeklyWorkoutTarget}
          onChange={(e) => onUpdateWeeklyTarget(Number(e.target.value))}
          className="rounded-[8px] border border-white/15 bg-[#0e0e0d] px-3 py-1.5 text-[12.5px] text-[#f2f1ed]"
        >
          {[1, 2, 3, 4, 5, 6, 7].map((n) => (
            <option key={n} value={n}>{n} / week</option>
          ))}
        </select>
      </div>

      <div className="py-4 flex items-center justify-between gap-4">
        <div>
          <div className="text-[13.5px] text-[#f2f1ed]">Recurring Weekly Schedule</div>
          <div className="text-[11px] text-[var(--text-muted)]">
            Automatically marks template, rest, and recovery days from your active split.
          </div>
        </div>
        <button
          type="button"
          onClick={() => onToggleScheduleEnabled(!scheduleEnabled)}
          className={`rounded-full border px-3.5 py-1.5 text-[11.5px] ${
            scheduleEnabled
              ? 'border-[#eae8e1]/45 bg-[#eae8e1]/15 text-[#f3f2ee]'
              : 'border-white/15 bg-white/[0.03] text-[var(--text-muted)]'
          }`}
        >
          {scheduleEnabled ? 'On' : 'Off'}
        </button>
      </div>

      <div className="py-4 flex items-center justify-between gap-4">
        <div>
          <div className="text-[13.5px] text-[#f2f1ed]">Start Week On</div>
          <div className="text-[11px] text-[var(--text-muted)]">
            Session view preference (not stored in UserSettings yet).
          </div>
        </div>
        <div className="inline-flex rounded-full border border-white/15 p-0.5 text-[11px]">
          <button
            type="button"
            aria-pressed={weekStartsOnMonday}
            onClick={() => onToggleWeekStart(true)}
            className={`px-3 py-1 rounded-full ${weekStartsOnMonday ? 'bg-[#eae8e1] text-[#0c0c0b]' : 'text-[var(--text-muted)]'}`}
          >
            Mon
          </button>
          <button
            type="button"
            aria-pressed={!weekStartsOnMonday}
            onClick={() => onToggleWeekStart(false)}
            className={`px-3 py-1 rounded-full ${!weekStartsOnMonday ? 'bg-[#eae8e1] text-[#0c0c0b]' : 'text-[var(--text-muted)]'}`}
          >
            Sun
          </button>
        </div>
      </div>
    </div>
  </KineticTile>
);
