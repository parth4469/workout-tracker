import React from 'react';

export interface MetricCalloutProps {
  label: string;
  value: string | number;
  unit?: string;
  delta?: {
    value: string | number;
    positive?: boolean;
    neutral?: boolean;
    label?: string;
  };
  subtext?: string;
  className?: string;
}

export const MetricCallout: React.FC<MetricCalloutProps> = ({
  label,
  value,
  unit,
  delta,
  subtext,
  className = '',
}) => {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="text-[11px] font-mono uppercase tracking-widest text-neutral-500 select-none">
        {label}
      </div>
      <div className="flex items-baseline gap-1.5 flex-wrap">
        <span className="text-2xl sm:text-3xl font-semibold tracking-tight text-white font-mono">
          {value}
        </span>
        {unit && (
          <span className="text-xs font-mono text-neutral-500 uppercase tracking-wider">
            {unit}
          </span>
        )}
      </div>
      {delta && (
        <div className="flex items-center gap-1 text-[11px] font-mono">
          <span
            className={
              delta.neutral
                ? 'text-neutral-400'
                : delta.positive
                ? 'text-emerald-400'
                : 'text-rose-400'
            }
          >
            {delta.positive && '+'}
            {delta.value}
          </span>
          {delta.label && <span className="text-neutral-500">{delta.label}</span>}
        </div>
      )}
      {subtext && <div className="text-[11px] text-neutral-500 font-mono">{subtext}</div>}
    </div>
  );
};
