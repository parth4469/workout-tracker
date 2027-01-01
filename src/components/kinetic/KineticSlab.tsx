import React from 'react';
import { motion, type MotionStyle } from 'framer-motion';
import { cn } from '../../utils/cn';
import { EASE_ARCH } from '../../tokens/motion';

export interface KineticSlabProps {
  slabId: string;
  layoutId?: string;
  variant?: 'left-bleed' | 'right-tilt' | 'custom';
  className?: string;
  style?: MotionStyle;
}

/**
 * Architectural perimeter slab (bleed anchors & chamfered backdrop planes).
 * Matches the far-left slab present on both the Landing stage and Training Room frame.
 */
export const KineticSlab: React.FC<KineticSlabProps> = ({
  slabId,
  layoutId,
  variant = 'left-bleed',
  className,
  style,
}) => {
  if (variant === 'right-tilt') {
    return (
      <motion.div
        aria-hidden="true"
        layoutId={layoutId}
        data-slab-id={slabId}
        className={cn(
          'hidden md:block pointer-events-none absolute left-[77.8%] top-[71.1%] w-[29%] h-[36%] z-[var(--k-z-tile-float)]',
          className
        )}
        initial={{ opacity: 0, x: 32, y: 52 }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        transition={{ duration: 1.05, delay: 0.48, ease: EASE_ARCH }}
        style={style}
      >
        <div
          className="w-full h-full rounded-tl-[18px] overflow-hidden kinetic-rim"
          style={{
            transform: 'skewX(-20.6deg) rotate(1.1deg)',
            transformOrigin: 'top left',
            background:
              'radial-gradient(56% 42% at 0% 0%, #444444 0%, #1b1b1b 30%, #121212 66%, #0c0c0c 100%)',
            boxShadow: 'var(--shadow-tile-float)',
            ['--rim-gradient' as string]:
              'linear-gradient(135deg, rgba(255,255,255,0.58) 0%, rgba(255,255,255,0.18) 24%, rgba(255,255,255,0.04) 65%, transparent 100%)',
          }}
        >
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(38% 24% at 0% 0%, rgba(255,255,255,0.18), transparent 72%)',
            }}
          />
          <div className="kinetic-brushed pointer-events-none absolute inset-0 opacity-85" />
          <div className="kinetic-grain pointer-events-none absolute inset-0 opacity-[0.15] mix-blend-soft-light" />
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      aria-hidden="true"
      layoutId={layoutId}
      data-slab-id={slabId}
      className={cn(
        'hidden md:block pointer-events-none absolute top-[14.8%] -left-[0.65%] w-[4.6%] h-[46.5%] rounded-r-[14px] z-[var(--k-z-bleed)] overflow-hidden kinetic-rim',
        className
      )}
      style={{
        background: 'var(--surface-slab)',
        boxShadow: '14px 20px 48px rgba(0, 0, 0, 0.92)',
        ['--rim-gradient' as string]:
          'linear-gradient(180deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.32) 58%, rgba(255,255,255,0.05) 100%)',
        ...style,
      }}
      initial={{ opacity: 0, x: -24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.85, delay: 0.16, ease: EASE_ARCH }}
    >
      <div className="kinetic-brushed pointer-events-none absolute inset-0 opacity-65" />
      <div className="kinetic-grain pointer-events-none absolute inset-0 opacity-[0.11] mix-blend-soft-light" />
    </motion.div>
  );
};
