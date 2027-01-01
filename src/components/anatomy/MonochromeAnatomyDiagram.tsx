import React, { useId } from 'react';
import { AnatomicalMuscle, MuscleActivationLevel } from '../../domain/models/workout';
import { ANATOMICAL_MUSCLES } from '../../domain/engines/anatomyEngine';
import { ANATOMY_ASSETS, AnatomyAssetVariant } from './anatomyAssets';
import { cn } from '../../utils/cn';

export interface MonochromeAnatomyDiagramProps {
  activationMap: Partial<Record<AnatomicalMuscle, MuscleActivationLevel>>;
  view?: 'front' | 'back';
  /** Explicit prepared PNG asset variant. Overrides `view`/`compact` defaults when set. */
  variant?: AnatomyAssetVariant;
  /** Compact mode defaults to torso crops unless lower-body muscles are active on this side. */
  compact?: boolean;
  onSelectMuscle?: (muscle: AnatomicalMuscle) => void;
  selectedMuscle?: AnatomicalMuscle | null;
  /** When true, aligns body-back foot baseline & scale to body-front inside the shared wrapper. */
  matchFullBodyScale?: boolean;
  className?: string;
}

const resolveVariant = (
  view: 'front' | 'back',
  compact: boolean,
  activationMap: Partial<Record<AnatomicalMuscle, MuscleActivationLevel>>,
  explicit?: AnatomyAssetVariant
): AnatomyAssetVariant => {
  if (explicit) return explicit;
  if (!compact) return view === 'front' ? 'body-front' : 'body-back';

  const activeOnView = (Object.keys(activationMap) as AnatomicalMuscle[]).filter(
    (m) => (activationMap[m]?.score ?? 0) > 0 && ANATOMICAL_MUSCLES[m]?.view === view
  );
  const hasLower = activeOnView.some((m) => ANATOMICAL_MUSCLES[m]?.region === 'lower');
  if (hasLower) {
    return view === 'front' ? 'body-front' : 'body-back';
  }
  return view === 'front' ? 'torso-front' : 'torso-back';
};

/**
 * Monochrome image-backed anatomical renderer.
 * Image and SVG highlight overlay share one intrinsic aspect-ratio wrapper and coordinate space
 * (`object-contain object-center` + matching `viewBox` and `preserveAspectRatio="xMidYMid meet"`).
 * Visual presentation only — activation data is supplied deterministically by anatomyEngine.
 */
export const MonochromeAnatomyDiagram: React.FC<MonochromeAnatomyDiagramProps> = ({
  activationMap,
  view = 'front',
  variant: explicitVariant,
  compact = false,
  onSelectMuscle,
  selectedMuscle,
  matchFullBodyScale = true,
  className,
}) => {
  const uid = useId().replace(/:/g, '');
  const resolvedVariant = resolveVariant(view, compact, activationMap, explicitVariant);
  const asset = ANATOMY_ASSETS[resolvedVariant];

  const primaryGradId = `k-anat-primary-${uid}`;
  const secondaryGradId = `k-anat-secondary-${uid}`;

  const getMuscleStyle = (muscle: AnatomicalMuscle) => {
    const info = activationMap[muscle];
    const score = info?.score ?? 0;
    const isPrimary = Boolean(info?.isPrimary) || score >= 60;
    const isSecondary = !isPrimary && score > 0;
    const isSelected = selectedMuscle === muscle;

    if (isPrimary) {
      return {
        fill: `url(#${primaryGradId})`,
        stroke: isSelected ? 'rgba(250,249,245,0.96)' : 'rgba(244,243,238,0.82)',
        strokeWidth: isSelected ? 6 : 3.5,
        opacity: 0.92,
      };
    }
    if (isSecondary) {
      return {
        fill: `url(#${secondaryGradId})`,
        stroke: isSelected ? 'rgba(246,245,242,0.86)' : 'rgba(220,219,214,0.52)',
        strokeWidth: isSelected ? 5 : 2.6,
        opacity: 0.82,
      };
    }
    return {
      fill: 'rgba(255,255,255,0)',
      stroke: isSelected ? 'rgba(246,245,242,0.72)' : 'rgba(255,255,255,0)',
      strokeWidth: isSelected ? 4 : 2,
      opacity: 1,
    };
  };

  const renderGroupProps = (muscle: AnatomicalMuscle) => {
    const s = getMuscleStyle(muscle);
    const meta = ANATOMICAL_MUSCLES[muscle];
    const info = activationMap[muscle];
    const roleLabel =
      info && info.score > 0
        ? info.isPrimary || info.score >= 60
          ? 'primary target'
          : 'secondary target'
        : 'unworked';

    return {
      fill: s.fill,
      stroke: s.stroke,
      strokeWidth: s.strokeWidth,
      strokeLinejoin: 'round' as const,
      opacity: s.opacity,
      className: cn(
        'transition-[fill,stroke,opacity] duration-200 motion-reduce:transition-none',
        onSelectMuscle &&
          'cursor-pointer outline-none hover:fill-white/[0.12] focus-visible:fill-white/[0.16] focus-visible:stroke-[#f5f4ef]/90'
      ),
      role: onSelectMuscle ? 'button' : undefined,
      tabIndex: onSelectMuscle ? 0 : undefined,
      'aria-label': onSelectMuscle ? `${meta.label} (${roleLabel})` : undefined,
      'aria-pressed': onSelectMuscle ? selectedMuscle === muscle : undefined,
      onKeyDown: onSelectMuscle
        ? (event: React.KeyboardEvent<SVGGElement>) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              onSelectMuscle(muscle);
            }
          }
        : undefined,
      onClick: onSelectMuscle ? () => onSelectMuscle(muscle) : undefined,
    };
  };

  const transformStyle =
    matchFullBodyScale && asset.wrapperTransform
      ? { transform: asset.wrapperTransform, transformOrigin: '50% 100%' }
      : undefined;

  return (
    <div
      className={cn('relative mx-auto shrink-0 max-w-full select-none', className)}
      style={{
        aspectRatio: `${asset.width} / ${asset.height}`,
      }}
    >
      {/* Shared image + overlay coordinate wrapper: both scale and align identically */}
      <div className="relative h-full w-full" style={transformStyle}>
        <img
          src={asset.src}
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          className="pointer-events-none absolute inset-0 h-full w-full object-contain object-center opacity-[0.58] brightness-[0.84] contrast-[1.06]"
        />

        <svg
          viewBox={`0 0 ${asset.width} ${asset.height}`}
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label={`Anatomical ${asset.label} muscular focus diagram`}
          className="absolute inset-0 h-full w-full"
        >
          <defs>
            {/* Primary target: restrained Kinetic luminous silver */}
            <linearGradient id={primaryGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f5f4ef" stopOpacity="0.48" />
              <stop offset="55%" stopColor="#d2d1cb" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#9c9b96" stopOpacity="0.24" />
            </linearGradient>

            {/* Secondary target: softer brushed silver */}
            <linearGradient id={secondaryGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#deddd8" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#8c8b86" stopOpacity="0.14" />
            </linearGradient>
          </defs>

          {asset.availableMuscles.map((muscle) => {
            const musclePaths = asset.paths[muscle];
            if (!musclePaths?.length) return null;
            return (
              <g key={muscle} data-muscle={muscle} {...renderGroupProps(muscle)}>
                {musclePaths.map((d, idx) => (
                  <path key={idx} d={d} />
                ))}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
