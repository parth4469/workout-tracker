/**
 * KINETIC Motion Grammar
 * Follows GPU-composited transform/opacity discipline and architectural ease curves.
 */

export const EASE_ARCH = [0.16, 1, 0.3, 1] as const;
export const EASE_UI = [0.23, 1, 0.32, 1] as const;
export const EASE_IN_OUT = [0.77, 0, 0.175, 1] as const;
export const EASE_DRAWER = [0.32, 0.72, 0, 1] as const;

export const DURATIONS = {
  press: 0.14,
  ui: 0.2,
  panel: 0.26,
  modal: 0.32,
  arch: 0.95,
} as const;

export const SPRING_SPATIAL = {
  type: 'spring' as const,
  stiffness: 280,
  damping: 32,
  mass: 0.9,
};

export const WORKSPACE_STAGE_VARIANTS = {
  initial: { opacity: 0.96, y: 6 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.18, ease: EASE_UI },
  },
  exit: {
    opacity: 0,
    y: -4,
    transition: { duration: DURATIONS.press, ease: EASE_UI },
  },
};

export const TILE_ENTER_VARIANTS = {
  initial: { opacity: 0.92, y: 8, scale: 0.992 },
  animate: (index = 0) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.24,
      delay: Math.min(index * 0.03, 0.12),
      ease: EASE_ARCH,
    },
  }),
};
