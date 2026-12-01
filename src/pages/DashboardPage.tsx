import React, { useState, useRef } from 'react';
import {
  Play,
  Calendar as CalendarIcon,
  ChevronRight,
  Award,
  Clock,
  ArrowUpRight,
  Activity,
  TrendingUp,
  History,
  Scale,
  Sparkles,
} from 'lucide-react';
import {
  Workout,
  PersonalRecord,
  UserSettings,
  BodyMetric,
  PlannedWorkout,
  CalendarDayRecord,
  WeeklySchedule,
} from '../types/workout';
import { formatDurationHuman, formatDate } from '../utils/formatters';
import { NavTab } from '../components/Navbar';
import { calendarEngine } from '../services/calendarEngine';
import { storageService } from '../services/storageService';
import { Button, Badge, MetricCallout, EmptyState, Modal } from '../components/ui';
import { AtmosphericBackground } from '../components/AtmosphericBackground';
import { ApexMark } from '../components/ApexMark';
import { BodyAnatomy } from '../components/BodyAnatomy';
import { anatomyEngine } from '../services/anatomyEngine';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  AreaChart,
  Area,
} from 'recharts';

interface DashboardPageProps {
  workouts: Workout[];
  prs: PersonalRecord[];
  settings: UserSettings;
  bodyMetrics: BodyMetric[];
  plannedWorkouts: PlannedWorkout[];
  dayRecords: CalendarDayRecord[];
  schedule: WeeklySchedule;
  onNavigate: (tab: NavTab) => void;
  onStartWorkout: () => void;
  onStartWorkoutWithTemplate: (templateId?: string, customName?: string) => void;
  onLoadDemoData: () => void;
  hasActiveWorkout: boolean;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  workouts,
  prs,
  settings,
  bodyMetrics,
  plannedWorkouts,
  dayRecords,
  schedule,
  onNavigate,
  onStartWorkout,
  onStartWorkoutWithTemplate,
  onLoadDemoData,
  hasActiveWorkout,
}) => {
  const unit = settings.preferredUnit || 'kg';
  const [activeTab, setActiveTab] = useState<'activity' | 'volume' | 'recent'>('activity');

  // Planetary orbital acceleration & Easter egg state
  const [isAccelerating, setIsAccelerating] = useState(false);
  const [isApexMode, setIsApexMode] = useState(false);
  const tapCountRef = useRef(0);
  const tapTimerRef = useRef<number | undefined>(undefined);
  const accelTimerRef = useRef<number | undefined>(undefined);
  const apexTimerRef = useRef<number | undefined>(undefined);

  const handleReadoutTap = () => {
    // Accelerate orbits on any tap
    setIsAccelerating(true);
    window.clearTimeout(accelTimerRef.current);
    accelTimerRef.current = window.setTimeout(() => {
      setIsAccelerating(false);
    }, 1400);

    // Subtle single tap haptic
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate?.(15);
    }

    // Count taps toward Easter Egg (5 taps within 3 seconds activates Apex Mode)
    tapCountRef.current += 1;
    window.clearTimeout(tapTimerRef.current);

    if (tapCountRef.current >= 5) {
      tapCountRef.current = 0;
      setIsApexMode(true);
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate?.([40, 60, 40, 80, 40]);
      }
      window.clearTimeout(apexTimerRef.current);
      apexTimerRef.current = window.setTimeout(() => {
        setIsApexMode(false);
      }, 6000);
      return;
    }

    tapTimerRef.current = window.setTimeout(() => {
      tapCountRef.current = 0;
    }, 3000);
  };

  // Workouts sorting
  const sortedWorkouts = [...workouts].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
  const latestWorkout = sortedWorkouts[0] || null;
  const activeCachedWorkout = hasActiveWorkout ? storageService.getActiveWorkout()?.workout : null;
  const targetSessionWorkout = activeCachedWorkout || latestWorkout;
  const latestSessionSets = targetSessionWorkout?.exercises.flatMap(exercise => exercise.sets) || [];
  const latestSessionCompletion = latestSessionSets.length
    ? Math.round((latestSessionSets.filter(set => set.completed).length / latestSessionSets.length) * 100)
    : 0;

  // Date bounds & streaks
  const today = new Date();
  const todayKey = calendarEngine.toDateKey(today);
  const oneWeekAgo = new Date(today);
  oneWeekAgo.setDate(today.getDate() - 7);

  const workoutsThisWeek = workouts.filter(w => new Date(w.date) >= oneWeekAgo).length;
  const totalTimeSeconds = workouts.reduce((acc, w) => acc + (w.duration || 0), 0);
  const totalVolume = workouts.reduce((acc, w) => acc + (w.totalVolume || 0), 0);
  const totalReps = workouts.reduce((acc, w) => acc + (w.totalReps || 0), 0);

  // Calendar stats & today's status
  const calStats = calendarEngine.calculateStatistics(workouts, plannedWorkouts, dayRecords, schedule);
  const todayStatus = calendarEngine.getDayStatus(todayKey, workouts, plannedWorkouts, dayRecords, schedule);

  // Body weight trend metrics
  const sortedMetrics = [...bodyMetrics].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const startingWeight = sortedMetrics[0]?.weight || settings.weight || 0;
  const currentWeight = sortedMetrics[sortedMetrics.length - 1]?.weight || settings.weight || 0;
  const weightChange = currentWeight && startingWeight ? currentWeight - startingWeight : 0;
  const weightsList = sortedMetrics.map(m => m.weight);
  const lowestWeight = weightsList.length > 0 ? Math.min(...weightsList) : currentWeight;
  const highestWeight = weightsList.length > 0 ? Math.max(...weightsList) : currentWeight;

  // Weekly Frequency Chart Data (Last 7 Days)
  const frequencyChartData = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
    const dayWorkouts = workouts.filter(w => w.date === dateStr);
    const dayVolume = dayWorkouts.reduce((acc, w) => acc + (w.totalVolume || 0), 0);

    frequencyChartData.push({
      day: dayName,
      date: dateStr,
      workouts: dayWorkouts.length,
      volume: dayVolume,
    });
  }

  // Volume Progression Chart Data (Recent 8 workouts)
  const volumeChartData = [...workouts]
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(-8)
    .map(w => ({
      date: formatDate(w.date),
      volume: w.totalVolume || 0,
      reps: w.totalReps || 0,
    }));

  // Body Anatomy Diagnostics inspection state
  const [isAnatomyModalOpen, setIsAnatomyModalOpen] = useState(false);
  const latestAnatomy = latestWorkout ? anatomyEngine.calculateWorkoutAnatomy(latestWorkout, settings.weight || 70) : null;

  return (
    <div className="dashboard-shell relative min-h-[calc(100vh-3.5rem)] overflow-hidden">
      {/* Cinematic Orbital Atmospheric Background Layer */}
      <AtmosphericBackground />

      <div className="dashboard-content relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 sm:pb-16 space-y-6 sm:space-y-10">
        {/* ======================================================== */}
        {/* 1A. MOBILE COMMAND CENTER (Viewport < 768px)             */}
        {/* Open atmospheric composition engineered for thumb reach  */}
        {/* ======================================================== */}
        <section className="block md:hidden space-y-5 pt-2 pb-1">
          {/* Mobile System Status Line */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.2em] text-neutral-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span>
                {today.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
              </span>
            </div>
            <Badge variant={hasActiveWorkout ? 'success' : 'default'} dot={hasActiveWorkout}>
              {hasActiveWorkout ? 'Session Live' : 'System Ready'}
            </Badge>
          </div>

          {/* Open Editorial Headline (No boxy wrapper blocking atmospheric horizon) */}
          <div className="space-y-2 pt-1">
            <h1
              className="text-[36px] leading-[0.98] tracking-[-0.035em] font-normal text-[#f4f3ef]"
              style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
            >
              Welcome back,<br />
              <span className="italic text-neutral-300">{settings.name || 'Athlete'}.</span>
            </h1>
            <p className="text-[13px] text-neutral-400 leading-relaxed max-w-[30ch]">
              {hasActiveWorkout
                ? 'Session active. Keep the tempo tight and finish your working sets.'
                : 'Train with intent. Every completed set sharpens your baseline.'}
            </p>
          </div>

          {/* Interactive Performance Instrument Dock (Translucent over horizon) */}
          <div className="mobile-instrument-dock rounded-2xl border border-white/[0.11] bg-[#0b0c0f]/70 backdrop-blur-md p-4 flex items-center gap-4 shadow-[0_18px_42px_rgba(0,0,0,0.45)]">
            <div className="shrink-0 flex flex-col items-center">
              <ApexMark
                size="md"
                progress={latestSessionCompletion}
                progressLabel="LAST SESSION"
                adherence={calStats.consistency}
                streak={calStats.currentConsistencyStreak}
                prCount={prs.length}
                sessionsCount={workouts.length}
                hasActiveWorkout={hasActiveWorkout}
              />
            </div>

            <div className="min-w-0 flex-1 space-y-2.5 border-l border-white/[0.08] pl-4">
              <div>
                <div className="text-[9px] font-mono uppercase tracking-[0.18em] text-neutral-500">
                  Today&apos;s Focus
                </div>
                <div className="text-sm font-medium text-white truncate mt-0.5">
                  {hasActiveWorkout
                    ? activeCachedWorkout?.name || 'Live Session'
                    : todayStatus.plannedWorkout?.workoutName ||
                    todayStatus.scheduledTemplateName ||
                    (todayStatus.isScheduledRest
                      ? 'Scheduled Rest Day'
                      : todayStatus.isScheduledRecovery
                        ? 'Active Recovery'
                        : 'Open Training Window')}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1 border-t border-white/[0.06] font-mono">
                <div>
                  <div className="text-[9px] uppercase text-neutral-500">Adherence</div>
                  <div className="text-xs font-semibold text-white tabular-nums mt-0.5">
                    {calStats.consistency}%
                  </div>
                </div>
                <div>
                  <div className="text-[9px] uppercase text-neutral-500">Streak</div>
                  <div className="text-xs font-semibold text-emerald-400 tabular-nums mt-0.5">
                    {calStats.currentConsistencyStreak}d
                  </div>
                </div>
              </div>

              <div className="text-[9px] font-mono text-neutral-500 tracking-wide">
                Tap dial to cycle telemetry →
              </div>
            </div>
          </div>

          {/* Deliberate Thumb-Zone Actions */}
          <div className="space-y-2.5">
            <Button
              variant="primary"
              size="lg"
              className="w-full justify-center min-h-[52px] rounded-2xl text-[15px] font-semibold shadow-[0_10px_28px_rgba(255,255,255,0.12)]"
              icon={<Play className="w-4 h-4 fill-black text-black" />}
              onClick={onStartWorkout}
            >
              {hasActiveWorkout
                ? 'Resume Active Session'
                : todayStatus.plannedWorkout || todayStatus.scheduledTemplateName
                  ? `Start ${todayStatus.plannedWorkout?.workoutName || todayStatus.scheduledTemplateName}`
                  : 'Start Workout'}
            </Button>

            <div className="grid grid-cols-2 gap-2.5">
              <Button
                variant="secondary"
                size="md"
                className="justify-center min-h-[46px] rounded-xl text-xs font-mono bg-[#111216]/85 border-white/[0.1]"
                icon={<CalendarIcon className="w-3.5 h-3.5 text-neutral-400" />}
                onClick={() => onNavigate('calendar')}
              >
                Calendar
              </Button>

              <Button
                variant="secondary"
                size="md"
                className="justify-center min-h-[46px] rounded-xl text-xs font-mono bg-[#111216]/85 border-white/[0.1]"
                icon={<Activity className="w-3.5 h-3.5 text-emerald-400" />}
                onClick={() => setIsAnatomyModalOpen(true)}
              >
                Anatomy
              </Button>
            </div>
          </div>
        </section>

        {/* ======================================================== */}
        {/* 1B. DESKTOP HERO & COMMAND CENTER (min-width: 769px)     */}
        {/* Preserves the existing desktop composition exactly       */}
        {/* ======================================================== */}
        <section className="hidden md:flex dashboard-hero">
          <div className="hero-copy">
            <div className="flex items-center gap-2 hero-kicker">
              <span className="hero-status-mark" aria-hidden="true" />
              <span className="text-[10px] font-mono uppercase tracking-[0.24em] text-neutral-300">Performance / Command Center</span>
              <span className="text-neutral-600">/</span>
              <Badge variant={hasActiveWorkout ? 'success' : 'default'} dot={hasActiveWorkout}>
                {hasActiveWorkout ? 'Session Live' : 'System Ready'}
              </Badge>
            </div>
            <p className="hero-eyebrow">Today is built one session at a time.</p>
            <h1 className="hero-title">
              Welcome back,<br />
              <span>{settings.name || 'Athlete'}.</span>
            </h1>
            <p className="hero-description">
              {hasActiveWorkout
                ? 'Your session is in motion. Pick up where you left off and keep the work precise.'
                : 'Train with intent. Track the work. Build a stronger baseline, one session at a time.'}
            </p>
            <div className="flex flex-wrap items-center gap-3 hero-actions">
              <Button
                variant="primary"
                size="lg"
                icon={<Play className="w-3.5 h-3.5 fill-black" />}
                onClick={onStartWorkout}
              >
                {hasActiveWorkout ? 'Resume Workout' : 'Start Workout'}
              </Button>
              <Button
                variant="secondary"
                size="lg"
                icon={<CalendarIcon className="w-3.5 h-3.5 text-neutral-400" />}
                onClick={() => onNavigate('calendar')}
              >
                Calendar
              </Button>
              <Button
                variant="secondary"
                size="lg"
                icon={<Activity className="w-3.5 h-3.5 text-emerald-400" />}
                onClick={() => setIsAnatomyModalOpen(true)}
              >
                Anatomy Diagnostics
              </Button>
              {workouts.length === 0 && (
                <Button
                  variant="ghost"
                  size="lg"
                  onClick={onLoadDemoData}
                >
                  Demo Data
                </Button>
              )}
            </div>
          </div>

          {/* Desktop Signature ApexMark Instrument */}
          <div className="absolute right-0 top-1/2 -translate-y-1/2 pr-4 lg:pr-8 pointer-events-auto">
            <ApexMark
              size="lg"
              progress={latestSessionCompletion}
              progressLabel="LAST SESSION"
              adherence={calStats.consistency}
              streak={calStats.currentConsistencyStreak}
              prCount={prs.length}
              sessionsCount={workouts.length}
              hasActiveWorkout={hasActiveWorkout}
            />
          </div>

          <div className="hero-index"><span>01</span><span className="hero-index-line" /><span>PERFORMANCE OVERVIEW</span></div>
        </section>

        {/* Today's Scheduled Routine Banner (Desktop only — already inside mobile dock) */}
        {(todayStatus.plannedWorkout || todayStatus.scheduledTemplateName || todayStatus.isScheduledRest || todayStatus.isScheduledRecovery) && (
          <div className="training-plan-strip hidden md:flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-neutral-900 border border-neutral-800 flex items-center justify-center text-neutral-400 shrink-0">
                <Clock className="w-4 h-4" />
              </div>
              <div className="truncate">
                <div className="text-[10px] font-mono uppercase tracking-widest text-neutral-500">
                  Today&apos;s Training Plan
                </div>
                <div className="text-xs sm:text-sm font-medium text-white truncate">
                  {todayStatus.plannedWorkout?.workoutName ||
                    todayStatus.scheduledTemplateName ||
                    (todayStatus.isScheduledRest ? 'Scheduled Rest Day' : 'Active Recovery Day')}
                </div>
              </div>
            </div>

            {!todayStatus.workout && (todayStatus.plannedWorkout || todayStatus.scheduledTemplateName) && (
              <Button
                variant="secondary"
                size="xs"
                icon={<Play className="w-3 h-3 fill-current" />}
                onClick={() =>
                  onStartWorkoutWithTemplate(
                    todayStatus.plannedWorkout?.templateId,
                    todayStatus.plannedWorkout?.workoutName || todayStatus.scheduledTemplateName
                  )
                }
              >
                Start
              </Button>
            )}
          </div>
        )}

        {/* 4 Essential Macro Metrics (Clean 4-column row, zero overflow) */}
        <div className="metric-ribbon grid grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCallout
            label="Volume (7d)"
            value={totalVolume > 0 ? totalVolume.toLocaleString() : '0'}
            unit={unit}
            subtext="Weekly load lifted"
          />
          <MetricCallout
            label="Adherence"
            value={`${calStats.consistency}%`}
            subtext={`${calStats.completed} of ${calStats.planned} planned`}
          />
          <MetricCallout
            label="Streak"
            value={calStats.currentConsistencyStreak}
            unit="Days"
            subtext="Consistent sessions"
          />
          <MetricCallout
            label="This Week"
            value={workoutsThisWeek}
            unit="Sessions"
            subtext="Completed workouts"
          />
        </div>

        {/* ======================================================== */}
        {/* 2. PROGRESSIVE DISCLOSURE: TRENDS, SESSIONS & METRICS */}
        {/* ======================================================== */}
        <section className="dashboard-workspace grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Columns: Segmented Workspace */}
          <div className="lg:col-span-2 space-y-4">
            {/* View Switcher Tabs */}
            <div className="chart-tab-row flex items-center justify-between border-b border-neutral-900 pb-2">
              <div className="chart-tabs flex items-center gap-1 bg-[#121215] p-1 rounded-lg border border-neutral-800" role="tablist" aria-label="Performance views">
                <button
                  role="tab"
                  aria-selected={activeTab === 'activity'}
                  onClick={() => setActiveTab('activity')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${activeTab === 'activity'
                    ? 'bg-neutral-100 text-neutral-900 font-semibold shadow-sm'
                    : 'text-neutral-400 hover:text-white'
                    }`}
                >
                  <Activity className="w-3.5 h-3.5" />
                  <span>7-Day Density</span>
                </button>
                <button
                  role="tab"
                  aria-selected={activeTab === 'volume'}
                  onClick={() => setActiveTab('volume')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${activeTab === 'volume'
                    ? 'bg-neutral-100 text-neutral-900 font-semibold shadow-sm'
                    : 'text-neutral-400 hover:text-white'
                    }`}
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>Load Trajectory</span>
                </button>
                <button
                  role="tab"
                  aria-selected={activeTab === 'recent'}
                  onClick={() => setActiveTab('recent')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${activeTab === 'recent'
                    ? 'bg-neutral-100 text-neutral-900 font-semibold shadow-sm'
                    : 'text-neutral-400 hover:text-white'
                    }`}
                >
                  <History className="w-3.5 h-3.5" />
                  <span>Recent Log</span>
                </button>
              </div>

              <button
                onClick={() => onNavigate('analytics')}
                className="text-xs text-neutral-500 hover:text-neutral-300 font-mono flex items-center gap-1 transition-colors"
              >
                <span>Full Stats</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Tab 1: 7-Day Density Chart */}
            {activeTab === 'activity' && (
              <div className="p-5 rounded-xl border border-neutral-800/80 bg-[#0c0c0e] space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-white">Daily Training Frequency</h3>
                    <p className="text-[11px] text-neutral-500 font-mono">Sessions logged across the past 7 days</p>
                  </div>
                  <Badge variant="outline">Live Telemetry</Badge>
                </div>

                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={frequencyChartData}>
                      <XAxis dataKey="day" stroke="#52525b" fontSize={11} tickLine={false} axisLine={false} />
                      <YAxis stroke="#52525b" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#000000',
                          borderColor: '#27272a',
                          borderRadius: '8px',
                          color: '#ffffff',
                          fontSize: '11px',
                          boxShadow: '0 8px 30px rgba(0,0,0,0.8)',
                        }}
                        cursor={{ fill: 'rgba(255, 255, 255, 0.04)' }}
                      />
                      <Bar dataKey="workouts" fill="#ffffff" radius={[3, 3, 0, 0]} name="Workouts" maxBarSize={32} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* Tab 2: Volume Progression Area Chart */}
            {activeTab === 'volume' && (
              <div className="p-5 rounded-xl border border-neutral-800/80 bg-[#0c0c0e] space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-white">Load Progression</h3>
                    <p className="text-[11px] text-neutral-500 font-mono">Total volume ({unit}) per recorded workout</p>
                  </div>
                  <Badge variant="outline">{unit.toUpperCase()}</Badge>
                </div>

                {volumeChartData.length > 0 ? (
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={volumeChartData}>
                        <defs>
                          <linearGradient id="monoVolumeGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#ffffff" stopOpacity={0.12} />
                            <stop offset="95%" stopColor="#ffffff" stopOpacity={0.0} />
                          </linearGradient>
                        </defs>
                        <XAxis dataKey="date" stroke="#52525b" fontSize={11} tickLine={false} axisLine={false} />
                        <YAxis stroke="#52525b" fontSize={11} tickLine={false} axisLine={false} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#000000',
                            borderColor: '#27272a',
                            borderRadius: '8px',
                            color: '#ffffff',
                            fontSize: '11px',
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="volume"
                          stroke="#ffffff"
                          strokeWidth={1.5}
                          fill="url(#monoVolumeGrad)"
                          name={`Volume (${unit})`}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="h-56 flex items-center justify-center text-xs text-neutral-500 font-mono">
                    Record workouts to visualize cumulative load trajectory.
                  </div>
                )}
              </div>
            )}

            {/* Tab 3: Recent Workout Detail */}
            {activeTab === 'recent' && (
              <div className="p-5 rounded-xl border border-neutral-800/80 bg-[#0c0c0e] space-y-4">
                {latestWorkout ? (
                  <>
                    <div className="flex items-center justify-between pb-3 border-b border-neutral-850">
                      <div>
                        <h3 className="text-base font-semibold text-white">{latestWorkout.name}</h3>
                        <p className="text-xs text-neutral-400 font-mono mt-0.5">
                          {formatDate(latestWorkout.date)} • {Math.round((latestWorkout.duration || 0) / 60)} min
                        </p>
                      </div>
                      <button
                        onClick={() => onNavigate('history')}
                        className="text-xs text-neutral-400 hover:text-white font-mono flex items-center gap-1 transition-colors"
                      >
                        <span>History</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="p-3 rounded-lg bg-[#121215] border border-neutral-850">
                        <div className="text-[10px] font-mono text-neutral-500 uppercase">Exercises</div>
                        <div className="text-sm font-mono font-semibold text-white mt-0.5">
                          {latestWorkout.exercises.length}
                        </div>
                      </div>
                      <div className="p-3 rounded-lg bg-[#121215] border border-neutral-850">
                        <div className="text-[10px] font-mono text-neutral-500 uppercase">Sets Done</div>
                        <div className="text-sm font-mono font-semibold text-white mt-0.5">
                          {latestWorkout.totalSets}
                        </div>
                      </div>
                      <div className="p-3 rounded-lg bg-[#121215] border border-neutral-850">
                        <div className="text-[10px] font-mono text-neutral-500 uppercase">Volume</div>
                        <div className="text-sm font-mono font-semibold text-white mt-0.5">
                          {(latestWorkout.totalVolume || 0).toLocaleString()} {unit}
                        </div>
                      </div>
                      <div className="p-3 rounded-lg bg-[#121215] border border-neutral-850">
                        <div className="text-[10px] font-mono text-neutral-500 uppercase">RPE Rating</div>
                        <div className="text-sm font-mono font-semibold text-white mt-0.5">
                          {latestWorkout.rpe ? `${latestWorkout.rpe}/10` : '—'}
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-8 text-xs text-neutral-500 font-mono">
                    No sessions logged yet. Complete a workout to review recent telemetry.
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right 1 Column: Personal Records & Body Metrics */}
          <div className="space-y-4">
            {/* PR Hall of Fame Card */}
            <div className="p-5 rounded-xl border border-neutral-800/80 bg-[#0c0c0e] space-y-3.5">
              <div className="flex items-center justify-between pb-2 border-b border-neutral-850">
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-neutral-400" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-200">
                    Peak Achievements
                  </h3>
                </div>
                <button
                  onClick={() => onNavigate('prs')}
                  className="text-[11px] text-neutral-500 hover:text-white font-mono transition-colors"
                >
                  All PRs →
                </button>
              </div>

              <div className="space-y-2">
                {prs.length > 0 ? (
                  prs.slice(0, 3).map(pr => (
                    <div
                      key={pr.id}
                      className="flex items-center justify-between p-2.5 rounded-lg border border-neutral-850 bg-[#121215]"
                    >
                      <div className="truncate mr-2">
                        <div className="text-xs font-medium text-neutral-200 truncate">{pr.exerciseName}</div>
                        <div className="text-[10px] font-mono text-neutral-500">
                          {pr.type === 'weight'
                            ? 'Weight PR'
                            : pr.type === 'reps'
                              ? 'Rep PR'
                              : pr.type === 'duration'
                                ? 'Hold PR'
                                : 'Volume PR'}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-xs font-mono font-bold text-white">
                          {pr.value} {pr.unit}
                        </div>
                        <div className="text-[9px] font-mono text-neutral-500">{formatDate(pr.date)}</div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-4 text-xs text-neutral-500 font-mono">
                    No records established yet.
                  </div>
                )}
              </div>
            </div>

            {/* Body Composition Summary Card */}
            <div className="p-5 rounded-xl border border-neutral-800/80 bg-[#0c0c0e] space-y-3.5">
              <div className="flex items-center justify-between pb-2 border-b border-neutral-850">
                <div className="flex items-center gap-2">
                  <Scale className="w-4 h-4 text-neutral-400" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-200">
                    Body Weight
                  </h3>
                </div>
                <button
                  onClick={() => onNavigate('metrics')}
                  className="text-[11px] text-neutral-500 hover:text-white font-mono transition-colors"
                >
                  Log →
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center font-mono">
                <div className="p-2.5 rounded-lg bg-[#121215] border border-neutral-850">
                  <div className="text-[9px] text-neutral-500 uppercase">Starting</div>
                  <div className="text-xs font-semibold text-neutral-300 mt-0.5">
                    {startingWeight > 0 ? `${startingWeight}` : '—'}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#121215] border border-neutral-850">
                  <div className="text-[9px] text-neutral-500 uppercase">Current</div>
                  <div className="text-xs font-bold text-white mt-0.5">
                    {currentWeight > 0 ? `${currentWeight}` : '—'}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#121215] border border-neutral-850">
                  <div className="text-[9px] text-neutral-500 uppercase">Delta</div>
                  <div className="text-xs font-semibold text-neutral-200 mt-0.5">
                    {weightChange >= 0 ? `+${weightChange.toFixed(1)}` : weightChange.toFixed(1)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Body Anatomy Diagnostics Modal */}
      <Modal
        isOpen={isAnatomyModalOpen}
        onClose={() => setIsAnatomyModalOpen(false)}
        title="Body Anatomy Diagnostics"
        description={
          latestWorkout
            ? `Latest session: ${latestWorkout.name} • ${formatDate(latestWorkout.date)}`
            : 'Interactive muscular activation map & biomechanical recruitment'
        }
        maxWidth="2xl"
      >
        <div className="pt-1">
          {latestAnatomy ? (
            <BodyAnatomy
              activationMap={latestAnatomy.activationMap}
              summary={latestAnatomy}
              mode="interactive"
            />
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-neutral-400 font-mono">
                Complete a workout session to populate live muscular load distribution. Tap any muscle region below to explore:
              </p>
              <BodyAnatomy mode="interactive" />
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};
