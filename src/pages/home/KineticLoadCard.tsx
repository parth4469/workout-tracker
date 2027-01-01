import React, { useId } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/**
 * Foreground Mini Tile content ("KINETIC LOAD" / 84% / sparkline / progress bar).
 * Counter-transforms the parent slab's `skewX(-20.6deg) rotate(1.1deg)` so all
 * typography, sparkline, and progress bar render cleanly upright inside the
 * visible portion of the bottom-right tilted glassmorphic card.
 */
export const KineticLoadCard: React.FC = () => {
  const uid = useId().replace(/:/g, '');
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      className="relative z-10 h-[76%] w-[75%] select-none"
      style={{
        transform: 'rotate(-1.1deg) skewX(20.6deg)',
        transformOrigin: 'top left',
      }}
    >
      <div className="flex h-full w-full flex-col justify-between pl-[11.5%] pr-[8.5%] pt-[10.5%] pb-[15.5%]">
        {/* Top Row: Label + Light Metric on Left, Dynamic Monochrome Sparkline on Right */}
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[clamp(0.5rem,0.58vw,0.68rem)] font-normal uppercase tracking-[0.08em] text-white/[0.45] leading-none whitespace-nowrap">
              KINETIC LOAD
            </div>
            <div className="mt-1.5 tabular-nums text-[clamp(1.45rem,2.1vw,2.45rem)] font-light tracking-[-0.03em] text-white/[0.92] leading-none">
              84%
            </div>
          </div>

          {/* Monochrome sparkline with deeper dip, plateau & crisp final rise */}
          <div className="relative h-[clamp(34px,4.4vh,50px)] w-[48%] shrink-0">
            <svg
              viewBox="0 0 120 44"
              preserveAspectRatio="none"
              className="h-full w-full overflow-visible"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id={`${uid}-area`} x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                </linearGradient>
                <linearGradient id={`${uid}-line`} x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.28" />
                  <stop offset="35%" stopColor="#ffffff" stopOpacity="0.74" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="0.96" />
                </linearGradient>
              </defs>

              <path
                d="M 2 28 C 12 31, 20 39, 32 37 C 45 34, 54 19, 68 18 C 79 17, 86 22, 97 15 C 107 9, 113 6, 118 4 L 118 43 L 2 43 Z"
                fill={`url(#${uid}-area)`}
              />

              <path
                d="M 2 28 C 12 31, 20 39, 32 37 C 45 34, 54 19, 68 18 C 79 17, 86 22, 97 15 C 107 9, 113 6, 118 4"
                fill="none"
                stroke={`url(#${uid}-line)`}
                strokeWidth="1"
                strokeLinecap="round"
              />

              <circle cx="118" cy="4" r="1.5" fill="#ffffff" fillOpacity="0.92" />
            </svg>
          </div>
        </div>

        {/* Bottom Crisp 2px Progress Bar + Target Reached Caption */}
        <div className="mt-1.5">
          <div className="relative h-[2px] w-full rounded-full bg-white/[0.12]">
            <motion.div
              className="h-full rounded-full"
              style={{
                width: '84%',
                backgroundColor: 'rgba(255, 255, 255, 0.92)',
                boxShadow: '0 0 8px rgba(255, 255, 255, 0.35)',
              }}
              initial={prefersReducedMotion ? false : { width: '0%' }}
              animate={{ width: '84%' }}
              transition={{ duration: 1.0, delay: 0.72, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>

          <div className="mt-2 text-[clamp(0.48rem,0.54vw,0.62rem)] font-normal uppercase tracking-[0.08em] text-white/[0.45] leading-none">
            TARGET REACHED
          </div>
        </div>
      </div>
    </div>
  );
};
