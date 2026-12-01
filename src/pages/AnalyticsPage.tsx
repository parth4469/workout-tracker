import React, { useState } from 'react';
import {
  TrendingUp,
  Activity,
  Calendar,
  Award,
  AlertTriangle,
  Target,
} from 'lucide-react';
import {
  Workout,
  Exercise,
  UserSettings,
  PlannedWorkout,
  CalendarDayRecord,
  WeeklySchedule,
  MissedReason,
} from '../types/workout';
import { formatDate } from '../utils/formatters';
import { overloadEngine } from '../services/overloadEngine';
import { calendarEngine } from '../services/calendarEngine';
import { storageService } from '../services/storageService';
import { YearlyHeatmap } from '../components/YearlyHeatmap';
import { MetricCallout, SectionHeader } from '../components/ui';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';

interface AnalyticsPageProps {
  workouts: Workout[];
  exercises: Exercise[];
  settings: UserSettings;
  plannedWorkouts?: PlannedWorkout[];
  dayRecords?: CalendarDayRecord[];
  schedule?: WeeklySchedule;
}

export const AnalyticsPage: React.FC<AnalyticsPageProps> = ({
  workouts,
  exercises,
  settings,
}) => {
  const unit = settings.preferredUnit || 'kg';

  const plannedWorkouts = storageService.getPlannedWorkouts();
  const dayRecords = storageService.getDayRecords();
  const schedule = storageService.getWeeklySchedule();

  // Chronologically sorted workouts
  const chronological = [...workouts].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  // Calendar Statistics & Telemetry (Requirement 13)
  const calStats = calendarEngine.calculateStatistics(
    chronological,
    plannedWorkouts,
    dayRecords,
    schedule
  );

  // Averages calculations
  const totalWorkouts = chronological.length;
  const totalDurationMin = chronological.reduce((s, w) => s + Math.round((w.duration || 0) / 60), 0);
  const avgDurationMin = totalWorkouts > 0 ? Math.round(totalDurationMin / totalWorkouts) : 0;

  const rpeList = chronological.filter(w => w.rpe).map(w => w.rpe!);
  const avgRpe = rpeList.length > 0 ? (rpeList.reduce((a, b) => a + b, 0) / rpeList.length).toFixed(1) : 'N/A';

  const energyList = chronological.filter(w => w.energy).map(w => w.energy!);
  const avgEnergy = energyList.length > 0 ? (energyList.reduce((a, b) => a + b, 0) / energyList.length).toFixed(1) : 'N/A';

  const sorenessList = chronological.filter(w => w.soreness).map(w => w.soreness!);
  const avgSoreness = sorenessList.length > 0 ? (sorenessList.reduce((a, b) => a + b, 0) / sorenessList.length).toFixed(1) : 'N/A';

  // Workouts per week average
  let avgWorkoutsPerWeek = '0.0';
  if (chronological.length > 1) {
    const firstDate = new Date(chronological[0].date).getTime();
    const lastDate = new Date(chronological[chronological.length - 1].date).getTime();
    const diffWeeks = Math.max(1, (lastDate - firstDate) / (1000 * 60 * 60 * 24 * 7));
    avgWorkoutsPerWeek = (chronological.length / diffWeeks).toFixed(1);
  } else if (chronological.length === 1) {
    avgWorkoutsPerWeek = '1.0';
  }

  // Selected exercise for deep-dive tracking
  const [selectedExId, setSelectedExId] = useState<string>(() => {
    return exercises[0]?.id || 'bicep-curls';
  });

  // Timeline data for cumulative charts
  const timelineData = chronological.map(w => ({
    date: formatDate(w.date),
    volume: w.totalVolume || 0,
    reps: w.totalReps || 0,
    duration: Math.round((w.duration || 0) / 60),
    rpe: w.rpe || 0,
  }));

  // Muscle group distribution data
  const muscleBalance = overloadEngine.analyzeMuscleBalance(chronological);
  const monochromeGreys = ['#ffffff', '#e4e4e7', '#d4d4d8', '#a1a1aa', '#71717a', '#52525b', '#3f3f46', '#27272a'];

  const muscleDistributionData = Object.entries(muscleBalance.distribution)
    .filter(([_, count]) => count > 0)
    .map(([group, count]) => ({
      name: group,
      value: count,
    }));

  // Missed Workout Reason Analysis (Requirement 14)
  const missedReasonsCount = calendarEngine.getMissedWorkoutReasons(plannedWorkouts, dayRecords);
  const missedChartData = Object.entries(missedReasonsCount)
    .filter(([_, count]) => count > 0)
    .map(([reason, count]) => ({
      reason,
      count,
    }));

  // Yearly contribution heatmap data (Requirement 15)
  const yearlyHeatmapData = calendarEngine.generateYearlyHeatmap(
    chronological,
    plannedWorkouts,
    dayRecords,
    schedule
  );

  // Exercise progression data for selected exercise
  const exerciseProgressionData: {
    date: string;
    weight?: number;
    reps?: number;
    duration?: number;
  }[] = [];

  chronological.forEach(w => {
    const foundEx = w.exercises.find(e => e.exerciseId === selectedExId);
    if (foundEx) {
      const bestSet = foundEx.sets.reduce((best, cur) => {
        if (!cur.completed) return best;
        if (!best) return cur;
        if (cur.weight && cur.weight > (best.weight || 0)) return cur;
        if (cur.reps && cur.reps > (best.reps || 0)) return cur;
        if (cur.duration && cur.duration > (best.duration || 0)) return cur;
        return best;
      }, foundEx.sets[0]);

      if (bestSet) {
        exerciseProgressionData.push({
          date: formatDate(w.date),
          weight: bestSet.weight,
          reps: bestSet.reps,
          duration: bestSet.duration,
        });
      }
    }
  });

  const selectedExerciseObj = exercises.find(e => e.id === selectedExId);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
      {/* 1. Header */}
      <section className="space-y-2 pb-6 border-b border-neutral-900">
        <div className="text-[11px] font-mono uppercase tracking-widest text-neutral-500">
          Analytics
        </div>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-white">
          Performance Telemetry
        </h1>
        <p className="text-xs sm:text-sm text-neutral-400 max-w-xl">
          Long-term volume progression, training consistency, root-cause missed session analysis, and 52-week activity heatmap.
        </p>
      </section>

      {/* 2. Long-Term Analytics Telemetry Grid */}
      <section className="space-y-4 scroll-reveal">
        <div className="text-[11px] font-mono uppercase tracking-widest text-neutral-500">
          Macrocycle Telemetry
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6 pt-2 pb-6 border-b border-neutral-900">
          <MetricCallout
            label="Total Planned"
            value={calStats.planned}
            unit="Sessions"
            subtext="Calendar schedule"
          />
          <MetricCallout
            label="Completed"
            value={calStats.completed}
            unit="Sessions"
            subtext="Finished workouts"
          />
          <MetricCallout
            label="Missed"
            value={calStats.missed}
            unit="Sessions"
            subtext="Uncompleted planned"
          />
          <MetricCallout
            label="Adherence %"
            value={`${calStats.consistency}%`}
            subtext="Planned adherence"
          />
          <MetricCallout
            label="Frequency"
            value={avgWorkoutsPerWeek}
            unit="Wk"
            subtext="Avg workouts / week"
          />
          <MetricCallout
            label="Avg Duration"
            value={avgDurationMin}
            unit="Min"
            subtext="Per completed session"
          />
        </div>

        {/* Biofeedback Averages */}
        <div className="grid grid-cols-3 gap-4 pt-2">
          <div className="p-4 rounded-xl border border-neutral-900 bg-[#0c0c0e]">
            <div className="text-[10px] font-mono uppercase tracking-wider text-neutral-500">Avg RPE</div>
            <div className="text-xl font-mono font-semibold text-white mt-1">{avgRpe} / 10</div>
          </div>
          <div className="p-4 rounded-xl border border-neutral-900 bg-[#0c0c0e]">
            <div className="text-[10px] font-mono uppercase tracking-wider text-neutral-500">Avg Energy</div>
            <div className="text-xl font-mono font-semibold text-white mt-1">{avgEnergy} / 10</div>
          </div>
          <div className="p-4 rounded-xl border border-neutral-900 bg-[#0c0c0e]">
            <div className="text-[10px] font-mono uppercase tracking-wider text-neutral-500">Avg Soreness</div>
            <div className="text-xl font-mono font-semibold text-white mt-1">{avgSoreness} / 10</div>
          </div>
        </div>
      </section>

      {/* 3. Yearly Training Activity Heatmap (52 Weeks) */}
      <section className="p-6 rounded-xl border border-neutral-800 bg-[#0c0c0e] space-y-4 scroll-reveal">
        <div className="flex items-center justify-between pb-3 border-b border-neutral-900">
          <div>
            <h2 className="text-sm font-semibold text-white">Yearly Activity Heatmap</h2>
            <p className="text-xs text-neutral-500">52-week overview of training consistency and active days</p>
          </div>
          <Calendar className="w-4 h-4 text-neutral-400" />
        </div>

        <YearlyHeatmap weeks={yearlyHeatmapData.weeks} />
      </section>

      {/* 4. Progressive Overload Engine Advice */}
      <section className="p-6 rounded-xl border border-neutral-800 bg-[#0c0c0e] space-y-4 scroll-reveal">
        <div className="flex items-center gap-2 text-neutral-400 text-[11px] font-mono uppercase tracking-wider">
          <Target className="w-3.5 h-3.5 text-neutral-300" />
          <span>Progressive Overload Advisory</span>
        </div>
        <h3 className="text-lg font-semibold text-white tracking-tight">Coaching Target for Next Microcycle</h3>
        <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed max-w-3xl">{muscleBalance.advice}</p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <div className="p-3.5 rounded-lg border border-neutral-900 bg-neutral-950">
            <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider">Most Trained Muscle</span>
            <div className="text-sm font-semibold text-white mt-0.5">{muscleBalance.mostTrained}</div>
          </div>
          <div className="p-3.5 rounded-lg border border-neutral-900 bg-neutral-950">
            <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider">Under-Trained Groups</span>
            <div className="text-sm font-semibold text-neutral-300 mt-0.5">
              {muscleBalance.neglected.length > 0 ? muscleBalance.neglected.slice(0, 2).join(', ') : 'Balanced'}
            </div>
          </div>
          <div className="p-3.5 rounded-lg border border-neutral-900 bg-neutral-950">
            <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider">Consistency Streak</span>
            <div className="text-sm font-mono font-semibold text-white mt-0.5">
              {calStats.currentConsistencyStreak} Days
            </div>
          </div>
        </div>
      </section>

      {/* 5. Missed Workout Root-Cause Analysis (If missed sessions exist) */}
      {missedChartData.length > 0 && (
        <section className="p-6 rounded-xl border border-neutral-800 bg-[#0c0c0e] space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-900">
            <div>
              <h2 className="text-sm font-semibold text-white">Missed Session Root-Cause Distribution</h2>
              <p className="text-xs text-neutral-500">Root-cause obstacles behind missed planned workouts</p>
            </div>
            <AlertTriangle className="w-4 h-4 text-neutral-400" />
          </div>

          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={missedChartData}>
                <XAxis dataKey="reason" stroke="#52525b" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#52525b" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#000000',
                    borderColor: '#27272a',
                    borderRadius: '8px',
                    color: '#ffffff',
                    fontSize: '12px',
                  }}
                  cursor={{ fill: 'rgba(255, 255, 255, 0.04)' }}
                />
                <Bar dataKey="count" fill="#a1a1aa" radius={[3, 3, 0, 0]} name="Missed Sessions" maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* 6. Macrocycle Charts: Volume & Repetitions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Total Volume Progression */}
        <section className="p-6 rounded-xl border border-neutral-800 bg-[#0c0c0e] space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-900">
            <div>
              <h2 className="text-sm font-semibold text-white">Total Volume Progression</h2>
              <p className="text-xs text-neutral-500">Cumulative load ({unit}) per completed workout</p>
            </div>
            <Activity className="w-4 h-4 text-neutral-400" />
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timelineData}>
                <defs>
                  <linearGradient id="volGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ffffff" stopOpacity={0.15} />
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
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="volume"
                  stroke="#ffffff"
                  strokeWidth={1.75}
                  fillOpacity={1}
                  fill="url(#volGrad)"
                  name={`Volume (${unit})`}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Total Repetitions Progression */}
        <section className="p-6 rounded-xl border border-neutral-800 bg-[#0c0c0e] space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-900">
            <div>
              <h2 className="text-sm font-semibold text-white">Total Repetitions Progression</h2>
              <p className="text-xs text-neutral-500">Completed repetitions per session</p>
            </div>
            <TrendingUp className="w-4 h-4 text-neutral-400" />
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={timelineData}>
                <XAxis dataKey="date" stroke="#52525b" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#52525b" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#000000',
                    borderColor: '#27272a',
                    borderRadius: '8px',
                    color: '#ffffff',
                    fontSize: '12px',
                  }}
                  cursor={{ fill: 'rgba(255, 255, 255, 0.04)' }}
                />
                <Bar dataKey="reps" fill="#d4d4d8" radius={[3, 3, 0, 0]} name="Repetitions" maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* 7. Muscle Group Distribution & Exercise Progression */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Muscle Balance Donut */}
        <section className="p-6 rounded-xl border border-neutral-800 bg-[#0c0c0e] space-y-4">
          <div className="pb-3 border-b border-neutral-900">
            <h2 className="text-sm font-semibold text-white">Muscle Group Distribution</h2>
            <p className="text-xs text-neutral-500">Relative training share across muscle groups</p>
          </div>

          {muscleDistributionData.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={muscleDistributionData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {muscleDistributionData.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={monochromeGreys[index % monochromeGreys.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#000000',
                      borderColor: '#27272a',
                      borderRadius: '8px',
                      color: '#ffffff',
                      fontSize: '12px',
                    }}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: '11px', color: '#a1a1aa' }}
                    iconSize={8}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="text-center py-12 text-xs font-mono text-neutral-500">
              No exercise volume recorded yet.
            </div>
          )}
        </section>

        {/* Single Exercise Deep Dive */}
        <section className="p-6 rounded-xl border border-neutral-800 bg-[#0c0c0e] lg:col-span-2 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-900">
            <div>
              <h2 className="text-sm font-semibold text-white">Exercise Deep-Dive</h2>
              <p className="text-xs text-neutral-500">Historical performance trajectory for specific movements</p>
            </div>

            <select
              value={selectedExId}
              onChange={e => setSelectedExId(e.target.value)}
              className="bg-[#09090b] border border-neutral-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-neutral-500 cursor-pointer"
            >
              {exercises.map(ex => (
                <option key={ex.id} value={ex.id}>
                  {ex.name} ({ex.muscleGroup})
                </option>
              ))}
            </select>
          </div>

          {exerciseProgressionData.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={exerciseProgressionData}>
                  <defs>
                    <linearGradient id="exProgGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ffffff" stopOpacity={0.15} />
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
                      fontSize: '12px',
                    }}
                  />
                  {selectedExerciseObj?.requiresWeight && (
                    <Area
                      type="monotone"
                      dataKey="weight"
                      stroke="#ffffff"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#exProgGrad)"
                      name={`Weight (${unit})`}
                    />
                  )}
                  {selectedExerciseObj?.requiresReps && (
                    <Area
                      type="monotone"
                      dataKey="reps"
                      stroke="#a1a1aa"
                      strokeWidth={2}
                      fillOpacity={0}
                      name="Reps"
                    />
                  )}
                  {selectedExerciseObj?.requiresDuration && (
                    <Area
                      type="monotone"
                      dataKey="duration"
                      stroke="#ffffff"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#exProgGrad)"
                      name="Hold Duration (s)"
                    />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="text-center py-16 text-xs font-mono text-neutral-500">
              No historical sessions logged for {selectedExerciseObj?.name || 'this exercise'}.
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
