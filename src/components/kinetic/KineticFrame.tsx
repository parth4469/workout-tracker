import React, { useId } from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../utils/cn';
import { publicAsset } from '../../utils/publicAsset';
import { EASE_ARCH } from '../../tokens/motion';

export interface KineticFrameProps {
  /** Polygonal catchlight facet (used on Landing stage) */
  withDiagonalFacet?: boolean;
  /** Ambient flowing monochrome wave image layer shared across core workspace stages */
  ambientWave?: boolean;
  className?: string;
  children: React.ReactNode;
}

/**
 * Global obsidian/graphite studio frame establishing surface continuity,
 * optional ambient wave backdrop, and subtle vertical architectural seam.
 */
export const KineticFrame: React.FC<KineticFrameProps> = ({
  withDiagonalFacet = false,
  ambientWave = false,
  className,
  children,
}) => {
  const waveGradId = useId().replace(/:/g, '');
  return (
    <div
      className={cn(
        'relative min-h-screen w-full bg-[var(--bg-viewport)] text-[var(--text-primary)] flex flex-col justify-between overflow-x-clip',
        className
      )}
    >
      {/* Global Atmospheric Ground */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[var(--k-z-ground)] overflow-hidden"
      >
        <div
          className="absolute inset-0"
          style={{ background: 'var(--bg-ambient-ground)' }}
        />

        {ambientWave && (
          <>
            {/* Desktop widescreen wave backdrop (>= 768px) */}
            <img
              src={publicAsset('/calendar-reference/kinetic-wave-background.png')}
              alt=""
              draggable={false}
              decoding="async"
              className="hidden md:block h-full w-full object-cover object-center opacity-[0.62]"
            />
            {/* Mobile 9:16 contour wave backdrop (< 768px) */}
            <img
              src={publicAsset('/calendar-reference/kinetic-wave-background-mobile.jpg')}
              alt=""
              draggable={false}
              decoding="async"
              className="block md:hidden h-full w-full object-cover object-center opacity-[0.72]"
            />
            <svg
              viewBox="0 0 1440 900"
              preserveAspectRatio="none"
              className="hidden md:block absolute inset-0 h-full w-full opacity-[0.38]"
            >
              <defs>
                <linearGradient id={waveGradId} x1="35%" y1="0%" x2="100%" y2="55%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                  <stop offset="48%" stopColor="#ffffff" stopOpacity="0.06" />
                  <stop offset="76%" stopColor="#ffffff" stopOpacity="0.11" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M 520 340 C 760 220, 1020 115, 1440 90 L 1440 240 C 1100 265, 840 345, 580 420 Z"
                fill={`url(#${waveGradId})`}
              />
            </svg>
            {/* Mobile vertical obsidian scrim preserving crisp silver contours & deep blacks */}
            <div
              className="block md:hidden absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(3,3,4,0.38) 0%, rgba(3,3,4,0.12) 38%, rgba(3,3,4,0.56) 100%)',
              }}
            />
            {/* Desktop vertical obsidian scrim (unchanged) */}
            <div
              className="hidden md:block absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(6,6,6,0.34) 0%, rgba(6,6,6,0.16) 42%, rgba(6,6,6,0.58) 100%)',
              }}
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(125% 105% at 50% 42%, transparent 56%, rgba(7,7,7,0.72) 100%)',
              }}
            />
          </>
        )}

        {/* Subtle left vertical architectural seam matching 3.95% anchor */}
        <div
          className="hidden md:block absolute inset-y-0 left-[3.95%] w-px"
          style={{
            background:
              'linear-gradient(180deg, rgba(255,255,255,0.03) 0%, rgba(255,255,255,0.06) 42%, rgba(255,255,255,0.02) 100%)',
          }}
        />

        {withDiagonalFacet && (
          <motion.svg
            viewBox="0 0 1672 630"
            preserveAspectRatio="none"
            className="hidden md:block absolute top-[15%] left-0 w-full h-[66.93%]"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.2, delay: 0.22, ease: EASE_ARCH }}
          >
            <defs>
              <linearGradient id="kinetic-frame-facet-fill" x1="0.28" y1="0.6" x2="0.46" y2="1">
                <stop offset="0%" stopColor="#141414" stopOpacity="0.96" />
                <stop offset="100%" stopColor="#070707" stopOpacity="1" />
              </linearGradient>
              <linearGradient
                id="kinetic-frame-facet-edge"
                x1="505"
                y1="630"
                x2="742"
                y2="407"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.04" />
                <stop offset="52%" stopColor="#ffffff" stopOpacity="0.34" />
                <stop offset="86%" stopColor="#ffffff" stopOpacity="0.62" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
              </linearGradient>
            </defs>
            <polygon points="505,630 742,407 910,630" fill="url(#kinetic-frame-facet-fill)" />
            <line
              x1="505"
              y1="630"
              x2="742"
              y2="407"
              stroke="url(#kinetic-frame-facet-edge)"
              strokeWidth="1.65"
            />
          </motion.svg>
        )}

        {/* Global fine film patina */}
        <div className="kinetic-grain absolute inset-0 opacity-[0.085] mix-blend-soft-light" />
      </div>

      {children}
    </div>
  );
};
