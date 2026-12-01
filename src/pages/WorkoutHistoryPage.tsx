import React, { useState } from 'react';
import {
  Calendar,
  List,
  Filter,
  FileText,
  Trash2,
  ChevronDown,
  ChevronUp,
  Search,
  Award,
  Sparkles,
} from 'lucide-react';
import { Workout, UserSettings } from '../types/workout';
import { formatDate } from '../utils/formatters';
import { pdfReportService } from '../services/pdfReportService';
import { Button, Badge, SectionHeader, EmptyState } from '../components/ui';

interface WorkoutHistoryPageProps {
  workouts: Workout[];
  settings: UserSettings;
  onDeleteWorkout: (id: string) => void;
  onStartWorkout: () => void;
}

export const WorkoutHistoryPage: React.FC<WorkoutHistoryPageProps> = ({
  workouts,
  settings,
  onDeleteWorkout,
  onStartWorkout,
}) => {
  const unit = settings.preferredUnit || 'kg';
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [expandedWorkoutId, setExpandedWorkoutId] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [muscleFilter, setMuscleFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');

  const sortedWorkouts = [...workouts].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  const filteredWorkouts = sortedWorkouts.filter(w => {
    const matchesSearch =
      w.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      w.exercises.some(e => e.exerciseName.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (w.notes || '').toLowerCase().includes(searchQuery.toLowerCase());

    const matchesMuscle =
      muscleFilter === 'All' ||
      w.exercises.some(e => e.muscleGroup === muscleFilter);

    const matchesDate = !dateFilter || w.date === dateFilter;

    return matchesSearch && matchesMuscle && matchesDate;
  });

  const toggleExpand = (id: string) => {
    setExpandedWorkoutId(prev => (prev === id ? null : id));
  };

  const handleExportSinglePdf = (workout: Workout) => {
    pdfReportService.generateSingleWorkoutPdf(workout, settings);
  };

  return (
    <div className="space-y-8 pb-24 lg:pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-neutral-800/80">
        <SectionHeader
          title="Workout History"
          description={`${workouts.length} recorded training sessions with full telemetry and set breakdowns.`}
        />

        {/* View Toggle */}
        <div className="flex items-center gap-1 bg-[#121215] p-1 rounded-xl border border-neutral-800 self-start sm:self-auto">
          <button
            onClick={() => setViewMode('list')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
              viewMode === 'list'
                ? 'bg-neutral-100 text-neutral-900 font-semibold shadow-sm'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>List</span>
          </button>
          <button
            onClick={() => setViewMode('calendar')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
              viewMode === 'calendar'
                ? 'bg-neutral-100 text-neutral-900 font-semibold shadow-sm'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Calendar</span>
          </button>
        </div>
      </div>

      {/* Filter Ribbon */}
      <div className="bg-[#0c0c0e] rounded-2xl p-4 border border-neutral-800/80 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search by workout or exercise..."
              className="w-full bg-[#121215] border border-neutral-800 rounded-xl pl-10 pr-3 py-2 text-xs text-neutral-100 placeholder-neutral-500 focus:border-neutral-500 focus:outline-none transition-colors"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-neutral-500 shrink-0" />
            <select
              value={muscleFilter}
              onChange={e => setMuscleFilter(e.target.value)}
              className="w-full bg-[#121215] border border-neutral-800 rounded-xl px-3 py-2 text-xs text-neutral-100 focus:border-neutral-500 focus:outline-none transition-colors"
            >
              <option value="All">All Muscle Groups</option>
              <option value="Chest">Chest</option>
              <option value="Back">Back</option>
              <option value="Shoulders">Shoulders</option>
              <option value="Biceps">Biceps</option>
              <option value="Triceps">Triceps</option>
              <option value="Legs">Legs</option>
              <option value="Core">Core</option>
              <option value="Cardio">Cardio</option>
            </select>
          </div>

          <div>
            <input
              type="date"
              value={dateFilter}
              onChange={e => setDateFilter(e.target.value)}
              className="w-full bg-[#121215] border border-neutral-800 rounded-xl px-3 py-2 text-xs text-neutral-100 focus:border-neutral-500 focus:outline-none transition-colors"
            />
          </div>
        </div>

        {(searchQuery || muscleFilter !== 'All' || dateFilter) && (
          <div className="flex items-center justify-between text-xs text-neutral-400 pt-1 border-t border-neutral-850">
            <span>
              Showing {filteredWorkouts.length} of {workouts.length} workouts
            </span>
            <button
              onClick={() => {
                setSearchQuery('');
                setMuscleFilter('All');
                setDateFilter('');
              }}
              className="text-neutral-300 hover:text-white underline underline-offset-2 font-medium"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>

      {/* Calendar or List View */}
      {viewMode === 'calendar' ? (
        /* Calendar View Summary */
        <div className="bg-[#0c0c0e] rounded-2xl p-6 border border-neutral-800/80 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-neutral-200">Session Dates</h3>
            <span className="text-xs text-neutral-500">Click a day to filter</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5">
            {Array.from(new Set(workouts.map(w => w.date)))
              .sort()
              .map(dateStr => {
                const dayWorkouts = workouts.filter(w => w.date === dateStr);
                const dayVolume = dayWorkouts.reduce((acc, w) => acc + (w.totalVolume || 0), 0);
                const dayDuration = dayWorkouts.reduce(
                  (acc, w) => acc + Math.round((w.duration || 0) / 60),
                  0
                );

                return (
                  <button
                    key={dateStr}
                    onClick={() => {
                      setDateFilter(dateStr);
                      setViewMode('list');
                    }}
                    className="p-3 rounded-xl bg-[#121215] border border-neutral-800 hover:border-neutral-700 text-left transition-colors space-y-1.5 group"
                  >
                    <div className="text-xs font-semibold text-neutral-200 group-hover:text-white">
                      {formatDate(dateStr)}
                    </div>
                    <div className="text-[11px] text-neutral-400 font-mono">
                      {dayWorkouts.length} session{dayWorkouts.length > 1 ? 's' : ''}
                    </div>
                    <div className="text-[10px] text-neutral-500 font-mono">
                      {dayDuration}m • {dayVolume.toLocaleString()} {unit}
                    </div>
                  </button>
                );
              })}
          </div>
        </div>
      ) : (
        /* List View */
        <div className="space-y-3">
          {filteredWorkouts.length > 0 ? (
            filteredWorkouts.map(workout => {
              const isExpanded = expandedWorkoutId === workout.id;

              return (
                <div
                  key={workout.id}
                  className="bg-[#0c0c0e] rounded-2xl border border-neutral-800/80 overflow-hidden transition-colors hover:border-neutral-750"
                >
                  {/* Workout Summary Bar */}
                  <div
                    onClick={() => toggleExpand(workout.id)}
                    className="p-5 sm:p-6 cursor-pointer hover:bg-neutral-900/30 transition-colors flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-mono text-neutral-400">
                          {formatDate(workout.date)}
                        </span>
                        {workout.rpe && (
                          <Badge variant="neutral">
                            RPE {workout.rpe}/10
                          </Badge>
                        )}
                        {workout.highlights?.newPRs ? (
                          <Badge variant="amber" className="flex items-center gap-1">
                            <Award className="w-3 h-3 text-amber-400" />
                            <span>{workout.highlights.newPRs} PR</span>
                          </Badge>
                        ) : null}
                      </div>

                      <h3 className="text-lg font-bold text-white tracking-tight">
                        {workout.name}
                      </h3>

                      <p className="text-xs text-neutral-400">
                        {workout.exercises.length} exercises • {workout.totalSets} completed sets
                      </p>
                    </div>

                    {/* Right summary pill & toggle */}
                    <div className="flex items-center gap-5 self-end md:self-auto">
                      <div className="text-right">
                        <div className="text-base font-bold text-white font-mono tracking-tight">
                          {(workout.totalVolume || 0).toLocaleString()} {unit}
                        </div>
                        <div className="text-xs font-mono text-neutral-500">
                          {Math.round((workout.duration || 0) / 60)} min
                        </div>
                      </div>

                      <div className="p-2 rounded-xl bg-[#121215] border border-neutral-800 text-neutral-400 group-hover:text-white transition-colors">
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4 text-neutral-200" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Expanded Workout Breakdown */}
                  {isExpanded && (
                    <div className="px-5 pb-6 pt-3 border-t border-neutral-800/80 space-y-4 bg-[#08080a]">
                      {/* Session Notes if any */}
                      {workout.notes && (
                        <div className="p-3 rounded-xl bg-[#121215] border border-neutral-800 text-xs text-neutral-300">
                          <span className="font-semibold text-neutral-200">Notes: </span>
                          {workout.notes}
                        </div>
                      )}

                      {/* Exercises Table */}
                      <div className="space-y-3">
                        {workout.exercises.map((ex, exIdx) => (
                          <div
                            key={ex.id || exIdx}
                            className="bg-[#121215] rounded-xl p-4 border border-neutral-800/70 space-y-2.5"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-white text-sm">
                                  {ex.exerciseName}
                                </span>
                                <Badge variant="neutral">
                                  {ex.muscleGroup}
                                </Badge>
                              </div>
                              <span className="text-xs text-neutral-400 font-mono">
                                {ex.sets.length} set{ex.sets.length > 1 ? 's' : ''}
                              </span>
                            </div>

                            {/* Sets list */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 pt-1">
                              {ex.sets.map(s => (
                                <div
                                  key={s.id}
                                  className={`p-2.5 rounded-lg border text-xs flex items-center justify-between ${
                                    s.completed
                                      ? 'bg-[#0c0c0e] border-neutral-800 text-neutral-200'
                                      : 'bg-[#09090b] border-neutral-850 text-neutral-500'
                                  }`}
                                >
                                  <span className="font-mono text-neutral-400">
                                    Set {s.setNumber}
                                  </span>
                                  <span className="font-medium text-white font-mono">
                                    {s.weight !== undefined && s.weight > 0
                                      ? `${s.weight}${unit} × `
                                      : ''}
                                    {s.reps !== undefined ? `${s.reps} reps` : ''}
                                    {s.duration !== undefined ? `${s.duration}s` : ''}
                                  </span>
                                  {s.isPR && <Award className="w-3.5 h-3.5 text-amber-400" />}
                                </div>
                              ))}
                            </div>
                            {ex.notes && (
                              <div className="text-[11px] text-neutral-400 italic">
                                Note: {ex.notes}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Action buttons */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-neutral-800/80">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleExportSinglePdf(workout)}
                          icon={<FileText className="w-3.5 h-3.5" />}
                        >
                          Export Workout PDF
                        </Button>

                        <button
                          onClick={() => {
                            if (
                              confirm(
                                `Delete "${workout.name}" on ${formatDate(workout.date)}? This action cannot be undone.`
                              )
                            ) {
                              onDeleteWorkout(workout.id);
                            }
                          }}
                          className="px-3 py-1.5 rounded-lg text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 text-xs font-medium flex items-center gap-1.5 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete Workout</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <EmptyState
              icon={<Calendar className="w-6 h-6 text-neutral-500" />}
              title="No Workouts Match Filters"
              description="Try clearing your search filters or record a new training session today."
              actionText="Start Workout"
              onAction={onStartWorkout}
            />
          )}
        </div>
      )}
    </div>
  );
};
