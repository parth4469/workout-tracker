import React, { useId } from 'react';

/**
 * Infinite-receding 3D perspective floor plane with progressive depth-of-field
 * blur (crisp foreground layer blended seamlessly into a Gaussian-blurred
 * horizon layer), zero hard cutoff masks, a nested focal pinpoint glow, and a
 * luminous sweeping silver-white trajectory arc.
 */
export const TelemetryPerspectiveGrid: React.FC = () => {
  const uid = useId().replace(/:/g, '');
  const floorTop = 114;
  const floorBottom = 380;
  const axisX = 52;
  const focalY = 188; // Nested organically inside the fading upper-mid plane

  // Perspective rays spanning from upper horizon (y=114) to bottom edge (y=380)
  const floorRays = [
    { xTop: 18, xBot: -84 },
    { xTop: 26, xBot: -50 },
    { xTop: 35, xBot: -16 },
    { xTop: 43, xBot: 18 },
    { xTop: 52, xBot: 52 },
    { xTop: 61, xBot: 86 },
    { xTop: 69, xBot: 120 },
    { xTop: 78, xBot: 154 },
    { xTop: 86, xBot: 188 },
  ];

  // 15 horizontal depth rows spaced exponentially closer toward the horizon (t^2.2)
  const rowCount = 14;
  const horizontalYs = Array.from({ length: rowCount + 1 }, (_, i) => {
    const t = Math.pow(i / rowCount, 2.2);
    return floorTop + (floorBottom - floorTop) * t;
  });

  const renderGridLines = (strokeColor: string) => (
    <g stroke={strokeColor} strokeWidth="0.75">
      {floorRays.map((ray, idx) => (
        <line
          key={`ray-${idx}`}
          x1={ray.xTop}
          y1={floorTop}
          x2={ray.xBot}
          y2={floorBottom}
        />
      ))}
      {horizontalYs.map((y, idx) => (
        <line key={`row-${idx}`} x1="-20" y1={y} x2="155" y2={y} />
      ))}
    </g>
  );

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 select-none">
      <svg
        viewBox="0 0 600 380"
        preserveAspectRatio="none"
        className="h-full w-full"
      >
        <defs>
          {/* Soft horizontal edge fade toward left tile border & right overlap */}
          <linearGradient id={`${uid}-hfade`} x1="0%" y1="0%" x2="26%" y2="0%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.06" />
            <stop offset="22%" stopColor="#ffffff" stopOpacity="0.72" />
            <stop offset="46%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="86%" stopColor="#ffffff" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>

          {/* Foreground crisp layer vertical mask: crisp in lower 40%, dissolves before mid */}
          <linearGradient id={`${uid}-fg-vfade`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="48%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="60%" stopColor="#ffffff" stopOpacity="0.35" />
            <stop offset="74%" stopColor="#ffffff" stopOpacity="0.88" />
            <stop offset="90%" stopColor="#ffffff" stopOpacity="0.75" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.22" />
          </linearGradient>

          {/* Horizon blurred layer vertical mask: zero hard edge, fades smoothly to 0% well before y=114 */}
          <linearGradient id={`${uid}-bg-vfade`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="32%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="38%" stopColor="#ffffff" stopOpacity="0.03" />
            <stop offset="45%" stopColor="#ffffff" stopOpacity="0.15" />
            <stop offset="53%" stopColor="#ffffff" stopOpacity="0.4" />
            <stop offset="62%" stopColor="#ffffff" stopOpacity="0.75" />
            <stop offset="74%" stopColor="#ffffff" stopOpacity="0.45" />
            <stop offset="88%" stopColor="#ffffff" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>

          <mask id={`${uid}-hmask`}>
            <rect x="0" y="0" width="600" height="380" fill={`url(#${uid}-hfade)`} />
          </mask>
          <mask id={`${uid}-fg-mask`}>
            <rect x="0" y="0" width="600" height="380" fill={`url(#${uid}-fg-vfade)`} />
          </mask>
          <mask id={`${uid}-bg-mask`}>
            <rect x="0" y="0" width="600" height="380" fill={`url(#${uid}-bg-vfade)`} />
          </mask>

          <filter id={`${uid}-horizon-blur`} x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="1.65" />
          </filter>

          {/* Horizontally elongated elliptical focal glow */}
          <radialGradient id={`${uid}-focal-ellipse`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.54" />
            <stop offset="34%" stopColor="#ffffff" stopOpacity="0.22" />
            <stop offset="72%" stopColor="#ffffff" stopOpacity="0.05" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>

          {/* Sweeping luminous trajectory arc gradient */}
          <linearGradient
            id={`${uid}-arc-luminous`}
            x1="8"
            y1="352"
            x2="108"
            y2="226"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="26%" stopColor="#d8d8d4" stopOpacity="0.2" />
            <stop offset="68%" stopColor="#f0efea" stopOpacity="0.68" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.96" />
          </linearGradient>

          <filter id={`${uid}-arc-glow`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="1.6" />
          </filter>
        </defs>

        <g mask={`url(#${uid}-hmask)`}>
          {/* Layer 1: Far/Horizon Blurred Depth-of-Field Grid */}
          <g mask={`url(#${uid}-bg-mask)`} filter={`url(#${uid}-horizon-blur)`}>
            {renderGridLines('rgba(255, 255, 255, 0.2)')}
          </g>

          {/* Layer 2: Crisp Near/Foreground Grid */}
          <g mask={`url(#${uid}-fg-mask)`}>
            {renderGridLines('rgba(255, 255, 255, 0.165)')}
          </g>
        </g>

        {/* Nested Horizon Focal Pinpoint Glow inside fading upper-mid plane */}
        <ellipse
          cx={axisX}
          cy={focalY}
          rx="34"
          ry="7.5"
          fill={`url(#${uid}-focal-ellipse)`}
        />
        <ellipse
          cx={axisX}
          cy={focalY}
          rx="14"
          ry="4"
          fill={`url(#${uid}-focal-ellipse)`}
        />
        <circle cx={axisX} cy={focalY} r="1.8" fill="#ffffff" fillOpacity="0.95" />

        {/* Sleek Sweeping Silver-White Trajectory Arc */}
        <path
          d="M 10 352 C 32 308, 60 264, 110 226"
          fill="none"
          stroke={`url(#${uid}-arc-luminous)`}
          strokeWidth="3.2"
          strokeOpacity="0.3"
          filter={`url(#${uid}-arc-glow)`}
          strokeLinecap="round"
        />
        <path
          d="M 10 352 C 32 308, 60 264, 110 226"
          fill="none"
          stroke={`url(#${uid}-arc-luminous)`}
          strokeWidth="1.35"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};
