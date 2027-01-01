import React from 'react';
import { Check, Clock, Minus, Moon, RotateCcw, Sparkles, X } from 'lucide-react';
import { CalendarDayStatus, PlannedWorkout, Workout } from '../../domain/models/workout';
import { ResolvedDayStatus } from '../../domain/engines/calendarEngine';

export type DisplayDayStatus = CalendarDayStatus | 'cancelled';

export function resolveDisplayStatus(
  resolved: ResolvedDayStatus,
  dateKey: string,
  workouts: Workout[],
  plannedWorkouts: PlannedWorkout[]
): { status: DisplayDayStatus; cancelledItem?: PlannedWorkout | Workout } {
  if (resolved.status === 'unplanned') {
    const cancelledPlan = plannedWorkouts.find(
      (p) => p && p.date === dateKey && p.status === 'cancelled'
    );
    if (cancelledPlan) {
      return { status: 'cancelled', cancelledItem: cancelledPlan };
    }
    const cancelledWorkout = workouts.find(
      (w) => w && w.date === dateKey && w.status === 'cancelled'
    );
    if (cancelledWorkout) {
      return { status: 'cancelled', cancelledItem: cancelledWorkout };
    }
  }
  return { status: resolved.status };
}

export const DAY_STATUS_META: Record<
  DisplayDayStatus,
  {
    label: string;
    shortLabel: string;
    dotClass: string;
    badgeClass: string;
    Icon: React.FC<{ className?: string }>;
  }
> = {
  completed: {
    label: 'Workout Completed',
    shortLabel: 'Completed',
    dotClass: 'bg-[#f6f5f2] shadow-[0_0_6px_rgba(255,255,255,0.45)]',
    badgeClass: 'border-white/[0.16] bg-white/[0.06] text-[#eae8e1]',
    Icon: Check,
  },
  scheduled: {
    label: 'Planned Workout',
    shortLabel: 'Planned',
    dotClass: 'border border-[#d8d7d1]/75 bg-transparent',
    badgeClass: 'border-white/25 bg-white/[0.06] text-[#e5e4de]',
    Icon: Clock,
  },
  missed: {
    label: 'Missed Workout',
    shortLabel: 'Missed',
    dotClass: 'bg-[#7a7974]/70 ring-1 ring-[#a9a8a2]/50',
    badgeClass: 'border-white/20 bg-white/[0.04] text-[#b8b7b1] border-dashed',
    Icon: RotateCcw,
  },
  cancelled: {
    label: 'Cancelled',
    shortLabel: 'Cancelled',
    dotClass: 'bg-[#4f4e4a] ring-1 ring-white/20',
    badgeClass: 'border-white/15 bg-black/30 text-[#8f8e89] line-through',
    Icon: X,
  },
  rest: {
    label: 'Rest Day',
    shortLabel: 'Rest',
    dotClass: 'bg-[#94938d]/45',
    badgeClass: 'border-white/14 bg-white/[0.03] text-[#c7c6c0]',
    Icon: Moon,
  },
  recovery: {
    label: 'Active Recovery',
    shortLabel: 'Recovery',
    dotClass: 'bg-[#c4c3bd]/55',
    badgeClass: 'border-white/18 bg-white/[0.05] text-[#d6d5cf]',
    Icon: Sparkles,
  },
  partial: {
    label: 'Partial Session',
    shortLabel: 'Partial',
    dotClass: 'bg-[#cfcec9]/65',
    badgeClass: 'border-white/22 bg-white/[0.05] text-[#dcdbd6]',
    Icon: Minus,
  },
  unplanned: {
    label: 'No Session Planned',
    shortLabel: 'Open',
    dotClass: 'bg-transparent',
    badgeClass: 'border-white/10 bg-transparent text-[var(--text-muted)]',
    Icon: Minus,
  },
};

export const DayStatusBadge: React.FC<{ status: DisplayDayStatus }> = ({ status }) => {
  const meta = DAY_STATUS_META[status];
  const Icon = meta.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-normal whitespace-nowrap ${meta.badgeClass}`}
    >
      <Icon className="w-3 h-3 shrink-0" />
      <span>{meta.label}</span>
    </span>
  );
};
