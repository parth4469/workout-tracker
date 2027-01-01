import React from 'react';
import {
  PulseWaveIcon,
  StackedLayersIcon,
  AscendingBarsIcon,
  InfinityLoopIcon,
} from '../FeatureIcons';
import { cn } from '../../utils/cn';

const FEATURE_ITEMS = [
  { id: 'personalized', label: 'Personalized Training', Icon: PulseWaveIcon },
  { id: 'adaptive', label: 'Adaptive Programs', Icon: StackedLayersIcon },
  { id: 'realtime', label: 'Real-Time Progress', Icon: AscendingBarsIcon },
  { id: 'lifetime', label: 'Built for Life', Icon: InfinityLoopIcon },
] as const;

export interface FeatureStripProps {
  variant?: 'landing' | 'workspace';
  className?: string;
}

/**
 * Shared 4-pillar architectural footer strip anchored by specular hairline top ridge
 * and subtle vertical separators.
 */
export const FeatureStrip: React.FC<FeatureStripProps> = ({
  variant = 'workspace',
  className,
}) => {
  return (
    <footer
      className={cn(
        'relative z-[var(--k-z-strip)] w-full shrink-0',
        variant === 'landing' ? 'md:h-[18.07%] md:min-h-[82px]' : 'hidden md:block py-3',
        className
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-0 h-px"
        style={{ background: 'var(--strip-top-ridge)' }}
      />

      <div className="relative w-full h-full px-6 sm:px-8 md:px-[var(--stage-gutter-desktop)] grid grid-cols-2 lg:grid-cols-4 items-center gap-y-4">
        {FEATURE_ITEMS.map(({ id, label, Icon }, idx) => (
          <div
            key={id}
            className={cn(
              'flex items-center gap-3',
              idx > 0 && 'lg:border-l lg:border-[var(--strip-divider)] lg:pl-8'
            )}
          >
            <Icon className="w-[17px] h-[17px] text-[#dcdbd6] shrink-0" />
            <span className="text-[13px] font-normal tracking-[0.005em] text-[#e0dfda] whitespace-nowrap">
              {label}
            </span>
          </div>
        ))}
      </div>
    </footer>
  );
};
