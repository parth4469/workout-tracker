import React, { useEffect, useMemo, useState } from 'react';
import { Award, Flame, Scale, TrendingUp } from 'lucide-react';
import { KineticTile, SectionStage } from '../../components/kinetic';
import { ArrowUpRightThin } from '../../components/FeatureIcons';
import { useKineticStore } from '../../store';
import { useKineticRouter } from '../../router/KineticRouter';
import {
  compareWorkoutPeriods,
  getExerciseProgressionSeries,
  getMuscleGroupVolumeDistribution,
} from '../../domain/engines/analyticsEngine';
import { calculateCalendarStatistics } from '../../domain/engines/calendarEngine';
import {
  calculateWorkoutCalories,
  resolveAthleteBiometrics,
} from '../../domain/engines/calorieEngine';
import {
  getLastExercisePerformances,
  getOverloadSuggestion,
} from '../../domain/engines/overloadEngine';
import { calculateNormalizedWorkoutVolume, convertWeight, roundTo } from '../../domain/calculations/unitsAndMetrics';
import { MuscleGroup, PersonalRecordType } from '../../domain/models/workout';
import {
  addDaysToDateKey,
  formatDate,
  formatNumber,
  getTodayDateString,
  parseLocalDateKey,
} from '../../utils/formatters';
import { TrajectoryAreaChart, TrajectoryPoint } from './TrajectoryAreaChart';

type TimeframeOption = '7D' | '30D' | '90D' | 'ALL';
type TrajectoryMode = 'volume' | 'strength' | 'calories';
type MuscleShareMode = 'volume' | 'calories';
type PRFilter = 'all' | 'weight' | 'estimated_1rm' | 'volume' | 'reps' | 'endurance';

const TIMEFRAMES: ReadonlyArray<{ id: TimeframeOption; days: number | null }> = [
  { id: '7D', days: 7 },
  { id: '30D', days: 30 },
  { id: '90D', days: 90 },
  { id: 'ALL', days: null },
];

const PR_FILTER_CHIPS: ReadonlyArray<{ id: PRFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'weight', label: 'Max Weight' },
  { id: 'estimated_1rm', label: 'Est. 1RM' },
  { id: 'volume', label: 'Volume' },
  { id: 'reps', label: 'Reps' },
  { id: 'endurance', label: 'Endurance' },
];

function shortMonthDay(dateKey: string): string {
  const dt = parseLocalDateKey(dateKey);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatPRLabel(type: PersonalRecordType): string {
  switch (type) {
    case 'estimated_1rm':
      return 'Est. 1RM';
    case 'total_reps':
      return 'Total Reps';
    case 'weight':
      return 'Max Weight';
    case 'volume':
      return 'Set Volume';
    case 'duration':
      return 'Best Hold';
    case 'distance':
      return 'Best Distance';
    case 'reps':
    default:
      return 'Max Reps';
  }
}

export const ProgressPage: React.FC = () => {
  const { state, updateProfileAndSyncWeight } = useKineticStore();
  const { navigate } = useKineticRouter();

  const [timeframe, setTimeframe] = useState<TimeframeOption>('30D');
  const [chartMode, setChartMode] = useState<TrajectoryMode>('volume');
  const [selectedExerciseId, setSelectedExerciseId] = useState<string>('');
  const [muscleMode, setMuscleMode] = useState<MuscleShareMode>('volume');
  const [prFilter, setPrFilter] = useState<PRFilter>('all');

  const unit = state.settings.preferredUnit || 'kg';
  const today = getTodayDateString();
  const biometrics = useMemo(
    () => resolveAthleteBiometrics(state.settings, state.bodyMetrics),
    [state.settings, state.bodyMetrics]
  );

  // Quick-log weight input state
  const currentWeightDisplay = useMemo(
    () => convertWeight(biometrics.weightKg, 'kg', unit, 1),
    [biometrics.weightKg, unit]
  );
  const [weightInput, setWeightInput] = useState<string>(() => String(currentWeightDisplay));
  const [weightFeedback, setWeightFeedback] = useState<string | null>(null);

  useEffect(() => {
    setWeightInput(String(currentWeightDisplay));
  }, [currentWeightDisplay]);

  const windowDays = TIMEFRAMES.find((t) => t.id === timeframe)?.days ?? null;
  const windowStart = useMemo(
    () => (windowDays !== null ? addDaysToDateKey(today, -(windowDays - 1)) : null),
    [today, windowDays]
  );

  const validWorkouts = useMemo(
    () =>
      (state.workouts || [])
        .filter((w) => w && w.status !== 'cancelled')
        .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)),
    [state.workouts]
  );

  const filteredWorkouts = useMemo(() => {
    if (!windowStart) return validWorkouts;
    return validWorkouts.filter((w) => w.date >= windowStart && w.date <= today);
  }, [validWorkouts, windowStart, today]);

  // Period comparison for delta pill
  const periodComparison = useMemo(() => {
    if (!windowDays || !windowStart) return null;
    const prevEnd = addDaysToDateKey(windowStart, -1);
    const prevStart = addDaysToDateKey(prevEnd, -(windowDays - 1));
    return compareWorkoutPeriods(validWorkouts, windowStart, today, prevStart, prevEnd, unit);
  }, [validWorkouts, windowDays, windowStart, today, unit]);

  // Biometric calorie breakdowns for workouts in window
  const workoutBreakdowns = useMemo(
    () =>
      filteredWorkouts.map((w) =>
        calculateWorkoutCalories(w, state.exercises, state.settings, state.bodyMetrics)
      ),
    [filteredWorkouts, state.exercises, state.settings, state.bodyMetrics]
  );

  const totalVolume = useMemo(
    () =>
      roundTo(
        filteredWorkouts.reduce((sum, w) => sum + calculateNormalizedWorkoutVolume(w, unit), 0),
        0
      ),
    [filteredWorkouts, unit]
  );

  const energyStats = useMemo(() => {
    const totalKcal =
      workoutBreakdowns.reduce((sum, b) => sum + Math.round(b.totalCalories * 10), 0) / 10;
    const totalReps = workoutBreakdowns.reduce((sum, b) => sum + b.totalReps, 0);
    const avgPerSession =
      workoutBreakdowns.length > 0 ? roundTo(totalKcal / workoutBreakdowns.length, 1) : 0;
    const avgPerRep = totalReps > 0 ? roundTo(totalKcal / totalReps, 2) : null;
    return { totalKcal, avgPerSession, avgPerRep };
  }, [workoutBreakdowns]);

  const calendarStats = useMemo(
    () =>
      calculateCalendarStatistics(
        validWorkouts,
        state.plannedWorkouts,
        state.dayRecords,
        state.weeklySchedule,
        windowStart ?? undefined,
        today,
        today
      ),
    [
      validWorkouts,
      state.plannedWorkouts,
      state.dayRecords,
      state.weeklySchedule,
      windowStart,
      today,
    ]
  );

  const prsInWindow = useMemo(() => {
    if (!windowStart) return state.personalRecords;
    return state.personalRecords.filter((pr) => pr.date >= windowStart && pr.date <= today);
  }, [state.personalRecords, windowStart, today]);

  // Logged exercises list sorted by recency & frequency for Strength 1RM picker & Overload signals
  const loggedExercises = useMemo(() => {
    const stats = new Map<string, { id: string; name: string; count: number; lastDate: string }>();
    for (const w of validWorkouts) {
      for (const ex of w.exercises || []) {
        if (!ex.sets?.some((s) => s.completed)) continue;
        const prev = stats.get(ex.exerciseId);
        if (!prev) {
          stats.set(ex.exerciseId, {
            id: ex.exerciseId,
            name: ex.exerciseName,
            count: 1,
            lastDate: w.date,
          });
        } else {
          prev.count += 1;
          if (w.date > prev.lastDate) prev.lastDate = w.date;
        }
      }
    }
    return Array.from(stats.values()).sort(
      (a, b) => b.lastDate.localeCompare(a.lastDate) || b.count - a.count
    );
  }, [validWorkouts]);

  const activeStrengthExerciseId =
    selectedExerciseId && loggedExercises.some((e) => e.id === selectedExerciseId)
      ? selectedExerciseId
      : loggedExercises[0]?.id || '';

  // Chart series builder
  const chartSeries = useMemo<{
    points: TrajectoryPoint[];
    unitLabel: string;
    decimals: number;
  }>(() => {
    if (chartMode === 'strength') {
      if (!activeStrengthExerciseId) {
        return { points: [], unitLabel: unit, decimals: 1 };
      }
      const series = getExerciseProgressionSeries(
        activeStrengthExerciseId,
        filteredWorkouts,
        unit
      );
      return {
        unitLabel: unit,
        decimals: 1,
        points: series
          .filter((pt) => pt.estimated1RM !== null || pt.maxWeight > 0)
          .map((pt) => ({
            id: pt.workoutId,
            date: pt.date,
            label: shortMonthDay(pt.date),
            value: pt.estimated1RM ?? pt.maxWeight,
            sublabel: `${pt.maxWeight} ${unit} × ${pt.maxReps} reps`,
          })),
      };
    }

    if (chartMode === 'calories') {
      if (windowDays && windowDays <= 30) {
        // Daily calendar trajectory for crisp 7D/30D cadence view
        const byDate = new Map<string, { kcal: number; sessions: string[] }>();
        for (const b of workoutBreakdowns) {
          const cur = byDate.get(b.date) || { kcal: 0, sessions: [] };
          cur.kcal = Math.round((cur.kcal + b.totalCalories) * 10) / 10;
          cur.sessions.push(b.workoutName);
          byDate.set(b.date, cur);
        }
        const pts: TrajectoryPoint[] = [];
        for (let i = 0; i < windowDays; i++) {
          const dKey = addDaysToDateKey(windowStart!, i);
          const hit = byDate.get(dKey);
          pts.push({
            id: dKey,
            date: dKey,
            label: shortMonthDay(dKey),
            value: hit?.kcal ?? 0,
            sublabel: hit ? hit.sessions.join(' · ') : 'Rest / Unlogged',
          });
        }
        return { points: pts, unitLabel: 'kcal', decimals: 1 };
      }

      return {
        unitLabel: 'kcal',
        decimals: 1,
        points: workoutBreakdowns.map((b) => ({
          id: b.workoutId,
          date: b.date,
          label: shortMonthDay(b.date),
          value: b.totalCalories,
          sublabel: b.workoutName,
        })),
      };
    }

    // Volume Trend
    if (windowDays && windowDays <= 30) {
      const byDate = new Map<string, { vol: number; sessions: string[] }>();
      for (const w of filteredWorkouts) {
        const cur = byDate.get(w.date) || { vol: 0, sessions: [] };
        cur.vol = roundTo(cur.vol + calculateNormalizedWorkoutVolume(w, unit), 1);
        cur.sessions.push(w.name);
        byDate.set(w.date, cur);
      }
      const pts: TrajectoryPoint[] = [];
      for (let i = 0; i < windowDays; i++) {
        const dKey = addDaysToDateKey(windowStart!, i);
        const hit = byDate.get(dKey);
        pts.push({
          id: dKey,
          date: dKey,
          label: shortMonthDay(dKey),
          value: hit?.vol ?? 0,
          sublabel: hit ? hit.sessions.join(' · ') : 'Rest / Unlogged',
        });
      }
      return { points: pts, unitLabel: unit, decimals: 0 };
    }

    return {
      unitLabel: unit,
      decimals: 0,
      points: filteredWorkouts.map((w) => ({
        id: w.id,
        date: w.date,
        label: shortMonthDay(w.date),
        value: calculateNormalizedWorkoutVolume(w, unit),
        sublabel: w.name,
      })),
    };
  }, [
    chartMode,
    activeStrengthExerciseId,
    filteredWorkouts,
    workoutBreakdowns,
    windowDays,
    windowStart,
    unit,
  ]);

  // Muscle Share (Volume vs Calories)
  const muscleVolumeShare = useMemo(
    () => getMuscleGroupVolumeDistribution(filteredWorkouts, unit),
    [filteredWorkouts, unit]
  );

  const muscleCalorieShare = useMemo(() => {
    const map = new Map<MuscleGroup, number[]>();
    for (const b of workoutBreakdowns) {
      for (const item of b.byMuscleGroup) {
        const list = map.get(item.muscleGroup) || [];
        list.push(item.calories);
        map.set(item.muscleGroup, list);
      }
    }
    const entries = Array.from(map.entries()).map(([muscleGroup, cals]) => ({
      muscleGroup,
      calories: cals.reduce((s, c) => s + Math.round(c * 10), 0) / 10,
    }));
    const grandTotal = entries.reduce((s, e) => s + Math.round(e.calories * 10), 0) / 10;
    return entries
      .map((e) => ({
        ...e,
        sharePercent: grandTotal > 0 ? Math.round((e.calories / grandTotal) * 100) : 0,
      }))
      .sort((a, b) => b.calories - a.calories);
  }, [workoutBreakdowns]);

  // Progressive Overload Signals across top recent exercises
  const overloadSignals = useMemo(() => {
    return loggedExercises.slice(0, 5).map((item) => {
      const suggestion = getOverloadSuggestion(item.id, validWorkouts, unit);
      const last = getLastExercisePerformances(item.id, validWorkouts, unit, 1)[0] || null;
      return {
        ...item,
        suggestion,
        last,
      };
    });
  }, [loggedExercises, validWorkouts, unit]);

  // Filtered Personal Records Ledger
  const filteredPRs = useMemo(() => {
    return state.personalRecords
      .filter((pr) => {
        if (prFilter === 'all') return true;
        if (prFilter === 'reps') return pr.type === 'reps' || pr.type === 'total_reps';
        if (prFilter === 'endurance') return pr.type === 'duration' || pr.type === 'distance';
        return pr.type === prFilter;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [state.personalRecords, prFilter]);

  // Body Weight Trajectory (chronological)
  const sortedBodyMetrics = useMemo(
    () =>
      [...(state.bodyMetrics || [])]
        .filter((m) => m && typeof m.weight === 'number' && m.weight > 0)
        .sort(
          (a, b) =>
            a.date.localeCompare(b.date) ||
            (a.createdAt || '').localeCompare(b.createdAt || '')
        ),
    [state.bodyMetrics]
  );

  const weightSparkline = useMemo(() => {
    if (sortedBodyMetrics.length === 0) return null;
    const pts = sortedBodyMetrics.slice(-12).map((m, idx) => ({
      id: m.id || String(idx),
      date: m.date,
      weight: convertWeight(m.weight, m.unit || unit, unit, 1),
    }));
    const W = 280;
    const H = 68;
    const padX = 8;
    const padY = 10;
    const vals = pts.map((p) => p.weight);
    const minW = Math.min(...vals);
    const maxW = Math.max(...vals);
    const span = Math.max(1, maxW - minW);

    const coords = pts.map((p, i) => ({
      ...p,
      x: pts.length === 1 ? W / 2 : padX + (i / (pts.length - 1)) * (W - padX * 2),
      y: padY + (1 - (p.weight - minW) / span) * (H - padY * 2),
    }));

    const lineD = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');
    const areaD =
      coords.length > 1
        ? `${lineD} L ${coords[coords.length - 1].x.toFixed(1)} ${H} L ${coords[0].x.toFixed(1)} ${H} Z`
        : '';

    return { W, H, coords, lineD, areaD, pts };
  }, [sortedBodyMetrics, unit]);

  const handleQuickLogWeight = (e: React.FormEvent) => {
    e.preventDefault();
    setWeightFeedback(null);
    const num = Number(weightInput);
    const minW = unit === 'kg' ? 30 : 66;
    const maxW = unit === 'kg' ? 250 : 550;
    if (!Number.isFinite(num) || num < minW || num > maxW) {
      setWeightFeedback(`Enter ${minW}–${maxW} ${unit}`);
      return;
    }
    const rounded = Math.round(num * 10) / 10;
    updateProfileAndSyncWeight({ weight: rounded, preferredUnit: unit });
    setWeightFeedback(`Saved ${rounded} ${unit}`);
    window.setTimeout(() => setWeightFeedback(null), 2400);
  };

  const timeframeControl = (
    <div
      className="inline-flex max-w-full overflow-x-auto kinetic-scroll rounded-full bg-[#09090a]/90 p-[3px] border border-white/[0.13] shadow-[inset_0_1px_2px_rgba(0,0,0,0.85)]"
      role="group"
      aria-label="Analytics timeframe"
    >
      {TIMEFRAMES.map(({ id }) => {
        const active = timeframe === id;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={active}
            onClick={() => setTimeframe(id)}
            className={`px-3.5 py-1.5 rounded-full text-[11.5px] tracking-[0.04em] transition-all min-h-[40px] sm:min-h-[32px] shrink-0 ${
              active
                ? 'bg-gradient-to-b from-white/[0.22] to-white/[0.10] text-white font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]'
                : 'text-white/[0.5] hover:text-white/[0.86]'
            }`}
          >
            {id}
          </button>
        );
      })}
    </div>
  );

  return (
    <SectionStage
      stageId="stage.analytics"
      eyebrow="TELEMETRY / ANALYTICS 04"
      title="Measured Progress."
      subtitle="Training volume curves, calorie expenditure, overload signals and personal records."
      actionSlot={timeframeControl}
    >
      <div className="space-y-4">
        {/* 1. Executive Improvement KPI Strip (4 Equal Monochrome Cards) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          <KineticTile
            tileId="analytics.kpi-volume"
            slotRole="metric"
            surface="graphite"
            elevation="workspace"
            rim="default"
            entranceIndex={0}
            contentClassName="p-4 sm:p-5 flex flex-col justify-between gap-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] uppercase tracking-[0.22em] text-white/[0.5]">
                TOTAL VOLUME
              </span>
              {periodComparison && periodComparison.previousVolume > 0 && (
                <span className="rounded-full border border-white/[0.15] bg-white/[0.045] px-2.5 py-0.5 text-[10.5px] tabular-nums text-[#eae8e1]">
                  {periodComparison.volumeDeltaPercent >= 0 ? '+' : ''}
                  {periodComparison.volumeDeltaPercent}% vs prev
                </span>
              )}
            </div>
            <div>
              <div className="text-[1.75rem] font-light tabular-nums text-[#f5f4f0] leading-none">
                {formatNumber(totalVolume, 0)}{' '}
                <span className="text-[13.5px] text-white/[0.56]">{unit}</span>
              </div>
              <div className="mt-1.5 text-[11.5px] text-white/[0.46]">
                {filteredWorkouts.length} session{filteredWorkouts.length === 1 ? '' : 's'} normalized in {unit}
              </div>
            </div>
          </KineticTile>

          <KineticTile
            tileId="analytics.kpi-energy"
            slotRole="metric"
            surface="graphite"
            elevation="workspace"
            rim="default"
            entranceIndex={1}
            contentClassName="p-4 sm:p-5 flex flex-col justify-between gap-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] uppercase tracking-[0.22em] text-white/[0.5]">
                ENERGY EXPENDED
              </span>
              <span className="text-[10.5px] tabular-nums text-white/[0.45]">
                {energyStats.avgPerSession} kcal / sess
              </span>
            </div>
            <div>
              <div className="text-[1.75rem] font-light tabular-nums text-[#f5f4f0] leading-none">
                {formatNumber(energyStats.totalKcal, 1)}{' '}
                <span className="text-[13.5px] text-white/[0.56]">kcal</span>
              </div>
              <div className="mt-1.5 text-[11.5px] text-white/[0.46] tabular-nums">
                {energyStats.avgPerRep !== null
                  ? `Avg ${energyStats.avgPerRep} kcal / rep · BMR ${formatNumber(biometrics.bmr, 0)}`
                  : `Biometric BMR ${formatNumber(biometrics.bmr, 0)} kcal/d`}
              </div>
            </div>
          </KineticTile>

          <KineticTile
            tileId="analytics.kpi-consistency"
            slotRole="metric"
            surface="graphite"
            elevation="workspace"
            rim="default"
            entranceIndex={2}
            contentClassName="p-4 sm:p-5 flex flex-col justify-between gap-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] uppercase tracking-[0.22em] text-white/[0.5]">
                CONSISTENCY
              </span>
              <Flame className="w-3.5 h-3.5 text-white/[0.55]" />
            </div>
            <div>
              <div className="text-[1.75rem] font-light tabular-nums text-[#f5f4f0] leading-none">
                {calendarStats.consistency}%{' '}
                <span className="text-[13px] text-white/[0.56]">adherence</span>
              </div>
              <div className="mt-1.5 text-[11.5px] text-white/[0.46] tabular-nums">
                {calendarStats.currentWorkoutStreak}d active streak · {filteredWorkouts.length} completed
              </div>
            </div>
          </KineticTile>

          <KineticTile
            tileId="analytics.kpi-prs"
            slotRole="metric"
            surface="graphite"
            elevation="workspace"
            rim="default"
            entranceIndex={3}
            contentClassName="p-4 sm:p-5 flex flex-col justify-between gap-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] uppercase tracking-[0.22em] text-white/[0.5]">
                STRENGTH MILESTONES
              </span>
              <Award className="w-3.5 h-3.5 text-white/[0.55]" />
            </div>
            <div>
              <div className="text-[1.75rem] font-light tabular-nums text-[#f5f4f0] leading-none">
                {state.personalRecords.length}{' '}
                <span className="text-[13px] text-white/[0.56]">records</span>
              </div>
              <div className="mt-1.5 text-[11.5px] text-white/[0.46] tabular-nums">
                {prsInWindow.length} achieved in {timeframe === 'ALL' ? 'history' : timeframe}
              </div>
            </div>
          </KineticTile>
        </div>

        {/* 2. Primary Trajectory Chart + Muscle Volume & Calorie Share */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <KineticTile
            tileId="analytics.trajectory-chart"
            slotRole="primary"
            surface="elevated"
            elevation="front"
            rim="bright"
            specularBloom
            className="lg:col-span-8"
            contentClassName="p-5 sm:p-6 space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="text-[10px] uppercase tracking-[0.22em] text-white/[0.52]">
                  TRAJECTORY TELEMETRY
                </span>
                <h2 className="text-[1.35rem] sm:text-[1.5rem] font-normal tracking-[-0.015em] text-[#f5f4f0] mt-0.5">
                  Load &amp; Strength Trajectory
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {chartMode === 'strength' && loggedExercises.length > 0 && (
                  <select
                    aria-label="Select exercise for Strength 1RM curve"
                    value={activeStrengthExerciseId}
                    onChange={(e) => setSelectedExerciseId(e.target.value)}
                    className="kinetic-pill-smoked rounded-full px-3.5 py-1.5 text-[12px] text-[#f2f1ed] bg-[#0e0e10] max-w-[200px] focus:outline-none focus-visible:ring-1 focus-visible:ring-white/75"
                  >
                    {loggedExercises.map((ex) => (
                      <option key={ex.id} value={ex.id} className="bg-[#101012]">
                        {ex.name}
                      </option>
                    ))}
                  </select>
                )}

                <div
                  className="inline-flex flex-wrap max-w-full rounded-full bg-[#09090a] p-[3px] border border-white/[0.13]"
                  role="group"
                  aria-label="Trajectory chart metric"
                >
                  {(
                    [
                      { id: 'volume', label: 'Volume Trend' },
                      { id: 'strength', label: 'Strength 1RM' },
                      { id: 'calories', label: 'Calories Burned' },
                    ] as const
                  ).map((tab) => {
                    const active = chartMode === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setChartMode(tab.id)}
                        className={`px-3 py-1.5 rounded-full text-[11px] transition-colors min-h-[36px] sm:min-h-0 ${
                          active
                            ? 'bg-gradient-to-b from-white/[0.22] to-white/[0.10] text-white font-medium'
                            : 'text-white/[0.48] hover:text-white/[0.84]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <TrajectoryAreaChart
              points={chartSeries.points}
              unitLabel={chartSeries.unitLabel}
              decimals={chartSeries.decimals}
              emptyTitle={
                chartMode === 'strength'
                  ? 'No weighted 1RM points recorded in this period.'
                  : 'No completed workouts inside this timeframe.'
              }
              emptyHint={
                chartMode === 'strength'
                  ? 'Log working sets between 1–12 reps on weighted lifts to compute your Epley E1RM curve.'
                  : 'Launch a training session from The Training Room to chart load and calorie progression.'
              }
              emptyActionLabel="Open Training Room"
              onEmptyAction={() => navigate('/app/workout')}
            />
          </KineticTile>

          {/* Muscle Volume & Calorie Share Tile */}
          <KineticTile
            tileId="analytics.muscle-share"
            slotRole="secondary"
            surface="graphite"
            elevation="workspace"
            rim="default"
            className="lg:col-span-4"
            contentClassName="p-5 sm:p-6 flex flex-col justify-between gap-4"
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] uppercase tracking-[0.22em] text-white/[0.5]">
                    MUSCLE DISTRIBUTION
                  </span>
                  <h2 className="text-[1.2rem] font-normal text-[#f5f4f0] mt-0.5">
                    {muscleMode === 'volume' ? 'Tonnage Share' : 'Calorie Share'}
                  </h2>
                </div>

                <div
                  className="inline-flex rounded-full bg-[#09090a] p-[2.5px] border border-white/[0.12] text-[10.5px]"
                  role="group"
                  aria-label="Muscle breakdown metric"
                >
                  <button
                    type="button"
                    aria-pressed={muscleMode === 'volume'}
                    onClick={() => setMuscleMode('volume')}
                    className={`px-2.5 py-0.5 rounded-full transition-colors ${
                      muscleMode === 'volume'
                        ? 'bg-white/[0.18] text-white font-medium'
                        : 'text-white/[0.45] hover:text-white/[0.8]'
                    }`}
                  >
                    Volume
                  </button>
                  <button
                    type="button"
                    aria-pressed={muscleMode === 'calories'}
                    onClick={() => setMuscleMode('calories')}
                    className={`px-2.5 py-0.5 rounded-full transition-colors ${
                      muscleMode === 'calories'
                        ? 'bg-white/[0.18] text-white font-medium'
                        : 'text-white/[0.45] hover:text-white/[0.8]'
                    }`}
                  >
                    Calories
                  </button>
                </div>
              </div>

              {(muscleMode === 'volume' ? muscleVolumeShare : muscleCalorieShare).length === 0 ? (
                <div className="py-10 text-center text-[12px] text-white/[0.45] border border-dashed border-white/[0.10] rounded-[12px]">
                  No completed sets recorded for muscle distribution in this timeframe.
                </div>
              ) : (
                <div className="space-y-3">
                  {muscleMode === 'volume'
                    ? muscleVolumeShare.slice(0, 6).map((row) => (
                        <div key={row.muscleGroup} className="space-y-1.5">
                          <div className="flex items-center justify-between text-[12px]">
                            <span className="text-[#f2f1ed]">{row.muscleGroup}</span>
                            <span className="tabular-nums text-white/[0.62]">
                              {formatNumber(row.volume, 0)} {unit}{' '}
                              <span className="text-white/[0.42]">· {row.sharePercent}%</span>
                            </span>
                          </div>
                          <div className="h-[4px] w-full rounded-full bg-white/[0.08] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-white/[0.55] to-[#f5f4f0]"
                              style={{ width: `${Math.max(4, row.sharePercent)}%` }}
                            />
                          </div>
                        </div>
                      ))
                    : muscleCalorieShare.slice(0, 6).map((row) => (
                        <div key={row.muscleGroup} className="space-y-1.5">
                          <div className="flex items-center justify-between text-[12px]">
                            <span className="text-[#f2f1ed]">{row.muscleGroup}</span>
                            <span className="tabular-nums text-white/[0.62]">
                              {formatNumber(row.calories, 1)} kcal{' '}
                              <span className="text-white/[0.42]">· {row.sharePercent}%</span>
                            </span>
                          </div>
                          <div className="h-[4px] w-full rounded-full bg-white/[0.08] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-white/[0.55] to-[#f5f4f0]"
                              style={{ width: `${Math.max(4, row.sharePercent)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => navigate('/app/exercises')}
              className="kinetic-link-arrow inline-flex items-center justify-between w-full border-t border-white/[0.08] pt-3 text-[11px] uppercase tracking-[0.16em] text-[#e6e5df] hover:text-white transition-colors"
            >
              <span>Inspect 16-Muscle Anatomy</span>
              <ArrowUpRightThin className="kinetic-arrow w-3.5 h-3.5" />
            </button>
          </KineticTile>
        </div>

        {/* 3. Progressive Overload Signals + Personal Records Ledger & Body Weight Biometrics */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Overload Signals */}
          <KineticTile
            tileId="analytics.overload-signals"
            slotRole="sequence"
            surface="graphite"
            elevation="workspace"
            rim="default"
            className="lg:col-span-5"
            contentClassName="p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-[10px] uppercase tracking-[0.22em] text-white/[0.5]">
                  ADAPTIVE OVERLOAD
                </span>
                <h2 className="text-[1.2rem] font-normal text-[#f5f4f0] mt-0.5">
                  Next-Session Improvement Signals
                </h2>
              </div>
              <TrendingUp className="w-4 h-4 text-white/[0.55]" />
            </div>

            {overloadSignals.length === 0 ? (
              <div className="py-10 text-center text-[12px] text-white/[0.45] border border-dashed border-white/[0.10] rounded-[12px]">
                Log workouts to generate deterministic progressive overload prescriptions.
              </div>
            ) : (
              <div className="divide-y divide-white/[0.07]">
                {overloadSignals.map((item) => {
                  const lastText = item.last
                    ? item.last.maxWeight > 0
                      ? `${item.last.maxWeight} ${unit} × ${item.last.maxReps}`
                      : item.last.maxDuration > 0
                        ? `${item.last.maxDuration}s`
                        : `${item.last.maxReps} reps`
                    : 'Baseline';

                  const signalTag =
                    item.suggestion.trend === 'deload_advised'
                      ? 'Consolidate'
                      : item.suggestion.dimension === 'weight'
                        ? 'Step Load'
                        : item.suggestion.dimension === 'sets'
                          ? 'Add Volume'
                          : 'Progress';

                  return (
                    <div key={item.id} className="py-3 first:pt-1 last:pb-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13.5px] font-normal text-[#f5f4f0] truncate">
                          {item.name}
                        </span>
                        <span className="shrink-0 rounded-full border border-white/[0.16] bg-white/[0.04] px-2.5 py-0.5 text-[10px] uppercase tracking-[0.12em] text-[#e8e7e1]">
                          {signalTag}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
                        <span className="text-white/[0.52] tabular-nums">
                          Last: {lastText} →{' '}
                          <strong className="font-normal text-[#f2f1ed]">
                            {item.suggestion.todayTarget}
                          </strong>
                        </span>
                      </div>
                      <p className="text-[11px] font-light text-white/[0.45] leading-snug">
                        {item.suggestion.coachTip}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </KineticTile>

          {/* Personal Records Ledger + Body Weight Trajectory Column */}
          <div className="lg:col-span-7 flex flex-col gap-4 min-w-0">
            {/* Personal Records Ledger */}
            <KineticTile
              tileId="analytics.pr-ledger"
              slotRole="recent"
              surface="obsidian"
              elevation="workspace"
              rim="default"
              contentClassName="p-5 sm:p-6 space-y-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] uppercase tracking-[0.22em] text-white/[0.5]">
                    STRENGTH ARCHIVE
                  </span>
                  <h2 className="text-[1.2rem] font-normal text-[#f5f4f0] mt-0.5">
                    Personal Records Ledger
                  </h2>
                </div>

                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter personal records">
                  {PR_FILTER_CHIPS.map((chip) => {
                    const active = prFilter === chip.id;
                    return (
                      <button
                        key={chip.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setPrFilter(chip.id)}
                        className={`rounded-full px-2.5 py-1 text-[10.5px] border transition-colors ${
                          active
                            ? 'border-white/[0.48] bg-white/[0.15] text-white font-medium'
                            : 'border-white/[0.10] bg-white/[0.025] text-white/[0.5] hover:text-white'
                        }`}
                      >
                        {chip.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {filteredPRs.length === 0 ? (
                <div className="py-7 text-center text-[12px] text-white/[0.45] border border-dashed border-white/[0.10] rounded-[12px]">
                  No personal records match this filter yet.
                </div>
              ) : (
                <div className="max-h-[228px] overflow-y-auto kinetic-scroll pr-1">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-white/[0.08] text-[9.5px] uppercase tracking-[0.18em] text-white/[0.42]">
                        <th className="py-2 font-normal">Exercise</th>
                        <th className="py-2 font-normal">Metric</th>
                        <th className="py-2 font-normal text-right">Record</th>
                        <th className="py-2 font-normal text-right">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06] text-[12px]">
                      {filteredPRs.slice(0, 20).map((pr) => (
                        <tr key={pr.id} className="hover:bg-white/[0.02]">
                          <td className="py-2 pr-2 text-[#f2f1ed] font-normal truncate max-w-[170px]">
                            {pr.exerciseName}
                          </td>
                          <td className="py-2 pr-2 text-white/[0.52]">
                            {formatPRLabel(pr.type)}
                          </td>
                          <td className="py-2 pr-2 text-right tabular-nums text-[#f5f4f0] font-medium whitespace-nowrap">
                            {pr.value} {pr.unit}
                          </td>
                          <td className="py-2 text-right tabular-nums text-white/[0.45] whitespace-nowrap">
                            {formatDate(pr.date)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </KineticTile>

            {/* Body Weight & Biometrics Trajectory */}
            <KineticTile
              tileId="analytics.body-biometrics"
              slotRole="metric"
              surface="graphite"
              elevation="workspace"
              rim="default"
              contentClassName="p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="text-[10px] uppercase tracking-[0.22em] text-white/[0.5]">
                    ATHLETE BIOMETRICS
                  </span>
                  <h2 className="text-[1.2rem] font-normal text-[#f5f4f0] mt-0.5">
                    Body Weight &amp; Metabolic Baseline
                  </h2>
                </div>

                <div className="flex items-center gap-2 text-[11px] tabular-nums text-white/[0.62]">
                  <Scale className="w-3.5 h-3.5 text-white/[0.55]" />
                  <span>
                    Est. BMR <strong className="font-medium text-white">{formatNumber(biometrics.bmr, 0)}</strong> kcal/d
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-4 items-center">
                {/* Clean Monochrome Sparkline (Zero Star Watermarks) */}
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-baseline gap-3 text-[12px] tabular-nums">
                    <span className="text-[1.35rem] font-light text-[#f5f4f0]">
                      {currentWeightDisplay} <span className="text-[12px] text-white/[0.56]">{unit}</span>
                    </span>
                    <span className="text-white/[0.48]">
                      {biometrics.heightCm} cm · {biometrics.age} yrs · {biometrics.restingKcalPerMin} kcal/min rest
                    </span>
                  </div>

                  {weightSparkline && weightSparkline.pts.length >= 2 ? (
                    <svg
                      viewBox={`0 0 ${weightSparkline.W} ${weightSparkline.H}`}
                      className="w-full h-[64px] overflow-visible"
                      role="img"
                      aria-label="Body weight trend sparkline"
                    >
                      <defs>
                        <linearGradient id="progress-weight-grad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.16" />
                          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.0" />
                        </linearGradient>
                      </defs>
                      {weightSparkline.areaD && (
                        <path d={weightSparkline.areaD} fill="url(#progress-weight-grad)" />
                      )}
                      <path
                        d={weightSparkline.lineD}
                        fill="none"
                        stroke="#f2f1ed"
                        strokeWidth="1.35"
                        strokeLinecap="round"
                      />
                      {weightSparkline.coords.map((c) => (
                        <circle key={c.id} cx={c.x} cy={c.y} r="2.2" fill="#ffffff" />
                      ))}
                    </svg>
                  ) : (
                    <p className="text-[11.5px] font-light text-white/[0.46]">
                      Log dated body-weight check-ins to plot weight and metabolic baseline shifts over time.
                    </p>
                  )}
                </div>

                {/* Inline Quick-Log Weight Form */}
                <form
                  onSubmit={handleQuickLogWeight}
                  className="flex flex-col sm:items-end gap-1.5 shrink-0"
                >
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.1"
                        min={unit === 'kg' ? 30 : 66}
                        max={unit === 'kg' ? 250 : 550}
                        aria-label={`Log body weight in ${unit}`}
                        value={weightInput}
                        onChange={(e) => setWeightInput(e.target.value)}
                        className="w-28 sm:w-24 min-h-[44px] sm:min-h-0 tabular-nums rounded-full bg-[#0a0a0c] border border-white/[0.15] pl-3.5 pr-8 py-1.5 text-[16px] sm:text-[12.5px] text-[#f5f4f0] focus:border-white/[0.45] focus:outline-none"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10.5px] text-white/[0.45] pointer-events-none">
                        {unit}
                      </span>
                    </div>

                    <button
                      type="submit"
                      className="kinetic-pill-smoked rounded-full px-4 py-2 text-[12px] text-[#f2f1ed] hover:text-white min-h-[44px] sm:min-h-[34px] whitespace-nowrap"
                    >
                      Log Weight
                    </button>
                  </div>

                  {weightFeedback && (
                    <span className="text-[10.5px] text-white/[0.72]" role="status">
                      {weightFeedback}
                    </span>
                  )}
                </form>
              </div>
            </KineticTile>
          </div>
        </div>
      </div>
    </SectionStage>
  );
};
