import React from 'react';

export interface SectionHeaderProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  description,
  action,
  className = '',
}) => {
  return (
    <div className={`flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-3 border-b border-neutral-900 ${className}`}>
      <div>
        <h2 className="text-base sm:text-lg font-semibold tracking-tight text-white">
          {title}
        </h2>
        {description && (
          <p className="text-xs text-neutral-400 mt-0.5 max-w-2xl">{description}</p>
        )}
      </div>
      {action && <div className="shrink-0 self-start sm:self-auto">{action}</div>}
    </div>
  );
};
