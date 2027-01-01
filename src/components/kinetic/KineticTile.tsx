import React from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';
import { cn } from '../../utils/cn';
import { TILE_ENTER_VARIANTS } from '../../tokens/motion';

export type KineticTileSurface = 'graphite' | 'obsidian' | 'elevated' | 'inset';
export type KineticTileElevation = 'flat' | 'back' | 'front' | 'float' | 'workspace';
export type KineticTileRim = 'default' | 'subtle' | 'bright' | 'none';
export type KineticTileSlotRole =
  | 'hero'
  | 'primary'
  | 'secondary'
  | 'metric'
  | 'sequence'
  | 'anatomy'
  | 'recent'
  | 'panel';

const SURFACE_MAP: Record<KineticTileSurface, string> = {
  graphite: 'var(--surface-graphite)',
  obsidian: 'var(--surface-obsidian)',
  elevated: 'var(--surface-elevated)',
  inset: 'var(--surface-inset)',
};

const ELEVATION_MAP: Record<KineticTileElevation, string> = {
  flat: 'none',
  back: 'var(--shadow-tile-back)',
  front: 'var(--shadow-tile-front)',
  float: 'var(--shadow-tile-float)',
  workspace: 'var(--shadow-tile-workspace)',
};

const RIM_MAP: Record<Exclude<KineticTileRim, 'none'>, string> = {
  default: 'var(--rim-default)',
  subtle: 'var(--rim-subtle)',
  bright: 'var(--rim-bright)',
};

export interface KineticTileProps extends Omit<HTMLMotionProps<'div'>, 'children'> {
  /** Stable identifier for spatial choreography & automated layout inspection */
  tileId: string;
  /** Optional Framer Motion shared layout identity across routes/stages */
  layoutId?: string;
  /** Semantic architectural role within a SectionStage */
  slotRole?: KineticTileSlotRole;
  surface?: KineticTileSurface;
  elevation?: KineticTileElevation;
  rim?: KineticTileRim;
  /** Upper-left anodized metallic corner sheen */
  specularBloom?: boolean;
  /** Subtle diagonal facet light catch (matches Training Room primary session tile) */
  diagonalFacet?: boolean;
  interactive?: boolean;
  animateEntrance?: boolean;
  entranceIndex?: number;
  grainOpacity?: number;
  brushedOpacity?: number;
  contentClassName?: string;
  children?: React.ReactNode;
}

/**
 * KineticTile separates outer architectural geometry/layout identity from inner content.
 * Material layers live inside an isolated decorative skin so future shared-element transforms
 * can scale/reposition tiles without clipping foreground controls or distorting text.
 */
export const KineticTile = React.forwardRef<HTMLDivElement, KineticTileProps>(
  (
    {
      tileId,
      layoutId,
      slotRole = 'panel',
      surface = 'graphite',
      elevation = 'workspace',
      rim = 'default',
      specularBloom = false,
      diagonalFacet = false,
      interactive = false,
      animateEntrance = true,
      entranceIndex = 0,
      grainOpacity = 0.12,
      brushedOpacity = 0.65,
      className,
      contentClassName,
      style,
      children,
      initial,
      animate,
      variants,
      custom,
      ...rest
    },
    ref
  ) => {
    const resolvedInitial = initial ?? (animateEntrance ? 'initial' : undefined);
    const resolvedAnimate = animate ?? (animateEntrance ? 'animate' : undefined);
    const resolvedVariants = variants ?? (animateEntrance ? TILE_ENTER_VARIANTS : undefined);

    return (
      <motion.div
        ref={ref}
        layoutId={layoutId}
        data-tile-id={tileId}
        data-tile-role={slotRole}
        data-tile-surface={surface}
        initial={resolvedInitial}
        animate={resolvedAnimate}
        variants={resolvedVariants}
        custom={custom ?? entranceIndex}
        className={cn(
          'relative rounded-[var(--tile-radius)]',
          rim !== 'none' && 'kinetic-rim',
          interactive && 'kinetic-tile-interactive',
          className
        )}
        style={{
          background: SURFACE_MAP[surface],
          boxShadow: ELEVATION_MAP[elevation],
          ...(rim !== 'none' ? { ['--rim-gradient' as string]: RIM_MAP[rim] } : {}),
          ...style,
        }}
        {...rest}
      >
        {/* Decorative anodized metal skin layer (clipped cleanly to tile radius) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] overflow-hidden"
        >
          {specularBloom && (
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(48% 28% at 2% 0%, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.06) 46%, transparent 78%)',
              }}
            />
          )}

          {diagonalFacet && (
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(132deg, transparent 54%, rgba(255,255,255,0.045) 54.4%, rgba(255,255,255,0.012) 68%, transparent 82%)',
              }}
            />
          )}

          <div
            className="kinetic-brushed absolute inset-0"
            style={{ opacity: brushedOpacity }}
          />
          <div
            className="kinetic-grain absolute inset-0 mix-blend-soft-light"
            style={{ opacity: grainOpacity }}
          />
        </div>

        {/* Interactive foreground content */}
        <div className={cn('relative z-10 h-full', contentClassName)}>{children}</div>
      </motion.div>
    );
  }
);

KineticTile.displayName = 'KineticTile';
