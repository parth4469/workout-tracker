import React, { useEffect, useState } from 'react';

interface AtmosphericBackgroundProps {
  imageUrl?: string;
  mobileImageUrl?: string;
  variant?: 'home' | 'secondary';
}

export const AtmosphericBackground: React.FC<AtmosphericBackgroundProps> = ({
  imageUrl = '/monochrome-orbital-terrain.png',
  mobileImageUrl = '/mobile-curved-horizon.png',
  variant = 'home',
}) => {
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    // Check if user prefers reduced motion
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    let ticking = false;

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setScrollY(window.scrollY);
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Subtle 5% parallax movement, max clamped to avoid excessive displacement
  const parallaxOffset = Math.min(scrollY * 0.05, 50);

  return (
    <div
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* DESKTOP BACKGROUND (min-width: 769px) */}
      <div
        className={`hidden md:block orbital-terrain-layer absolute inset-0 ${
          variant === 'secondary' ? 'secondary-terrain-layer' : 'desktop-orbital-terrain'
        }`}
        style={{
          backgroundImage: `url('${imageUrl}')`,
          transform: `translate3d(0, -${parallaxOffset}px, 0)`,
        }}
      />

      {/* MOBILE PORTRAIT BACKGROUND (max-width: 768px) */}
      <div
        className={`block md:hidden mobile-curved-horizon-layer absolute inset-0 ${
          variant === 'secondary' ? 'mobile-secondary-horizon' : ''
        }`}
        style={{
          backgroundImage: `url('${mobileImageUrl}')`,
          transform: `translate3d(0, -${parallaxOffset * 0.4}px, 0)`,
        }}
      />

      {/* ATMOSPHERIC GRADIENTS & RADIAL SHADOWS */}
      <div
        className={`hidden md:block absolute inset-0 pointer-events-none ${
          variant === 'secondary' ? 'secondary-atmosphere' : 'orbital-atmosphere'
        }`}
      />
      <div
        className={`block md:hidden absolute inset-0 pointer-events-none ${
          variant === 'secondary' ? 'mobile-secondary-atmosphere' : 'mobile-orbital-atmosphere'
        }`}
      />

      {/* SUBTLE SYSTEM GRID */}
      {variant === 'home' && (
        <div className="orbital-grid absolute inset-0 pointer-events-none" />
      )}
    </div>
  );
};
