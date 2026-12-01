import React from 'react';

export interface BrandLogoProps {
  /**
   * - 'badge': Dark metallic squircle container with hairline border (navbar, app icons, onboarding, settings)
   * - 'mark': Clean transparent geometric 'A' emblem directly over dark surfaces
   */
  variant?: 'badge' | 'mark';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  decorative?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps['size']>, string> = {
  xs: 'w-5 h-5',
  sm: 'w-7 h-7',
  md: 'w-8 h-8 sm:w-9 sm:h-9',
  lg: 'w-11 h-11',
  xl: 'w-14 h-14',
};

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'badge',
  size = 'md',
  className = '',
  decorative = false,
}) => {
  const src = variant === 'badge' ? '/apexfit-icon-192.png' : '/apexfit-logo.png';
  const radiusClass = variant === 'badge' ? 'rounded-[9px]' : '';

  return (
    <img
      src={src}
      alt={decorative ? '' : 'ApexFit'}
      aria-hidden={decorative ? true : undefined}
      draggable={false}
      decoding="async"
      className={`${SIZE_CLASSES[size]} ${radiusClass} object-contain shrink-0 select-none ${className}`}
    />
  );
};
