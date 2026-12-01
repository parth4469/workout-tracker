import React, { useState } from 'react';
import {
  Calendar as CalendarIcon,
  Clock3,
  ChevronLeft,
  ChevronRight,
  Check,
  Clock,
  Plus,
  Play,
  X,
  FileText,
  Save,
  Trash2,
  Dumbbell,
  CircleX,
  Moon,
  HeartPulse,
} from 'lucide-react';
import {
  Workout,
  PlannedWorkout,
  CalendarDayRecord,
  WeeklySchedule,
  WorkoutTemplate,
  CalendarDayStatus,
  MissedReason,
  RestReason,
} from '../types/workout';
import { calendarEngine } from '../services/calendarEngine';
import { storageService } from '../services/storageService';
import { formatDate } from '../utils/formatters';
import { Button, Badge, Modal, Input, MetricCallout } from '../components/ui';

interface TrainingCalendarPageProps {
  workouts: Workout[];
  plannedWorkouts: PlannedWorkout[];
  dayRecords: CalendarDayRecord[];
  schedule: WeeklySchedule;
  templates: WorkoutTemplate[];
  onStartWorkoutWithTemplate: (templateId?: string, customName?: string) => void;
  onRefreshData: () => void;
}

export const TrainingCalendarPage: React.FC<TrainingCalendarPageProps> = ({
  workouts,
  plannedWorkouts,
  dayRecords,
  schedule,
  templates,
  onStartWorkoutWithTemplate,
  onRefreshData,
}) => {
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [selectedDateStr, setSelectedDateStr] = useState<string>(() => calendarEngine.toDateKey(new Date()));
  const [isDayModalOpen, setIsDayModalOpen] = useState(false);

  // Day Detail Modal Form State
  const [actionTab, setActionTab] = useState<'details' | 'plan' | 'rest' | 'recovery' | 'missed'>('details');
  const [planTemplateId, setPlanTemplateId] = useState<string>(templates[0]?.id || '');
  const [planCustomName, setPlanCustomName] = useState<string>('');
  const [planNotes, setPlanNotes] = useState<string>('');

  const [missedReason, setMissedReason] = useState<MissedReason>('College');
  const [missedNotes, setMissedNotes] = useState<string>('');

  const [restReason, setRestReason] = useState<RestReason>('Planned rest');
  const [restNotes, setRestNotes] = useState<string>('');

  const [recoveryNotes, setRecoveryNotes] = useState<string>('');

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const handleToday = () => {
    const now = new Date();
    setCurrentDate(now);
    setSelectedDateStr(calendarEngine.toDateKey(now));
  };

  const firstDayOfMonth = new Date(year, month, 1);
  const lastDayOfMonth = new Date(year, month + 1, 0);
  const daysInMonth = lastDayOfMonth.getDate();

  // Adjust so Monday is 0
  let startingDayOfWeek = firstDayOfMonth.getDay() - 1;
  if (startingDayOfWeek < 0) startingDayOfWeek = 6;

  // Calendar Statistics (Requirement 9)
  const stats = calendarEngine.calculateStatistics(
    workouts,
    plannedWorkouts,
    dayRecords,
    schedule
  );

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  const getStatusBadge = (status: CalendarDayStatus) => {
    switch (status) {
      case 'completed':
        return { label: 'Completed', variant: 'default' as const, dotColor: 'bg-emerald-400' };
      case 'rest':
        return { label: 'Rest', variant: 'outline' as const, dotColor: 'bg-neutral-500' };
      case 'recovery':
        return { label: 'Recovery', variant: 'outline' as const, dotColor: 'bg-sky-400' };
      case 'partial':
        return { label: 'Partial', variant: 'warning' as const, dotColor: 'bg-amber-400' };
      case 'missed':
        return { label: 'Missed', variant: 'danger' as const, dotColor: 'bg-rose-400' };
      case 'unplanned':
      default:
        return { label: 'Unplanned', variant: 'outline' as const, dotColor: 'bg-neutral-800' };
    }
  };

  const syncDayFormState = (dateStr: string) => {
    setSelectedDateStr(dateStr);
    const dayInfo = calendarEngine.getDayStatus(dateStr, workouts, plannedWorkouts, dayRecords, schedule);

    if (dayInfo.dayRecord) {
      if (dayInfo.dayRecord.missedReason) setMissedReason(dayInfo.dayRecord.missedReason);
      if (dayInfo.dayRecord.missedNotes) setMissedNotes(dayInfo.dayRecord.missedNotes);
      if (dayInfo.dayRecord.restReason) setRestReason(dayInfo.dayRecord.restReason);
      if (dayInfo.dayRecord.restNotes) setRestNotes(dayInfo.dayRecord.restNotes);
      if (dayInfo.dayRecord.recoveryNotes) setRecoveryNotes(dayInfo.dayRecord.recoveryNotes);
    } else if (dayInfo.plannedWorkout) {
      if (dayInfo.plannedWorkout.missedReason) setMissedReason(dayInfo.plannedWorkout.missedReason);
      if (dayInfo.plannedWorkout.missedNotes) setMissedNotes(dayInfo.plannedWorkout.missedNotes);
    }

    if (dayInfo.status === 'missed') {
      setActionTab('missed');
    } else {
      setActionTab('details');
    }
  };

  const handleSelectMobileDay = (dateStr: string) => {
    syncDayFormState(dateStr);
  };

  const handleOpenDayModal = (dateStr: string, initialTab?: 'details' | 'plan' | 'rest' | 'recovery' | 'missed') => {
    syncDayFormState(dateStr);
    if (initialTab) setActionTab(initialTab);
    setIsDayModalOpen(true);
  };

  const handleSavePlan = () => {
    if (!selectedDateStr) return;
    const template = templates.find(t => t.id === planTemplateId);
    const workoutName = planCustomName.trim() || template?.name || 'Planned Workout';

    storageService.savePlannedWorkout({
      id: `plan-${Date.now()}`,
      date: selectedDateStr,
      workoutName,
      templateId: planTemplateId || undefined,
      notes: planNotes,
      status: 'planned',
    });

    onRefreshData();
    setActionTab('details');
  };

  const handleSaveRest = () => {
    if (!selectedDateStr) return;
    storageService.saveDayRecord({
      id: `dr-${Date.now()}`,
      date: selectedDateStr,
      status: 'rest',
      restReason,
      restNotes,
    });
    onRefreshData();
    setActionTab('details');
  };

  const handleSaveRecovery = () => {
    if (!selectedDateStr) return;
    storageService.saveDayRecord({
      id: `dr-${Date.now()}`,
      date: selectedDateStr,
      status: 'recovery',
      recoveryNotes,
    });
    onRefreshData();
    setActionTab('details');
  };

  const handleSaveMissedReason = () => {
    if (!selectedDateStr) return;
    storageService.saveDayRecord({
      id: `dr-${Date.now()}`,
      date: selectedDateStr,
      status: 'missed',
      missedReason,
      missedNotes,
    });
    onRefreshData();
    setActionTab('details');
  };

  const handleDeleteDayRecord = () => {
    if (!selectedDateStr) return;
    storageService.deleteDayRecord(selectedDateStr);
    const matchingPlan = plannedWorkouts.find(p => p.date === selectedDateStr);
    if (matchingPlan) {
      storageService.deletePlannedWorkout(matchingPlan.id);
    }
    onRefreshData();
    setActionTab('details');
  };

  // Build calendar matrix
  const calendarCells = [];
  for (let i = 0; i < startingDayOfWeek; i++) {
    calendarCells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const dStr = `${year}-${(month + 1).toString().padStart(2, '0')}-${d.toString().padStart(2, '0')}`;
    calendarCells.push(dStr);
  }

  const selectedDayInfo = selectedDateStr
    ? calendarEngine.getDayStatus(selectedDateStr, workouts, plannedWorkouts, dayRecords, schedule)
    : null;

  const selectedDayStatusBadge = selectedDayInfo
    ? selectedDayInfo.status === 'unplanned' && selectedDayInfo.scheduledTemplateName
      ? { label: 'Planned', variant: 'outline' as const, dotColor: 'bg-white' }
      : getStatusBadge(selectedDayInfo.status)
    : null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6 sm:space-y-9">
      {/* 1. Header & Month Navigator */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div className="space-y-1">
          <div className="text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.2em] text-neutral-500">
            Training Calendar
          </div>
          <div className="flex items-baseline gap-2.5">
            <h1 className="text-2xl sm:text-4xl font-semibold tracking-tight text-white">{monthNames[month]}</h1>
            <span className="text-base sm:text-lg font-medium tabular-nums tracking-tight text-neutral-500">{year}</span>
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
          <Button variant="secondary" size="sm" onClick={handleToday}>
            Today
          </Button>
          <div className="flex items-center border border-neutral-800 rounded-xl overflow-hidden bg-neutral-950">
            <button
              onClick={handlePrevMonth}
              className="p-2.5 min-w-[40px] min-h-[40px] grid place-items-center text-neutral-400 hover:text-white hover:bg-neutral-800/80 transition-colors cursor-pointer"
              aria-label="Previous Month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="w-[1px] h-4 bg-neutral-800" />
            <button
              onClick={handleNextMonth}
              className="p-2.5 min-w-[40px] min-h-[40px] grid place-items-center text-neutral-400 hover:text-white hover:bg-neutral-800/80 transition-colors cursor-pointer"
              aria-label="Next Month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* 2A. MOBILE COMPACT ADHERENCE BAR (3 clean high-signal metrics) */}
      <section className="md:hidden grid grid-cols-3 gap-2 p-3.5 rounded-2xl border border-white/[0.09] bg-[#0b0c0f]/85">
        <div className="text-center border-r border-white/[0.07]">
          <div className="text-[9px] font-mono uppercase tracking-wider text-neutral-500">Consistency</div>
          <div className="text-lg font-mono font-bold text-white tabular-nums mt-0.5">{stats.consistency}%</div>
        </div>
        <div className="text-center border-r border-white/[0.07]">
          <div className="text-[9px] font-mono uppercase tracking-wider text-neutral-500">Completed</div>
          <div className="text-lg font-mono font-semibold text-emerald-400 tabular-nums mt-0.5">
            {stats.completed}<span className="text-neutral-500 text-xs">/{stats.planned}</span>
          </div>
        </div>
        <div className="text-center">
          <div className="text-[9px] font-mono uppercase tracking-wider text-neutral-500">Streak</div>
          <div className="text-lg font-mono font-semibold text-white tabular-nums mt-0.5">
            {stats.currentConsistencyStreak}<span className="text-neutral-400 text-xs ml-0.5">d</span>
          </div>
        </div>
      </section>

      {/* 2B. DESKTOP ADHERENCE STRIP */}
      <section className="hidden md:block space-y-3">
        <div className="text-[11px] font-mono uppercase tracking-widest text-neutral-500">
          Schedule Adherence
        </div>
        <div className="grid grid-cols-3 lg:grid-cols-6 gap-4 p-5 rounded-2xl border border-white/[0.08] bg-[#0c0c0e]/90">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-neutral-500">Planned</div>
            <div className="text-xl font-mono font-semibold text-white mt-1 tabular-nums">{stats.planned}</div>
          </div>
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-neutral-500">Completed</div>
            <div className="text-xl font-mono font-semibold text-emerald-400 mt-1 tabular-nums">{stats.completed}</div>
          </div>
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-neutral-500">Missed</div>
            <div className="text-xl font-mono font-semibold text-neutral-400 mt-1 tabular-nums">{stats.missed}</div>
          </div>
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-neutral-500">Rest / Recovery</div>
            <div className="text-xl font-mono font-semibold text-neutral-400 mt-1 tabular-nums">
              {stats.rest}R / {stats.recovery}Rec
            </div>
          </div>
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-neutral-400">Consistency %</div>
            <div className="text-2xl font-mono font-bold text-white mt-0.5 tabular-nums">{stats.consistency}%</div>
          </div>
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-neutral-500">Streak</div>
            <div className="text-xl font-mono font-semibold text-white mt-1 tabular-nums">
              {stats.currentConsistencyStreak} Days
            </div>
          </div>
        </div>
      </section>

      {/* 3A. MOBILE TRAINING CALENDAR (Compact Dot-Matrix Grid + Instant Selected Day Inspector) */}
      <section className="md:hidden space-y-4" aria-label={`${monthNames[month]} ${year} mobile training schedule`}>
        <div className="rounded-2xl border border-white/[0.09] bg-[#0a0b0e]/90 p-3.5 space-y-2.5">
          {/* Weekday Header Row directly above cells */}
          <div className="grid grid-cols-7 gap-1 text-center font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-500 pb-1.5 border-b border-white/[0.06]">
            <span>M</span>
            <span>T</span>
            <span>W</span>
            <span>T</span>
            <span>F</span>
            <span>S</span>
            <span>S</span>
          </div>

          {/* 7-Column Square-Balanced Touch Grid */}
          <div key={`m-${year}-${month}`} className="calendar-days-grid grid grid-cols-7 gap-1.5">
            {calendarCells.map((dateStr, idx) => {
              if (!dateStr) {
                return <div key={`m-empty-${idx}`} className="min-h-[46px]" />;
              }

              const dayNum = parseInt(dateStr.split('-')[2], 10);
              const isToday = calendarEngine.isToday(dateStr);
              const isSelected = selectedDateStr === dateStr;
              const statusInfo = calendarEngine.getDayStatus(
                dateStr,
                workouts,
                plannedWorkouts,
                dayRecords,
                schedule
              );
              const isPlanned = statusInfo.status === 'unplanned' && !!statusInfo.scheduledTemplateName;

              return (
                <button
                  key={`m-${dateStr}`}
                  type="button"
                  onClick={() => handleSelectMobileDay(dateStr)}
                  aria-label={`${formatDate(dateStr)}${isToday ? ', Today' : ''}`}
                  aria-pressed={isSelected}
                  className={`min-h-[46px] rounded-xl flex flex-col items-center justify-center gap-1 transition-all duration-150 active:scale-[0.94] touch-manipulation cursor-pointer border ${
                    isSelected
                      ? 'bg-white/[0.11] border-white/80 text-white shadow-[0_0_0_1px_rgba(255,255,255,0.25)]'
                      : statusInfo.status === 'completed'
                      ? 'bg-emerald-950/30 border-emerald-500/25 text-white'
                      : statusInfo.status === 'recovery'
                      ? 'bg-sky-950/20 border-sky-500/20 text-neutral-200'
                      : isToday
                      ? 'bg-white/[0.05] border-white/30 text-white'
                      : 'bg-white/[0.02] border-transparent text-neutral-300'
                  }`}
                >
                  <span
                    className={`text-xs font-mono tabular-nums leading-none ${
                      isToday ? 'text-emerald-400 font-bold' : isSelected ? 'text-white font-semibold' : 'font-medium'
                    }`}
                  >
                    {dayNum}
                  </span>

                  {/* Clean Semantic Status Dot / Bar */}
                  <span className="h-2 flex items-center justify-center" aria-hidden="true">
                    {statusInfo.status === 'completed' && (
                      <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]" />
                    )}
                    {isPlanned && (
                      <span className="w-2 h-2 rounded-full border-[1.5px] border-neutral-300" />
                    )}
                    {statusInfo.status === 'recovery' && (
                      <span className="w-2 h-2 rounded-full bg-sky-400" />
                    )}
                    {statusInfo.status === 'rest' && (
                      <span className="w-2.5 h-[2px] rounded-full bg-neutral-600" />
                    )}
                    {statusInfo.status === 'missed' && (
                      <span className="w-2 h-2 rounded-full border-[1.5px] border-rose-400/90" />
                    )}
                    {statusInfo.status === 'partial' && (
                      <span className="w-2 h-2 rounded-full bg-amber-400" />
                    )}
                    {statusInfo.status === 'unplanned' && !isPlanned && (
                      <span className="w-1 h-1 rounded-full bg-transparent" />
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Clean Compact Legend Below Grid */}
          <div className="flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1.5 pt-2.5 border-t border-white/[0.06] text-[9.5px] font-mono text-neutral-400">
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-400" />Done</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full border-[1.5px] border-neutral-300" />Planned</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-sky-400" />Recovery</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-[2px] bg-neutral-600" />Rest</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full border-[1.5px] border-rose-400" />Missed</span>
          </div>
        </div>

        {/* Selected Day Live Inspector Card */}
        {selectedDayInfo && selectedDayStatusBadge && (
          <div
            key={selectedDateStr}
            className="rounded-2xl border border-white/[0.11] bg-[#0c0d10]/95 p-4 space-y-3.5 page-transition"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.18em] text-neutral-500">
                  {calendarEngine.isToday(selectedDateStr)
                    ? 'Today'
                    : new Date(`${selectedDateStr}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long' })}
                </div>
                <h2 className="text-lg font-semibold text-white tracking-tight mt-0.5">
                  {formatDate(selectedDateStr)}
                </h2>
              </div>
              <Badge variant={selectedDayStatusBadge.variant} dot>
                {selectedDayStatusBadge.label}
              </Badge>
            </div>

            {selectedDayInfo.workout ? (
              <div className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-500/20 space-y-1">
                <div className="text-sm font-semibold text-white flex items-center gap-2">
                  <Dumbbell className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{selectedDayInfo.workout.name}</span>
                </div>
                <div className="text-xs font-mono text-neutral-400">
                  {Math.round((selectedDayInfo.workout.duration || 0) / 60)} min •{' '}
                  {selectedDayInfo.workout.totalSets} sets •{' '}
                  {selectedDayInfo.workout.totalVolume} kg volume
                </div>
              </div>
            ) : selectedDayInfo.status === 'missed' ? (
              <div className="p-3 rounded-xl bg-rose-950/20 border border-rose-500/20 space-y-1">
                <div className="text-xs font-mono text-rose-300 flex items-center gap-2">
                  <CircleX className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  <span>
                    {selectedDayInfo.dayRecord?.missedReason || selectedDayInfo.plannedWorkout?.missedReason || 'Missed planned session'}
                  </span>
                </div>
                {(selectedDayInfo.plannedWorkout?.workoutName || selectedDayInfo.scheduledTemplateName) && (
                  <div className="text-[11px] font-mono text-neutral-400 pl-5">
                    Planned: {selectedDayInfo.plannedWorkout?.workoutName || selectedDayInfo.scheduledTemplateName}
                  </div>
                )}
              </div>
            ) : (selectedDayInfo.plannedWorkout || selectedDayInfo.scheduledTemplateName) ? (
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.08] space-y-1">
                <div className="text-[10px] font-mono uppercase tracking-wider text-neutral-400">Scheduled Session</div>
                <div className="text-sm font-semibold text-white">
                  {selectedDayInfo.plannedWorkout?.workoutName || selectedDayInfo.scheduledTemplateName}
                </div>
              </div>
            ) : selectedDayInfo.status === 'rest' ? (
              <div className="text-xs font-mono text-neutral-400 flex items-center gap-2">
                <Moon className="w-3.5 h-3.5 text-neutral-400" />
                <span>
                  {selectedDayInfo.dayRecord?.restReason || 'Scheduled rest day'}
                  {selectedDayInfo.dayRecord?.restNotes ? ` — ${selectedDayInfo.dayRecord.restNotes}` : ''}
                </span>
              </div>
            ) : selectedDayInfo.status === 'recovery' ? (
              <div className="text-xs font-mono text-sky-300/90 flex items-center gap-2">
                <HeartPulse className="w-3.5 h-3.5 text-sky-400" />
                <span>{selectedDayInfo.dayRecord?.recoveryNotes || 'Active recovery session'}</span>
              </div>
            ) : (
              <p className="text-xs font-mono text-neutral-500">
                No session planned for this date.
              </p>
            )}

            <div className="flex items-center gap-2 pt-1">
              {!selectedDayInfo.workout && (selectedDayInfo.plannedWorkout || selectedDayInfo.scheduledTemplateName) && (
                <Button
                  variant="primary"
                  size="md"
                  className="flex-1 justify-center min-h-[44px]"
                  icon={<Play className="w-3.5 h-3.5 fill-current" />}
                  onClick={() =>
                    onStartWorkoutWithTemplate(
                      selectedDayInfo.plannedWorkout?.templateId,
                      selectedDayInfo.plannedWorkout?.workoutName || selectedDayInfo.scheduledTemplateName
                    )
                  }
                >
                  Start Workout
                </Button>
              )}
              <Button
                variant="secondary"
                size="md"
                className="flex-1 justify-center min-h-[44px] font-mono text-xs"
                icon={<Plus className="w-3.5 h-3.5" />}
                onClick={() => handleOpenDayModal(selectedDateStr, selectedDayInfo.status === 'missed' ? 'missed' : 'details')}
              >
                Manage Day
              </Button>
            </div>
          </div>
        )}
      </section>

      {/* 3B. DESKTOP TRAINING CALENDAR GRID (7-Col Spacious Cards) */}
      <section className="hidden md:block calendar-month space-y-3" aria-label={`${monthNames[month]} ${year} training schedule`}>
        {/* Legend cleanly placed above weekday headers */}
        <div className="flex flex-wrap items-center justify-end gap-x-5 gap-y-1.5 text-[11px] font-mono text-neutral-400" aria-label="Calendar status legend">
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-400" />Completed</span>
          <span className="flex items-center gap-1.5"><Clock3 className="h-3 w-3 text-neutral-300" />Planned</span>
          <span className="flex items-center gap-1.5"><CircleX className="h-3 w-3 text-rose-400" />Missed</span>
          <span className="flex items-center gap-1.5"><Moon className="h-3 w-3 text-neutral-400" />Rest</span>
          <span className="flex items-center gap-1.5"><HeartPulse className="h-3 w-3 text-sky-400" />Recovery</span>
        </div>

        {/* Day of Week Headers directly above matrix */}
        <div className="grid grid-cols-7 text-center font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-400 pb-2.5 border-b border-white/[0.08]">
          <span>Mon</span>
          <span>Tue</span>
          <span>Wed</span>
          <span>Thu</span>
          <span>Fri</span>
          <span>Sat</span>
          <span>Sun</span>
        </div>

        {/* Days Matrix */}
        <div key={`${year}-${month}`} className="calendar-days-grid grid grid-cols-7 gap-2.5 pt-1">
          {calendarCells.map((dateStr, idx) => {
            if (!dateStr) {
              return (
                <div
                  key={`empty-${idx}`}
                  className="calendar-day calendar-day-empty"
                />
              );
            }

            const dayNum = parseInt(dateStr.split('-')[2], 10);
            const isToday = calendarEngine.isToday(dateStr);
            const statusInfo = calendarEngine.getDayStatus(
              dateStr,
              workouts,
              plannedWorkouts,
              dayRecords,
              schedule
            );
            const badge = getStatusBadge(statusInfo.status);

            return (
              <button
                key={dateStr}
                onClick={() => handleOpenDayModal(dateStr)}
                aria-label={`${formatDate(dateStr)}${isToday ? ', Today' : ''}: ${statusInfo.scheduledTemplateName ? `Planned, ${statusInfo.scheduledTemplateName}` : badge.label}${statusInfo.workout ? `, ${statusInfo.workout.name}` : ''}`}
                className={`calendar-day calendar-day-${statusInfo.status} ${isToday ? 'is-today' : ''} ${isDayModalOpen && selectedDateStr === dateStr ? 'is-selected' : ''}`}
              >
                {/* Day Number Header */}
                <div className="flex items-center justify-between w-full">
                  <span
                    className={`calendar-day-number ${isToday ? 'is-today-number' : ''} ${
                      isToday
                        ? 'text-white font-bold'
                        : 'text-neutral-400 group-hover:text-white'
                    }`}
                  >
                    {dayNum}
                  </span>
                  {statusInfo.status !== 'unplanned' && <span className="calendar-status-mark" aria-hidden="true" />}
                </div>

                {/* Day Status / Scheduled Content */}
                <div className="space-y-1 w-full overflow-hidden">
                  {statusInfo.status === 'completed' && statusInfo.workout && (
                    <div className="w-full"><div className="mb-0.5 flex items-center gap-1 text-[9px] font-semibold uppercase tracking-wide text-emerald-300"><Dumbbell className="h-3 w-3 shrink-0" /><span className="truncate">Completed</span></div><div className="truncate text-[11px] font-medium leading-tight text-white">{statusInfo.workout.name}</div></div>
                  )}

                  {statusInfo.status === 'missed' && (
                    <div className="w-full"><div className="mb-0.5 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-rose-300"><CircleX className="h-3 w-3 shrink-0 text-rose-400" />Missed</div><div className="truncate text-[10px] text-neutral-400">{statusInfo.dayRecord?.missedReason || statusInfo.plannedWorkout?.missedReason || 'Planned session'}</div></div>
                  )}

                  {statusInfo.status === 'rest' && (
                    <div className="flex min-w-0 items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-neutral-300"><Moon className="h-3 w-3 shrink-0" /><span className="truncate">Rest Day</span></div>
                  )}

                  {statusInfo.status === 'recovery' && (
                    <div className="flex min-w-0 items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-sky-300"><HeartPulse className="h-3 w-3 shrink-0" /><span className="truncate">Recovery</span></div>
                  )}

                  {statusInfo.status === 'unplanned' && statusInfo.scheduledTemplateName && (
                    <div className="min-w-0">
                      <div className="text-[8px] font-semibold uppercase tracking-wider text-neutral-400">Planned</div>
                      <div className="truncate text-[10px] font-medium text-neutral-200">
                        {statusInfo.scheduledTemplateName}
                      </div>
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. Day Details / Planning Modal */}
      <Modal
        isOpen={isDayModalOpen}
        onClose={() => setIsDayModalOpen(false)}
        title={selectedDateStr ? formatDate(selectedDateStr) : ''}
        description="Schedule workouts, mark rest/recovery days, or log missed session reasons"
        maxWidth="lg"
      >
        {selectedDateStr && selectedDayInfo && (
          <div className="space-y-6 pt-2">
            {/* Action Segmented Navigation Tabs */}
            <div className="flex items-center gap-1 p-1 rounded-lg border border-neutral-800 bg-neutral-950 overflow-x-auto">
              <button
                onClick={() => setActionTab('details')}
                className={`px-3 py-1.5 rounded-md text-xs font-mono transition-colors cursor-pointer ${
                  actionTab === 'details'
                    ? 'bg-neutral-800 text-white font-semibold'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Day Summary
              </button>
              <button
                onClick={() => setActionTab('plan')}
                className={`px-3 py-1.5 rounded-md text-xs font-mono transition-colors cursor-pointer ${
                  actionTab === 'plan'
                    ? 'bg-neutral-800 text-white font-semibold'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Plan Workout
              </button>
              <button
                onClick={() => setActionTab('rest')}
                className={`px-3 py-1.5 rounded-md text-xs font-mono transition-colors cursor-pointer ${
                  actionTab === 'rest'
                    ? 'bg-neutral-800 text-white font-semibold'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Rest Day
              </button>
              <button
                onClick={() => setActionTab('recovery')}
                className={`px-3 py-1.5 rounded-md text-xs font-mono transition-colors cursor-pointer ${
                  actionTab === 'recovery'
                    ? 'bg-neutral-800 text-white font-semibold'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Recovery
              </button>
              {selectedDayInfo.status === 'missed' && (
                <button
                  onClick={() => setActionTab('missed')}
                  className={`px-3 py-1.5 rounded-md text-xs font-mono transition-colors cursor-pointer ${
                    actionTab === 'missed'
                      ? 'bg-rose-950/40 text-rose-300 font-semibold border border-rose-900/50'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  Missed Reason
                </button>
              )}
            </div>

            {/* TAB: Day Summary Details */}
            {actionTab === 'details' && (
              <div className="space-y-4 font-mono text-xs">
                <div className="p-4 rounded-xl border border-neutral-900 bg-neutral-950 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-neutral-500 uppercase tracking-wider text-[10px]">Current Status</span>
                    <Badge variant={getStatusBadge(selectedDayInfo.status).variant}>
                      {getStatusBadge(selectedDayInfo.status).label}
                    </Badge>
                  </div>

                  {selectedDayInfo.workout && (
                    <div className="pt-2 border-t border-neutral-900 space-y-1">
                      <div className="text-sm font-semibold text-white">
                        {selectedDayInfo.workout.name}
                      </div>
                      <div className="text-neutral-400">
                        {Math.round((selectedDayInfo.workout.duration || 0) / 60)} min •{' '}
                        {selectedDayInfo.workout.exercises.length} exercises •{' '}
                        {selectedDayInfo.workout.totalSets} sets •{' '}
                        {selectedDayInfo.workout.totalVolume} kg volume
                      </div>
                    </div>
                  )}

                  {selectedDayInfo.plannedWorkout && (
                    <div className="pt-2 border-t border-neutral-900 space-y-1">
                      <div className="text-neutral-500 text-[10px] uppercase">Planned Session</div>
                      <div className="text-sm font-semibold text-white">
                        {selectedDayInfo.plannedWorkout.workoutName}
                      </div>
                      {!selectedDayInfo.workout && (
                        <div className="pt-2">
                          <Button
                            variant="primary"
                            size="sm"
                            icon={<Play className="w-3.5 h-3.5 fill-current" />}
                            onClick={() => {
                              onStartWorkoutWithTemplate(
                                selectedDayInfo.plannedWorkout?.templateId,
                                selectedDayInfo.plannedWorkout?.workoutName
                              );
                              setIsDayModalOpen(false);
                            }}
                          >
                            Start Scheduled Workout
                          </Button>
                        </div>
                      )}
                    </div>
                  )}

                  {selectedDayInfo.dayRecord?.missedReason && (
                    <div className="pt-2 border-t border-neutral-900">
                      <div className="text-rose-400 text-[10px] uppercase">Missed Reason</div>
                      <div className="text-neutral-200 mt-0.5">
                        {selectedDayInfo.dayRecord.missedReason}
                        {selectedDayInfo.dayRecord.missedNotes && ` — ${selectedDayInfo.dayRecord.missedNotes}`}
                      </div>
                    </div>
                  )}
                </div>

                {(selectedDayInfo.dayRecord || selectedDayInfo.plannedWorkout) && (
                  <Button
                    variant="ghost"
                    size="xs"
                    className="text-neutral-500 hover:text-rose-400"
                    icon={<Trash2 className="w-3 h-3" />}
                    onClick={handleDeleteDayRecord}
                  >
                    Clear Record for this Day
                  </Button>
                )}
              </div>
            )}

            {/* TAB: Plan Workout */}
            {actionTab === 'plan' && (
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-mono text-neutral-400 block mb-1.5">
                    Select Workout Template
                  </label>
                  <select
                    value={planTemplateId}
                    onChange={e => setPlanTemplateId(e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-neutral-500"
                  >
                    {templates.map(tmpl => (
                      <option key={tmpl.id} value={tmpl.id}>
                        {tmpl.name} ({tmpl.exercises.length} exercises)
                      </option>
                    ))}
                  </select>
                </div>

                <Input
                  label="Or Custom Workout Name"
                  value={planCustomName}
                  onChange={e => setPlanCustomName(e.target.value)}
                  placeholder="e.g. Upper Body Hypertrophy"
                />

                <Input
                  label="Target Notes (Optional)"
                  value={planNotes}
                  onChange={e => setPlanNotes(e.target.value)}
                  placeholder="e.g. Focus on chest press lockouts"
                />

                <Button variant="primary" size="md" className="w-full" onClick={handleSavePlan}>
                  Save Plan
                </Button>
              </div>
            )}

            {/* TAB: Mark Rest Day */}
            {actionTab === 'rest' && (
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-mono text-neutral-400 block mb-1.5">
                    Rest Reason
                  </label>
                  <select
                    value={restReason}
                    onChange={e => setRestReason(e.target.value as RestReason)}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-neutral-500"
                  >
                    <option value="Planned rest">Planned rest</option>
                    <option value="Recovery">Recovery</option>
                    <option value="Personal">Personal</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <Input
                  label="Rest Notes"
                  value={restNotes}
                  onChange={e => setRestNotes(e.target.value)}
                  placeholder="Sleep, hydration, mobility..."
                />

                <Button variant="primary" size="md" className="w-full" onClick={handleSaveRest}>
                  Mark Rest Day
                </Button>
              </div>
            )}

            {/* TAB: Recovery Day */}
            {actionTab === 'recovery' && (
              <div className="space-y-4">
                <Input
                  label="Active Recovery Notes"
                  value={recoveryNotes}
                  onChange={e => setRecoveryNotes(e.target.value)}
                  placeholder="e.g. 5km brisk walk, foam rolling, sauna"
                />

                <Button variant="primary" size="md" className="w-full" onClick={handleSaveRecovery}>
                  Mark Recovery Day
                </Button>
              </div>
            )}

            {/* TAB: Missed Reason */}
            {actionTab === 'missed' && (
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-mono text-neutral-400 block mb-1.5">
                    Why was this planned workout missed?
                  </label>
                  <select
                    value={missedReason}
                    onChange={e => setMissedReason(e.target.value as MissedReason)}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-neutral-500"
                  >
                    {['College', 'Busy', 'Work', 'Travel', 'Tired', 'Sore', 'Sick', 'No time', 'Motivation', 'Other'].map(r => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <Input
                  label="Context Notes"
                  value={missedNotes}
                  onChange={e => setMissedNotes(e.target.value)}
                  placeholder="e.g. Final exams week, stayed in library late"
                />

                <Button variant="primary" size="md" className="w-full" onClick={handleSaveMissedReason}>
                  Save Missed Reason
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
