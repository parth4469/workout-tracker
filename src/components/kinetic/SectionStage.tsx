import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../utils/cn';
import { WORKSPACE_STAGE_VARIANTS } from '../../tokens/motion';

export interface SectionStageProps {
  /** Stable stage ID for route/scroll boundary choreography */
  stageId: string;
  eyebrow?: string;
  title: React.ReactNode;
  subtitle?: string;
  actionSlot?: React.ReactNode;
  actionSlotClassName?: string;
  /** Tighten vertical spacing and fluid title scale for above-the-fold dense stages */
  compact?: boolean;
  className?: string;
  children: React.ReactNode;
}

/**
 * Consistent stage boundary establishing KINETIC's workspace editorial header
 * (eyebrow + hairline rule, light editorial display title, subtitle) above modular tile layouts.
 */
export const SectionStage: React.FC<SectionStageProps> = ({
  stageId,
  eyebrow,
  title,
  subtitle,
  actionSlot,
  actionSlotClassName,
  compact = false,
  className,
  children,
}) => {
  return (
    <motion.section
      data-stage-id={stageId}
      variants={WORKSPACE_STAGE_VARIANTS}
      initial="initial"
      animate="animate"
      className={cn(
        'relative z-[var(--k-z-content)] w-full mx-auto px-4 min-[390px]:px-5 sm:px-8 md:px-[var(--stage-gutter-desktop)]',
        compact ? 'pt-3.5 pb-2 md:pt-2.5 md:pb-1' : 'pt-4 pb-5 md:pt-5 md:pb-3',
        className
      )}
    >
      <header
        className={cn(
          'flex flex-col md:flex-row md:items-end md:justify-between gap-3',
          compact ? 'mb-4 md:mb-3' : 'mb-6 md:mb-5 md:gap-4'
        )}
      >
        <div className="min-w-0 flex-1">
          {eyebrow && (
            <div className={cn('flex items-center gap-3 sm:gap-4 min-w-0', compact ? 'mb-1.5' : 'mb-2.5 md:mb-3')}>
              <span className="text-[10px] sm:text-[11px] font-normal uppercase tracking-[0.22em] sm:tracking-[var(--k-track-eyebrow)] text-[var(--text-muted)] truncate leading-none">
                {eyebrow}
              </span>
              <span
                aria-hidden="true"
                className="h-px w-12 sm:w-24 shrink-0"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(248,246,240,0.42) 0%, rgba(248,246,240,0.05) 100%)',
                }}
              />
            </div>
          )}

          <h1
            className={cn(
              'font-light tracking-[var(--k-track-tight)] text-[var(--text-primary)]',
              compact
                ? 'text-[1.75rem] sm:text-[2.1rem] md:text-[clamp(1.65rem,2.6vw,2.45rem)] leading-[0.98]'
                : 'text-[1.95rem] sm:text-[2.75rem] md:text-[3.35rem] lg:text-[3.75rem] leading-[0.96]'
            )}
          >
            {title}
          </h1>

          {subtitle && (
            <p
              className={cn(
                'font-light text-[var(--k-silver-500)] max-w-[54ch] leading-relaxed',
                compact
                  ? 'mt-1.5 text-[13px] sm:text-[13px] md:leading-[1.3]'
                  : 'mt-2 text-[13.5px] sm:text-[15px] md:mt-2.5 md:leading-[1.42]'
              )}
            >
              {subtitle}
            </p>
          )}
        </div>

        {actionSlot && (
          <div className={cn('shrink-0 flex items-center gap-3', actionSlotClassName)}>
            {actionSlot}
          </div>
        )}
      </header>

      {children}
    </motion.section>
  );
};
