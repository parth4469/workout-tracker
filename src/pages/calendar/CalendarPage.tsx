import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart3,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Flame,
  ListChecks,
  Settings,
  Trophy,
} from 'lucide-react';
import { KineticTile } from '../../components/kinetic';
import { useActiveSession, useKineticStore } from '../../store';
import { useKineticRouter } from '../../router/KineticRouter';
import {
  buildCalendarMonthGrid,
  calculateCalendarStatistics,
  resolveCalendarDayStatus,
} from '../../domain/engines/calendarEngine';
import { convertWeight } from '../../domain/calculations/unitsAndMetrics';
import { WORKSPACE_STAGE_VARIANTS } from '../../tokens/motion';
import {
  addDaysToDateKey,
  formatDate,
  formatDurationHuman,
  formatNumber,
  getTodayDateString,
  parseLocalDateKey,
  toLocalDateKey,
} from '../../utils/formatters';
import {
  DAY_STATUS_META,
  resolveDisplayStatus,
} from './CalendarStatusBadge';
import { SelectedDayPanel } from './SelectedDayPanel';
import {
  CalendarOverviewSection,
  CalendarPlansSection,
  CalendarSettingsSection,
  CalendarStreaksSection,
} from './CalendarSecondarySections';

type CalendarSection = 'calendar' | 'overview' | 'streaks' | 'plans' | 'settings';
type CalendarViewMode = 'month' | 'week' | 'list';

const SECTION_ITEMS: ReadonlyArray<{
  id: CalendarSection;
  label: string;
  Icon: React.FC<{ className?: string }>;
}> = [
  { id: 'calendar', label: 'Calendar', Icon: CalendarIcon },
  { id: 'overview', label: 'Overview', Icon: BarChart3 },
  { id: 'streaks', label: 'Streaks', Icon: Flame },
  { id: 'plans', label: 'Plans', Icon: ListChecks },
  { id: 'settings', label: 'Settings', Icon: Settings },
];

const WEEKDAYS_MON = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
const WEEKDAYS_SUN = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

export const CalendarPage: React.FC = () => {
  const {
    state,
    updateSettings,
    updateWeeklySchedule,
    activateProgram,
    upsertPlannedWorkout,
    reschedulePlanned,
    upsertDayRecord,
  } = useKineticStore();
  const { startSession } = useActiveSession();
  const { navigate } = useKineticRouter();

  const todayKey = getTodayDateString();
  const todayDate = parseLocalDateKey(todayKey);

  const [section, setSection] = useState<CalendarSection>('calendar');
  const [viewMode, setViewMode] = useState<CalendarViewMode>('month');
  const weekStartsOnMonday = state.settings.weekStartsOnMonday !== false;
  const setWeekStartsOnMonday = (next: boolean) => updateSettings({ weekStartsOnMonday: next });
  const [cursorYear, setCursorYear] = useState(todayDate.getFullYear());
  const [cursorMonth, setCursorMonth] = useState(todayDate.getMonth());
  const [selectedDate, setSelectedDate] = useState(todayKey);

  const railBorderGradId = useId().replace(/:/g, '');
  const railRef = useRef<HTMLDivElement | null>(null);
  const [railSize, setRailSize] = useState<{ w: number; h: number; isXl: boolean }>({
    w: 196,
    h: 680,
    isXl: typeof window !== 'undefined' ? window.innerWidth >= 1280 : true,
  });

  useEffect(() => {
    const el = railRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      setRailSize({
        w: Math.max(160, Math.round(rect.width)),
        h: Math.max(360, Math.round(rect.height)),
        isXl: window.innerWidth >= 1280,
      });
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    window.addEventListener('resize', updateSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, []);

  const railPaths = useMemo(() => {
    const { w, h } = railSize;
    const rTop = 14;
    const rTurn = 18;
    const slantDrop = Math.min(Math.round(w * 0.62), Math.max(48, Math.floor(h * 0.35)));
    const yCorner = h - slantDrop;
    const diagLen = Math.hypot(w, slantDrop) || 1;
    const ux = -w / diagLen;
    const uy = slantDrop / diagLen;
    const pOutX = w + rTurn * ux;
    const pOutY = yCorner + rTurn * uy;

    const clipD = [
      `M 0 0`,
      `L ${w - rTop} 0`,
      `A ${rTop} ${rTop} 0 0 1 ${w} ${rTop}`,
      `L ${w} ${(yCorner - rTurn).toFixed(2)}`,
      `Q ${w} ${yCorner} ${pOutX.toFixed(2)} ${pOutY.toFixed(2)}`,
      `L 0 ${h}`,
      `L 0 0`,
      `Z`,
    ].join(' ');

    // Offset diagonal inward by ~0.5px so the 1px stroke never clips along the knife edge
    const wIn = w - 0.5;
    const yCornerIn = yCorner - 0.28;
    const tipYIn = h - 0.58;
    const diagLenIn = Math.hypot(wIn, tipYIn - yCornerIn) || 1;
    const uxIn = -wIn / diagLenIn;
    const uyIn = (tipYIn - yCornerIn) / diagLenIn;
    const bOutX = wIn + rTurn * uxIn;
    const bOutY = yCornerIn + rTurn * uyIn;

    const borderD = [
      `M 0 0.5`,
      `L ${w - rTop} 0.5`,
      `A ${rTop - 0.5} ${rTop - 0.5} 0 0 1 ${wIn} ${rTop}`,
      `L ${wIn} ${(yCornerIn - rTurn).toFixed(2)}`,
      `Q ${wIn} ${yCornerIn.toFixed(2)} ${bOutX.toFixed(2)} ${bOutY.toFixed(2)}`,
      `L 0 ${tipYIn.toFixed(2)}`,
    ].join(' ');

    return { clipD, borderD, slantDrop };
  }, [railSize]);

  const monthLabel = useMemo(
    () =>
      new Date(cursorYear, cursorMonth, 1).toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      }),
    [cursorYear, cursorMonth]
  );

  const monthStartKey = useMemo(
    () => toLocalDateKey(new Date(cursorYear, cursorMonth, 1)),
    [cursorYear, cursorMonth]
  );
  const monthEndKey = useMemo(
    () => toLocalDateKey(new Date(cursorYear, cursorMonth + 1, 0)),
    [cursorYear, cursorMonth]
  );
  const monthStatsEndKey = monthEndKey < todayKey ? monthEndKey : todayKey;

  const gridCells = useMemo(
    () =>
      buildCalendarMonthGrid(
        cursorYear,
        cursorMonth,
        state.workouts,
        state.plannedWorkouts,
        state.dayRecords,
        state.weeklySchedule,
        weekStartsOnMonday,
        todayKey
      ),
    [
      cursorYear,
      cursorMonth,
      state.workouts,
      state.plannedWorkouts,
      state.dayRecords,
      state.weeklySchedule,
      weekStartsOnMonday,
      todayKey,
    ]
  );

  const monthStats = useMemo(
    () =>
      calculateCalendarStatistics(
        state.workouts,
        state.plannedWorkouts,
        state.dayRecords,
        state.weeklySchedule,
        monthStartKey,
        monthStatsEndKey < monthStartKey ? monthStartKey : monthStatsEndKey,
        todayKey
      ),
    [
      state.workouts,
      state.plannedWorkouts,
      state.dayRecords,
      state.weeklySchedule,
      monthStartKey,
      monthStatsEndKey,
      todayKey,
    ]
  );

  const monthVolume = useMemo(() => {
    const unit = state.settings.preferredUnit;
    return Math.round(
      state.workouts
        .filter(
          (w) =>
            w.status !== 'cancelled' &&
            w.date >= monthStartKey &&
            w.date <= monthEndKey
        )
        .reduce(
          (sum, w) => sum + convertWeight(w.totalVolume || 0, w.unit || 'kg', unit, 0),
          0
        )
    );
  }, [state.workouts, state.settings.preferredUnit, monthStartKey, monthEndKey]);

  const monthPRCount = useMemo(
    () =>
      state.personalRecords.filter(
        (pr) => pr.date >= monthStartKey && pr.date <= monthEndKey
      ).length,
    [state.personalRecords, monthStartKey, monthEndKey]
  );

  const weekDays = useMemo(() => {
    const selDt = parseLocalDateKey(selectedDate);
    const dow = selDt.getDay();
    const offset = weekStartsOnMonday ? (dow === 0 ? 6 : dow - 1) : dow;
    const startKey = addDaysToDateKey(selectedDate, -offset);
    return Array.from({ length: 7 }, (_, i) => {
      const dateKey = addDaysToDateKey(startKey, i);
      const resolved = resolveCalendarDayStatus(
        dateKey,
        state.workouts,
        state.plannedWorkouts,
        state.dayRecords,
        state.weeklySchedule,
        todayKey
      );
      const display = resolveDisplayStatus(resolved, dateKey, state.workouts, state.plannedWorkouts);
      const dt = parseLocalDateKey(dateKey);
      return {
        date: dateKey,
        dayName: dt.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase(),
        dayNum: dt.getDate(),
        isToday: dateKey === todayKey,
        resolved,
        display,
      };
    });
  }, [
    selectedDate,
    weekStartsOnMonday,
    state.workouts,
    state.plannedWorkouts,
    state.dayRecords,
    state.weeklySchedule,
    todayKey,
  ]);

  const weeklyCompletedCount = weekDays.filter((d) => d.resolved.status === 'completed').length;
  const weeklyTarget = Math.max(1, state.settings.weeklyWorkoutTarget || 4);
  const weeklyPct = Math.min(100, Math.round((weeklyCompletedCount / weeklyTarget) * 100));

  const ringRadius = 31;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference * (1 - weeklyPct / 100);

  const selectedResolved = useMemo(
    () =>
      resolveCalendarDayStatus(
        selectedDate,
        state.workouts,
        state.plannedWorkouts,
        state.dayRecords,
        state.weeklySchedule,
        todayKey
      ),
    [selectedDate, state.workouts, state.plannedWorkouts, state.dayRecords, state.weeklySchedule, todayKey]
  );

  const selectedDisplay = resolveDisplayStatus(
    selectedResolved,
    selectedDate,
    state.workouts,
    state.plannedWorkouts
  );

  const listItems = useMemo(
    () =>
      gridCells
        .filter((cell) => cell.inCurrentMonth)
        .map((cell) => ({
          cell,
          display: resolveDisplayStatus(
            cell.resolved,
            cell.date,
            state.workouts,
            state.plannedWorkouts
          ),
        }))
        .filter(({ display }) => display.status !== 'unplanned'),
    [gridCells, state.workouts, state.plannedWorkouts]
  );

  const recent14Days = useMemo(() => {
    const completedSet = new Set(
      state.workouts.filter((w) => w.status !== 'cancelled').map((w) => w.date)
    );
    return Array.from({ length: 14 }, (_, i) => {
      const dateKey = addDaysToDateKey(todayKey, i - 13);
      return {
        date: dateKey,
        completed: completedSet.has(dateKey),
        label: String(parseLocalDateKey(dateKey).getDate()),
      };
    });
  }, [state.workouts, todayKey]);

  const shiftMonth = (delta: number) => {
    const dt = new Date(cursorYear, cursorMonth + delta, 1);
    setCursorYear(dt.getFullYear());
    setCursorMonth(dt.getMonth());
  };

  const jumpToday = () => {
    setCursorYear(todayDate.getFullYear());
    setCursorMonth(todayDate.getMonth());
    setSelectedDate(todayKey);
  };

  const handleStartFromDay = (params: {
    name: string;
    template?: typeof state.templates[number];
    plannedWorkoutId?: string;
  }) => {
    startSession({
      name: params.name,
      template: params.template,
      plannedWorkoutId: params.plannedWorkoutId,
    });
    navigate('/app/workout/active');
  };

  const weekdays = weekStartsOnMonday ? WEEKDAYS_MON : WEEKDAYS_SUN;

  return (
    <div className="relative w-full">
      <motion.section
        data-stage-id="stage.calendar"
        variants={WORKSPACE_STAGE_VARIANTS}
        initial="initial"
        animate="animate"
        className="relative z-[var(--k-z-content)] w-full mx-auto px-4 min-[390px]:px-5 sm:px-6 xl:pl-0 xl:pr-8 pt-4 pb-6 md:pt-3 md:pb-4"
      >
        <div className="flex flex-col xl:flex-row gap-4 xl:gap-6 items-stretch">
          {/* Left Calendar Section Rail — flush left with full-width knife-edge diagonal to (0, H) */}
          <nav
            aria-label="Calendar sections"
            className="calendar-section-nav xl:w-[196px] xl:-mb-[74px] shrink-0"
          >
            <div
              ref={railRef}
              className="calendar-section-rail relative h-full flex flex-col justify-between"
              style={
                railSize.isXl
                  ? { clipPath: `path("${railPaths.clipD}")` }
                  : undefined
              }
            >
              {/* Delicate upper-left surface reflection fading into deep matte obsidian */}
              <div
                aria-hidden="true"
                className="hidden xl:block pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(ellipse 95% 24% at 12% 0%, rgba(255, 255, 255, 0.08) 0%, transparent 100%)',
                }}
              />

              {/* Continuous 1px SVG metallic hairline tracing top, top-right curve, right edge, bend & full diagonal blade */}
              {railSize.isXl && (
                <svg
                  aria-hidden="true"
                  viewBox={`0 0 ${railSize.w} ${railSize.h}`}
                  className="pointer-events-none absolute inset-0 h-full w-full z-20"
                >
                  <defs>
                    <linearGradient
                      id={railBorderGradId}
                      x1="0"
                      y1="0"
                      x2={railSize.w}
                      y2={railSize.h}
                      gradientUnits="userSpaceOnUse"
                    >
                      <stop offset="0%" stopColor="#ffffff" stopOpacity="0.16" />
                      <stop offset="8%" stopColor="#ffffff" stopOpacity="0.28" />
                      <stop offset="28%" stopColor="#ffffff" stopOpacity="0.14" />
                      <stop offset="68%" stopColor="#ffffff" stopOpacity="0.14" />
                      <stop offset="83%" stopColor="#ffffff" stopOpacity="0.28" />
                      <stop offset="88%" stopColor="#ffffff" stopOpacity="0.24" />
                      <stop offset="100%" stopColor="#ffffff" stopOpacity="0.06" />
                    </linearGradient>
                  </defs>
                  <path
                    d={railPaths.borderD}
                    fill="none"
                    stroke={`url(#${railBorderGradId})`}
                    strokeWidth="1"
                  />
                </svg>
              )}

              <div
                className="calendar-section-rail-content relative z-10 flex h-full flex-col justify-between"
                style={
                  railSize.isXl
                    ? { paddingBottom: `${railPaths.slantDrop + 12}px` }
                    : undefined
                }
              >
                <div className="calendar-section-links flex flex-col">
                  {SECTION_ITEMS.map(({ id, label, Icon }) => {
                    const active = section === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        aria-current={active ? 'page' : undefined}
                        onClick={() => setSection(id)}
                        className={`calendar-section-link relative flex w-full items-center gap-3.5 whitespace-nowrap text-left transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/70 ${
                          active
                            ? 'calendar-section-link-active text-white'
                            : 'text-[var(--text-muted)] hover:text-[#eae8e1] hover:bg-white/[0.04]'
                        }`}
                      >
                        {active && (
                          <>
                            <span
                              aria-hidden="true"
                              className="hidden xl:block pointer-events-none absolute top-0 inset-x-0 h-px"
                              style={{
                                background:
                                  'linear-gradient(90deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.08) 50%, rgba(255,255,255,0.03) 100%)',
                              }}
                            />
                            <span
                              aria-hidden="true"
                              className="hidden xl:block pointer-events-none absolute bottom-0 inset-x-0 h-px"
                              style={{
                                background:
                                  'linear-gradient(90deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.08) 50%, rgba(255,255,255,0.03) 100%)',
                              }}
                            />
                          </>
                        )}
                        <Icon className="calendar-section-icon relative z-10 shrink-0" />
                        <span className="relative z-10">{label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="calendar-section-footer hidden xl:block text-[10.5px] text-white/[0.45] leading-relaxed whitespace-nowrap">
                  <div className="text-[#dcdbd6] tracking-[0.06em]">KINETIC v1.0</div>
                  <div>Move. Track. Improve.</div>
                </div>
              </div>
            </div>
          </nav>

          {/* Right Main Column: Header aligned directly with Calendar Grid + Main Split + Bottom KPI Dock */}
          <div className="flex-1 min-w-0 flex flex-col gap-3.5">
            <header className="mb-1">
              <div className="flex items-center gap-4 mb-2.5">
                <span className="text-[10.5px] font-normal uppercase tracking-[0.26em] text-white/[0.58] whitespace-nowrap leading-none">
                  TRAINING CALENDAR
                </span>
                <span
                  aria-hidden="true"
                  className="h-px w-20 sm:w-24"
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(248,246,240,0.45) 0%, rgba(248,246,240,0.06) 100%)',
                  }}
                />
              </div>

              <h1 className="text-[2.15rem] sm:text-[2.65rem] lg:text-[2.95rem] xl:text-[3.2rem] font-light leading-[0.98] tracking-[-0.025em] text-[#f3f2ee]">
                Your Training Calendar.
              </h1>

              <p className="mt-2 text-[14px] sm:text-[15px] font-light leading-[1.4] text-white/[0.65]">
                Plan. Track. Stay Consistent.
              </p>
            </header>

            {section === 'calendar' && (
              <>
                {/* Main ~71 / 29 Content Split */}
                <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2.42fr)_minmax(290px,1fr)] gap-4 items-stretch">
                  {/* Primary Calendar Grid / Week / List Tile */}
                  <KineticTile
                    tileId="calendar.grid"
                    slotRole="primary"
                    surface="graphite"
                    elevation="front"
                    rim="bright"
                    className="min-w-0 flex flex-col"
                    contentClassName="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4"
                  >
                    <div className="flex-1 flex flex-col gap-3.5">
                      {/* Single-row Clean Toolbar */}
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => shiftMonth(-1)}
                            aria-label="Previous month"
                            className="w-7 h-7 rounded-full border border-white/[0.16] bg-white/[0.03] hover:border-white/35 flex items-center justify-center text-[#eae8e1] transition-colors"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={jumpToday}
                            title="Jump to today"
                            className="min-w-[144px] text-center text-[1.1rem] font-light tracking-[-0.01em] text-[#f3f2ee] hover:text-white transition-colors"
                          >
                            {monthLabel}
                          </button>
                          <button
                            type="button"
                            onClick={() => shiftMonth(1)}
                            aria-label="Next month"
                            className="w-7 h-7 rounded-full border border-white/[0.16] bg-white/[0.03] hover:border-white/35 flex items-center justify-center text-[#eae8e1] transition-colors"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div
                          className="inline-flex items-center gap-1.5 text-[11.5px]"
                          role="group"
                          aria-label="Calendar view mode"
                        >
                          {(['month', 'week', 'list'] as CalendarViewMode[]).map((mode) => {
                            const active = viewMode === mode;
                            return (
                              <button
                                key={mode}
                                type="button"
                                aria-pressed={active}
                                onClick={() => setViewMode(mode)}
                                style={
                                  active
                                    ? {
                                        background:
                                          'linear-gradient(180deg, rgba(255,255,255,0.52) 0%, rgba(255,255,255,0.36) 100%)',
                                        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45)',
                                      }
                                    : undefined
                                }
                                className={`px-3.5 py-1 rounded-full capitalize transition-colors motion-reduce:transition-none ${
                                  active
                                    ? 'text-[#0B0B0D] font-medium'
                                    : 'text-white/[0.55] hover:text-white/[0.9]'
                                }`}
                              >
                                {mode}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* MONTH VIEW — Airy Seamless Hairline Grid */}
                      {viewMode === 'month' && (
                        <div className="flex-1 flex flex-col">
                          <div className="grid grid-cols-7 text-left text-[9.5px] sm:text-[10px] tracking-[0.08em] sm:tracking-[0.12em] text-white/[0.45] pb-2">
                            {weekdays.map((wd) => (
                              <div key={wd} className="pl-1.5 sm:pl-3 truncate">
                                {wd}
                              </div>
                            ))}
                          </div>
                          <div className="flex-1 grid grid-cols-7 border-t border-l border-white/[0.06] rounded-[8px] overflow-hidden">
                            {gridCells.map((cell) => {
                              const display = resolveDisplayStatus(
                                cell.resolved,
                                cell.date,
                                state.workouts,
                                state.plannedWorkouts
                              );
                              const meta = DAY_STATUS_META[display.status];
                              const isSelected = cell.date === selectedDate;
                              return (
                                <button
                                  key={cell.date}
                                  type="button"
                                  aria-label={`${formatDate(cell.date)} — ${meta.label}`}
                                  aria-pressed={isSelected}
                                  onClick={() => {
                                    setSelectedDate(cell.date);
                                    if (!cell.inCurrentMonth) {
                                      const dt = parseLocalDateKey(cell.date);
                                      setCursorYear(dt.getFullYear());
                                      setCursorMonth(dt.getMonth());
                                    }
                                  }}
                                  style={
                                    isSelected
                                      ? {
                                          background:
                                            'radial-gradient(circle at 38% 35%, rgba(255,255,255,0.26) 0%, rgba(255,255,255,0.13) 48%, rgba(255,255,255,0.06) 100%)',
                                          boxShadow:
                                            'inset 0 0 0 1px rgba(255,255,255,0.42), inset 0 1px 0 rgba(255,255,255,0.45), inset 0 -1px 0 rgba(255,255,255,0.08), 0 0 18px rgba(255,255,255,0.14), 0 4px 14px rgba(0,0,0,0.45)',
                                        }
                                      : cell.isToday
                                        ? {
                                            background:
                                              'radial-gradient(circle at 18% 18%, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.02) 62%, transparent 100%)',
                                            boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.22)',
                                          }
                                        : undefined
                                  }
                                  className={`relative min-h-[48px] sm:min-h-[60px] xl:min-h-[66px] p-1.5 sm:p-3 flex flex-col items-start justify-start border-r border-b border-white/[0.06] text-left transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/80 ${
                                    isSelected
                                      ? 'z-10'
                                      : cell.isToday
                                        ? 'hover:bg-white/[0.05]'
                                        : 'bg-black/20 hover:bg-white/[0.03]'
                                  } ${!cell.inCurrentMonth ? 'opacity-35' : ''}`}
                                >
                                  <span
                                    className={`text-[13px] sm:text-[15px] font-light tabular-nums leading-none ${
                                      isSelected
                                        ? 'text-white font-normal'
                                        : cell.isToday
                                          ? 'text-[#f3f2ee]'
                                          : 'text-[#dcdbd6]'
                                    }`}
                                  >
                                    {cell.dayNumber}
                                  </span>
                                  {display.status !== 'unplanned' && (
                                    <span
                                      aria-hidden="true"
                                      className={`mt-1.5 sm:mt-2 w-[5px] h-[5px] rounded-full ${meta.dotClass}`}
                                    />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* WEEK VIEW */}
                      {viewMode === 'week' && (
                        <div className="grid grid-cols-1 sm:grid-cols-7 gap-2">
                          {weekDays.map((d) => {
                            const meta = DAY_STATUS_META[d.display.status];
                            const isSelected = d.date === selectedDate;
                            const label =
                              d.resolved.workout?.name ||
                              d.resolved.plannedWorkout?.workoutName ||
                              d.resolved.scheduledTemplateName ||
                              meta.shortLabel;
                            return (
                              <button
                                key={d.date}
                                type="button"
                                aria-pressed={isSelected}
                                onClick={() => setSelectedDate(d.date)}
                                className={`rounded-[10px] border p-3 flex sm:flex-col items-center sm:items-start justify-between gap-2 text-left transition-colors ${
                                  isSelected
                                    ? 'border-[#eae8e1]/65 bg-white/[0.11]'
                                    : 'border-white/10 bg-black/25 hover:border-white/25'
                                }`}
                              >
                                <div className="flex sm:flex-col items-baseline sm:items-start gap-2 sm:gap-0.5">
                                  <span className="text-[10px] tracking-[0.14em] text-[var(--text-subtle)]">
                                    {d.dayName}
                                  </span>
                                  <span className="text-[1.1rem] font-light tabular-nums text-[#f2f1ed]">
                                    {d.dayNum}
                                  </span>
                                </div>
                                <div className="flex sm:flex-col items-center sm:items-start gap-1.5 min-w-0">
                                  <span className={`w-2 h-2 rounded-full shrink-0 ${meta.dotClass}`} />
                                  <span className="text-[10.5px] text-[var(--text-secondary)] truncate max-w-[120px] sm:max-w-full">
                                    {label}
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* LIST VIEW */}
                      {viewMode === 'list' && (
                        <div className="divide-y divide-white/[0.08] max-h-[340px] overflow-y-auto pr-1">
                          {listItems.length === 0 ? (
                            <div className="py-10 text-center text-[13px] text-[var(--text-muted)]">
                              No scheduled or completed sessions recorded in {monthLabel}.
                            </div>
                          ) : (
                            listItems.map(({ cell, display }) => {
                              const meta = DAY_STATUS_META[display.status];
                              const title =
                                cell.resolved.workout?.name ||
                                cell.resolved.plannedWorkout?.workoutName ||
                                cell.resolved.scheduledTemplateName ||
                                meta.label;
                              const isSelected = cell.date === selectedDate;
                              return (
                                <button
                                  key={cell.date}
                                  type="button"
                                  aria-pressed={isSelected}
                                  onClick={() => setSelectedDate(cell.date)}
                                  className={`w-full py-2.5 px-2 rounded-md flex items-center justify-between gap-3 text-left transition-colors ${
                                    isSelected ? 'bg-white/[0.09]' : 'hover:bg-white/[0.03]'
                                  }`}
                                >
                                  <div className="flex items-center gap-3 min-w-0">
                                    <span className={`w-2 h-2 rounded-full shrink-0 ${meta.dotClass}`} />
                                    <div className="min-w-0">
                                      <div className="text-[13px] text-[#f2f1ed] truncate">{title}</div>
                                      <div className="text-[11px] text-[var(--text-muted)]">
                                        {formatDate(cell.date)} · {meta.shortLabel}
                                      </div>
                                    </div>
                                  </div>
                                  <span className="text-[11.5px] tabular-nums text-[var(--text-secondary)] shrink-0">
                                    {cell.resolved.workout
                                      ? formatDurationHuman(cell.resolved.workout.duration)
                                      : meta.shortLabel}
                                  </span>
                                </button>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>

                  </KineticTile>

                  {/* Right Column: Full-Height Selected Day + Weekly Overview */}
                  <div className="flex flex-col gap-[14px] min-w-0 h-full">
                    <SelectedDayPanel
                      selectedDate={selectedDate}
                      resolved={selectedResolved}
                      displayStatus={selectedDisplay.status}
                      cancelledItem={selectedDisplay.cancelledItem}
                      templates={state.templates}
                      unit={state.settings.preferredUnit}
                      onStartWorkout={handleStartFromDay}
                      onOpenTrainingRoom={() => navigate('/app/workout')}
                      onUpsertPlanned={upsertPlannedWorkout}
                      onReschedulePlanned={reschedulePlanned}
                      onUpsertDayRecord={upsertDayRecord}
                    />

                    {/* Weekly Overview Ring Tile — Top-left title + 3-part row */}
                    <KineticTile
                      tileId="calendar.weekly-overview"
                      slotRole="metric"
                      surface="obsidian"
                      elevation="workspace"
                      rim="bright"
                      contentClassName="relative p-4 sm:p-5 flex flex-col gap-3"
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute top-0 inset-x-4 h-px"
                        style={{
                          background:
                            'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.26) 50%, transparent 100%)',
                        }}
                      />
                      <div className="text-[11px] font-normal uppercase tracking-[0.1em] text-white/[0.52] leading-none">
                        WEEKLY OVERVIEW
                      </div>

                      <div className="flex items-center justify-between gap-4">
                        {/* Left: Prominent 76px circular SVG progress ring */}
                        <div className="relative w-[76px] h-[76px] shrink-0">
                          <svg viewBox="0 0 76 76" className="w-full h-full -rotate-90 overflow-visible">
                            <circle
                              cx="38"
                              cy="38"
                              r={ringRadius}
                              fill="none"
                              stroke="rgba(255,255,255,0.12)"
                              strokeWidth="4.5"
                            />
                            <circle
                              cx="38"
                              cy="38"
                              r={ringRadius}
                              fill="none"
                              stroke="#f6f5f2"
                              strokeWidth="4.5"
                              strokeLinecap="round"
                              strokeDasharray={ringCircumference}
                              strokeDashoffset={ringDashOffset}
                              style={{ filter: 'drop-shadow(0 0 8px rgba(255,255,255,0.52))' }}
                              className="transition-[stroke-dashoffset] duration-300 motion-reduce:transition-none"
                            />
                          </svg>
                          <span className="absolute inset-0 flex items-center justify-center text-[13.5px] font-light tabular-nums text-[#f3f2ee]">
                            {weeklyPct}%
                          </span>
                        </div>

                        {/* Center: Fraction + Workouts label */}
                        <div className="flex-1 text-center min-w-0">
                          <div className="text-[1.35rem] font-light tabular-nums text-[#f3f2ee] leading-none">
                            {weeklyCompletedCount} / {weeklyTarget}
                          </div>
                          <div className="mt-1.5 text-[11px] text-white/[0.52]">Workouts</div>
                        </div>

                        {/* Right: Monochrome ascending bar-chart + upward trend arrow */}
                        <svg
                          viewBox="0 0 36 34"
                          fill="none"
                          className="w-[34px] h-[34px] text-white/[0.45] shrink-0"
                          aria-hidden="true"
                        >
                          <path
                            d="M5 17L16 9L22 13L31 5"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          <path
                            d="M26 5H31V10"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          <rect x="5" y="25" width="4" height="5" rx="0.8" stroke="currentColor" strokeWidth="1.35" />
                          <rect x="12.5" y="21" width="4" height="9" rx="0.8" stroke="currentColor" strokeWidth="1.35" />
                          <rect x="20" y="17" width="4" height="13" rx="0.8" stroke="currentColor" strokeWidth="1.35" />
                          <rect x="27.5" y="13" width="4" height="17" rx="0.8" stroke="currentColor" strokeWidth="1.35" />
                        </svg>
                      </div>
                    </KineticTile>
                  </div>
                </div>

                {/* Bottom Aligned 4-Column Architectural KPI Dock */}
                <KineticTile
                  tileId="calendar.summary-strip"
                  slotRole="metric"
                  surface="graphite"
                  elevation="workspace"
                  rim="default"
                  contentClassName="py-4 px-4 sm:px-7 grid grid-cols-2 lg:grid-cols-4 gap-4 lg:divide-x divide-white/[0.08]"
                >
                  {[
                    {
                      Icon: Flame,
                      value: `${monthStats.currentWorkoutStreak} Days`,
                      label: 'Current Streak',
                    },
                    {
                      Icon: BarChart3,
                      value: `${monthStats.consistency}%`,
                      label: 'Monthly Adherence',
                    },
                    {
                      Icon: Dumbbell,
                      value: `${formatNumber(monthVolume)} ${state.settings.preferredUnit}`,
                      label: 'Total Volume',
                    },
                    {
                      Icon: Trophy,
                      value: `${monthPRCount} PRs`,
                      label: 'This Month',
                    },
                  ].map(({ Icon, value, label }, idx) => (
                    <div
                      key={label}
                      className={`flex items-center gap-3 sm:gap-3.5 min-w-0 ${idx > 0 ? 'lg:pl-6' : ''}`}
                    >
                      <Icon className="w-[23px] h-[23px] text-[#dcdbd6]/85 stroke-[1.5] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[1.16rem] font-light tabular-nums text-[#f3f2ee] leading-tight truncate">
                          {value}
                        </div>
                        <div className="text-[11px] text-white/[0.48] mt-0.5">{label}</div>
                      </div>
                    </div>
                  ))}
                </KineticTile>
              </>
            )}

            {section === 'overview' && (
              <CalendarOverviewSection
                monthLabel={monthLabel}
                monthStats={monthStats}
                monthVolume={monthVolume}
                monthPRCount={monthPRCount}
                unit={state.settings.preferredUnit}
              />
            )}

            {section === 'streaks' && (
              <CalendarStreaksSection
                monthStats={monthStats}
                recentDays={recent14Days}
              />
            )}

            {section === 'plans' && (
              <CalendarPlansSection
                weeklySchedule={state.weeklySchedule}
                templates={state.templates}
                programs={state.programs}
                onUpdateSchedule={updateWeeklySchedule}
                onActivateProgram={activateProgram}
              />
            )}

            {section === 'settings' && (
              <CalendarSettingsSection
                weekStartsOnMonday={weekStartsOnMonday}
                onToggleWeekStart={setWeekStartsOnMonday}
                weeklyWorkoutTarget={state.settings.weeklyWorkoutTarget || 4}
                onUpdateWeeklyTarget={(t) => updateSettings({ weeklyWorkoutTarget: t })}
                scheduleEnabled={state.weeklySchedule.enabled}
                onToggleScheduleEnabled={(enabled) =>
                  updateWeeklySchedule({ ...state.weeklySchedule, enabled })
                }
              />
            )}
          </div>
        </div>
      </motion.section>
      <style>{`
        .calendar-section-rail {
          min-height: 100%;
          overflow: hidden;
          background: linear-gradient(180deg, #0e0e10 0%, #08080a 42%, #050507 100%);
          box-shadow: 10px 14px 36px rgba(0,0,0,.36);
        }
        .calendar-section-rail-content { padding: 14px 0 20px; }
        .calendar-section-links { gap: 4px; }
        .calendar-section-link {
          min-height: 48px;
          padding: 0 20px;
          border: 0;
          border-radius: 0;
          font-size: 13.5px;
          font-weight: 350;
        }
        .calendar-section-link-active {
          background: linear-gradient(90deg, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0.09) 45%, rgba(255,255,255,0.02) 100%);
        }
        .calendar-section-link-active::after {
          position: absolute;
          top: 50%;
          right: 0;
          transform: translateY(-50%);
          height: 36px;
          width: 3px;
          border-radius: 9999px 0 0 9999px;
          background: #ffffff;
          box-shadow: -2px 0 10px rgba(255,255,255,0.45);
          content: '';
        }
        .calendar-section-icon { width: 18px; height: 18px; opacity: .8; }
        .calendar-section-link-active .calendar-section-icon,
        .calendar-section-link-active span {
          opacity: 1;
          color: #ffffff;
          filter: drop-shadow(0 0 6px rgba(255,255,255,0.35));
        }
        .calendar-section-footer {
          margin: auto 20px 0;
          padding: 8px 0 0;
        }
        @media (max-width: 1279px) {
          .calendar-section-rail {
            border-radius: 12px;
            border: 1px solid rgba(255,255,255,.16);
          }
          .calendar-section-rail-content { padding: 6px; }
          .calendar-section-links {
            flex-direction: row;
            gap: 4px;
            overflow-x: auto;
            -webkit-overflow-scrolling: touch;
            scrollbar-width: none;
          }
          .calendar-section-links::-webkit-scrollbar { display: none; }
          .calendar-section-link {
            min-height: 44px;
            padding: 0 14px;
            border-radius: 8px;
            flex-shrink: 0;
          }
          .calendar-section-link-active { border: 1px solid rgba(255,255,255,.18); }
          .calendar-section-link-active::after { display: none; }
        }
      `}</style>
    </div>
  );
};
