import React from 'react';
import { CalendarDayStatus } from '../types/workout';

interface HeatmapDay {
  date: string;
  dayOfWeek: number;
  status: CalendarDayStatus;
  workoutCount: number;
  volume: number;
  durationMinutes: number;
  tooltip: string;
}

interface YearlyHeatmapProps {
  weeks: { days: HeatmapDay[] }[];
  onSelectDate?: (date: string) => void;
}

export const YearlyHeatmap: React.FC<YearlyHeatmapProps> = ({ weeks, onSelectDate }) => {
  const getCellColor = (day: HeatmapDay) => {
    switch (day.status) {
      case 'completed':
        if (day.volume > 1000 || day.durationMinutes > 45) return 'bg-white border-white';
        if (day.volume > 500 || day.durationMinutes > 30) return 'bg-neutral-300 border-neutral-300';
        return 'bg-neutral-500 border-neutral-500';
      case 'partial':
        return 'bg-neutral-600 border-neutral-500';
      case 'missed':
        return 'bg-rose-900/60 border-rose-800/80';
      case 'recovery':
        return 'bg-neutral-700 border-neutral-600';
      case 'rest':
        return 'bg-neutral-800 border-neutral-700';
      case 'unplanned':
      default:
        return 'bg-[#121215] border-neutral-900 hover:border-neutral-700';
    }
  };

  const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div className="w-full overflow-x-auto pb-2 scrollbar-thin select-none">
      <div className="min-w-[700px] space-y-3">
        <div className="flex gap-1.5 items-start">
          {/* Day of week labels */}
          <div className="flex flex-col gap-1 pr-2 pt-0.5 text-[9px] font-mono text-neutral-500">
            {dayLabels.map((label, idx) => (
              <span key={label} className="h-3 leading-3">
                {idx % 2 === 1 ? label : ''}
              </span>
            ))}
          </div>

          {/* Grid of 52 weeks */}
          <div className="flex gap-1 flex-1">
            {weeks.map((week, wIdx) => (
              <div key={wIdx} className="flex flex-col gap-1">
                {week.days.map(day => (
                  <button
                    key={day.date}
                    type="button"
                    onClick={() => onSelectDate?.(day.date)}
                    title={day.tooltip}
                    className={`w-3 h-3 rounded-[2px] border transition-transform hover:scale-125 focus:scale-125 focus:outline-none cursor-pointer ${getCellColor(
                      day
                    )}`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center justify-between text-[11px] font-mono text-neutral-500 pt-3 border-t border-neutral-900">
          <span>52-Week Training Consistency</span>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-white border border-white" />
              <span>Heavy</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-neutral-400 border border-neutral-400" />
              <span>Trained</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-neutral-800 border border-neutral-700" />
              <span>Rest/Recovery</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-rose-900/60 border border-rose-800/80" />
              <span>Missed</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[#121215] border border-neutral-900" />
              <span>Empty</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
