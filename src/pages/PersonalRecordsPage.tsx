import React, { useState } from 'react';
import {
  Award,
  Flame,
  Dumbbell,
  Clock,
  TrendingUp,
  ShieldCheck,
  Calendar,
  Filter,
} from 'lucide-react';
import { PersonalRecord, UserSettings } from '../types/workout';
import { formatDate } from '../utils/formatters';
import { Badge, SectionHeader, EmptyState } from '../components/ui';

interface PersonalRecordsPageProps {
  prs: PersonalRecord[];
  settings: UserSettings;
}

export const PersonalRecordsPage: React.FC<PersonalRecordsPageProps> = ({
  prs,
  settings,
}) => {
  const unit = settings.preferredUnit || 'kg';
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedMuscle, setSelectedMuscle] = useState<string>('all');

  const filteredPRs = prs.filter(pr => {
    const matchesCategory = selectedCategory === 'all' || pr.type === selectedCategory;
    const matchesMuscle = selectedMuscle === 'all' || pr.muscleGroup === selectedMuscle;
    return matchesCategory && matchesMuscle;
  });

  const getRecordTypeBadge = (type: PersonalRecord['type']) => {
    switch (type) {
      case 'weight':
        return {
          label: 'Weight PR',
          icon: Dumbbell,
          variant: 'amber' as const,
        };
      case 'reps':
        return {
          label: 'Rep PR (Single Set)',
          icon: Flame,
          variant: 'emerald' as const,
        };
      case 'total_reps':
        return {
          label: 'Total Rep PR',
          icon: Award,
          variant: 'neutral' as const,
        };
      case 'duration':
        return {
          label: 'Duration PR',
          icon: Clock,
          variant: 'blue' as const,
        };
      case 'volume':
        return {
          label: 'Volume PR',
          icon: TrendingUp,
          variant: 'neutral' as const,
        };
      default:
        return {
          label: 'PR',
          icon: Award,
          variant: 'neutral' as const,
        };
    }
  };

  return (
    <div className="space-y-8 pb-24 lg:pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
      {/* Header */}
      <div className="pb-6 border-b border-neutral-800/80">
        <SectionHeader
          title="Personal Records"
          description="All-time verified maximum achievements across your training history."
        />
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Record Type Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {[
            { id: 'all', label: 'All Records' },
            { id: 'weight', label: 'Heaviest Weight' },
            { id: 'reps', label: 'Max Reps' },
            { id: 'duration', label: 'Longest Hold' },
            { id: 'volume', label: 'Max Volume' },
          ].map(cat => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${
                selectedCategory === cat.id
                  ? 'bg-neutral-100 text-neutral-900 font-semibold shadow-sm'
                  : 'bg-[#121215] text-neutral-400 hover:text-white border border-neutral-800'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Muscle Filter */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Filter className="w-4 h-4 text-neutral-500 shrink-0" />
          <select
            value={selectedMuscle}
            onChange={e => setSelectedMuscle(e.target.value)}
            className="bg-[#121215] border border-neutral-800 rounded-xl px-3 py-1.5 text-xs text-neutral-200 focus:border-neutral-500 focus:outline-none transition-colors"
          >
            <option value="all">All Muscles</option>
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
      </div>

      {/* PR Cards Grid */}
      {filteredPRs.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPRs.map(pr => {
            const badge = getRecordTypeBadge(pr.type);
            const Icon = badge.icon;

            return (
              <div
                key={pr.id}
                className="bg-[#0c0c0e] rounded-2xl p-5 border border-neutral-800/80 hover:border-neutral-700 transition-colors flex flex-col justify-between space-y-4 group"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <Badge variant={badge.variant} className="flex items-center gap-1">
                      <Icon className="w-3 h-3" />
                      <span>{badge.label}</span>
                    </Badge>
                    <span className="text-[10px] font-medium text-neutral-500 uppercase tracking-wider font-mono">
                      {pr.muscleGroup}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-white mt-3 group-hover:text-neutral-100 transition-colors tracking-tight">
                    {pr.exerciseName}
                  </h3>
                </div>

                <div className="pt-3 border-t border-neutral-800/80 flex items-baseline justify-between">
                  <div>
                    <span className="text-3xl font-bold text-white tracking-tight font-mono">
                      {pr.value}
                    </span>
                    <span className="text-xs text-neutral-500 ml-1.5 font-mono uppercase">
                      {pr.unit}
                    </span>
                  </div>

                  <div className="text-right text-[11px] text-neutral-500 font-mono flex items-center gap-1.5">
                    <Calendar className="w-3 h-3" />
                    <span>{formatDate(pr.date)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<ShieldCheck className="w-6 h-6 text-neutral-500" />}
          title="No Personal Records Yet"
          description="Log workouts and achieve peak weights, reps, and hold times to establish your Hall of Fame records."
        />
      )}
    </div>
  );
};
