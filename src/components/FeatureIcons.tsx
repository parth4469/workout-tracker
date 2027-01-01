import React from 'react';

interface IconProps {
  className?: string;
}

export const PulseWaveIcon: React.FC<IconProps> = ({ className = 'w-[22px] h-[22px]' }) => (
  <svg
    viewBox="0 0 22 22"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.45}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M2 11.5h3.6l2.3-5.8 3.6 10.4 2.7-6.8 1.8 2.2H20" />
  </svg>
);

export const StackedLayersIcon: React.FC<IconProps> = ({ className = 'w-[22px] h-[22px]' }) => (
  <svg
    viewBox="0 0 22 22"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.38}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M11 3.5L18.2 7.4 11 11.3 3.8 7.4 11 3.5Z" />
    <path d="M3.8 11L11 14.9 18.2 11" />
    <path d="M3.8 14.6L11 18.5 18.2 14.6" />
  </svg>
);

export const AscendingBarsIcon: React.FC<IconProps> = ({ className = 'w-[22px] h-[22px]' }) => (
  <svg
    viewBox="0 0 22 22"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.45}
    strokeLinecap="round"
    className={className}
    aria-hidden="true"
  >
    <line x1="3.8" y1="17" x2="3.8" y2="13.8" />
    <line x1="7.4" y1="17" x2="7.4" y2="12" />
    <line x1="11" y1="17" x2="11" y2="9.8" />
    <line x1="14.6" y1="17" x2="14.6" y2="7.5" />
    <line x1="18.2" y1="17" x2="18.2" y2="5" />
  </svg>
);

export const InfinityLoopIcon: React.FC<IconProps> = ({ className = 'w-[22px] h-[22px]' }) => (
  <svg
    viewBox="0 0 22 22"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.45}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M7.9 14.4c-2 0-3.5-1.5-3.5-3.4s1.5-3.4 3.5-3.4c2.3 0 3.9 6.8 6.2 6.8 2 0 3.5-1.5 3.5-3.4s-1.5-3.4-3.5-3.4c-2.3 0-3.9 6.8-6.2 6.8Z" />
  </svg>
);

export const ArrowUpRightThin: React.FC<IconProps> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg
    viewBox="0 0 14 14"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.35}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M4.25 9.75L9.75 4.25" />
    <path d="M5.25 4.25H9.75V8.75" />
  </svg>
);
