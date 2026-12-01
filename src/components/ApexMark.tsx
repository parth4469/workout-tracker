import React, { useId, useState, useRef, useEffect } from 'react';

export interface ApexMarkProps {
  size?: 'sm' | 'md' | 'lg' | 'responsive';
  interactive?: boolean;
  onActivateEasterEgg?: () => void;
  className?: string;
  grade?: string;
  progress?: number;
  progressLabel?: string;
  statusText?: string;
  adherence?: number;
  streak?: number;
  prCount?: number;
  sessionsCount?: number;
  hasActiveWorkout?: boolean;
  onModeChange?: (mode: 'index' | 'session' | 'consistency' | 'records') => void;
}

type TelemetryLens = 'index' | 'session' | 'consistency' | 'records';

const LENSES: TelemetryLens[] = ['index', 'session', 'consistency', 'records'];
const RING_RADIUS = 54;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const QUADRANT_RADIUS = 63;
const QUADRANT_CIRCUMFERENCE = 2 * Math.PI * QUADRANT_RADIUS;

export const ApexMark: React.FC<ApexMarkProps> = ({
  size = 'responsive',
  interactive = true,
  onActivateEasterEgg,
  className = '',
  grade = 'A',
  progress = 0,
  progressLabel = 'SESSION',
  adherence = 0,
  streak = 0,
  prCount = 0,
  sessionsCount = 0,
  hasActiveWorkout = false,
  onModeChange,
}) => {
  const componentId = useId().replace(/:/g, '');
  const [lensIndex, setLensIndex] = useState(0);
  const [isPressed, setIsPressed] = useState(false);
  const [rotationOffset, setRotationOffset] = useState(0);
  const [isPeakOutput, setIsPeakOutput] = useState(false);

  const tapCountRef = useRef(0);
  const tapTimerRef = useRef<number | undefined>(undefined);
  const peakTimerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    return () => {
      window.clearTimeout(tapTimerRef.current);
      window.clearTimeout(peakTimerRef.current);
    };
  }, []);

  const currentLens = LENSES[lensIndex];
  const sessionPct = Math.max(0, Math.min(100, Math.round(progress)));
  const adherencePct = Math.max(0, Math.min(100, Math.round(adherence)));

  // Composite Apex Performance Index (Performance -> Progression -> Achievement -> Consistency)
  const apexIndex = Math.min(
    100,
    Math.round(
      (sessionsCount > 0 ? 22 : 12) +
        adherencePct * 0.36 +
        sessionPct * 0.24 +
        Math.min(10, streak) * 1.1 +
        Math.min(7, prCount) * 1.0
    )
  );

  // Determine how many of the 4 pillars are illuminated
  const activePillars = [
    sessionsCount > 0 || hasActiveWorkout, // 1. Performance active
    sessionPct > 0 || hasActiveWorkout, // 2. Progression logged
    prCount > 0, // 3. Achievement unlocked
    adherencePct >= 50 || streak >= 2, // 4. Consistency built
  ];

  // Dynamic ring arc percentage driven by the active lens
  const ringValue =
    currentLens === 'index'
      ? apexIndex
      : currentLens === 'session'
      ? sessionPct
      : currentLens === 'consistency'
      ? adherencePct
      : Math.min(100, Math.max(18, prCount * 14));

  const clampedRing = Math.max(4, Math.min(100, ringValue));
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - clampedRing / 100);

  // Orbital satellite node coordinates along RING_RADIUS
  const nodeAngleRad = ((-90 + (clampedRing / 100) * 360) * Math.PI) / 180;
  const nodeX = 70 + RING_RADIUS * Math.cos(nodeAngleRad);
  const nodeY = 70 + RING_RADIUS * Math.sin(nodeAngleRad);

  const handleActivate = () => {
    setIsPressed(true);
    window.setTimeout(() => setIsPressed(false), 150);

    const nextIdx = (lensIndex + 1) % LENSES.length;
    setLensIndex(nextIdx);
    setRotationOffset(prev => prev + 90);
    if (onModeChange) onModeChange(LENSES[nextIdx]);

    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate?.(8);
    }

    tapCountRef.current += 1;
    window.clearTimeout(tapTimerRef.current);
    if (tapCountRef.current >= 5) {
      tapCountRef.current = 0;
      setIsPeakOutput(true);
      window.clearTimeout(peakTimerRef.current);
      peakTimerRef.current = window.setTimeout(() => setIsPeakOutput(false), 4500);
      return;
    }
    tapTimerRef.current = window.setTimeout(() => {
      tapCountRef.current = 0;
    }, 2200);
  };

  const sizeClass =
    size === 'sm'
      ? 'w-24 h-24'
      : size === 'md'
      ? 'w-28 h-28'
      : size === 'lg'
      ? 'w-44 h-44 sm:w-52 sm:h-52 md:w-64 md:h-64'
      : 'w-28 h-28 sm:w-36 sm:h-36 md:w-44 md:h-44';

  // Readout copy per lens
  const lensReadout = (() => {
    switch (currentLens) {
      case 'session':
        return {
          label: hasActiveWorkout ? 'LIVE SET PROGRESS' : progressLabel,
          value: sessionPct > 0 ? `${sessionPct}%` : hasActiveWorkout ? 'ACTIVE' : 'READY',
        };
      case 'consistency':
        return {
          label: streak > 0 ? `${streak}D STREAK` : 'ADHERENCE',
          value: `${adherencePct}%`,
        };
      case 'records':
        return {
          label: 'PERSONAL RECORDS',
          value: prCount > 0 ? `${prCount} PR${prCount === 1 ? '' : 'S'}` : 'BASELINE',
        };
      case 'index':
      default:
        return {
          label: isPeakOutput ? 'PEAK PROTOCOL' : hasActiveWorkout ? 'LIVE INDEX' : 'APEX INDEX',
          value: `${apexIndex}`,
        };
    }
  })();

  // 24 bezel calibration ticks
  const ticks = Array.from({ length: 24 }, (_, idx) => {
    const angle = (idx * 15 * Math.PI) / 180;
    const isMajor = idx % 6 === 0;
    const rOuter = 49.5;
    const rInner = isMajor ? 45.5 : 47.5;
    return {
      id: idx,
      isMajor,
      x1: 70 + rOuter * Math.cos(angle),
      y1: 70 + rOuter * Math.sin(angle),
      x2: 70 + rInner * Math.cos(angle),
      y2: 70 + rInner * Math.sin(angle),
    };
  });

  // 4 Outer Pillar Arcs (66deg sweep + 24deg gap per quadrant = 90deg)
  const quadrantArcLen = QUADRANT_CIRCUMFERENCE * (66 / 360);
  const quadrantGapLen = QUADRANT_CIRCUMFERENCE - quadrantArcLen;

  return (
    <div
      className={`apex-instrument ${sizeClass} ${isPressed ? 'is-pressed' : ''} ${
        hasActiveWorkout ? 'is-live' : ''
      } ${isPeakOutput ? 'is-peak' : ''} ${className}`}
      role="button"
      tabIndex={0}
      aria-label={`ApexFit ${grade}+ Performance Instrument. ${lensReadout.label}: ${lensReadout.value}. Activate to cycle metrics.`}
      title="Tap to cycle Performance → Session → Adherence → Records"
      onClick={handleActivate}
      onKeyDown={event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          handleActivate();
        }
      }}
    >
      <svg viewBox="0 0 140 140" className="apex-mark-svg" aria-hidden="true">
        <defs>
          <radialGradient id={`apex-core-${componentId}`} cx="38%" cy="32%" r="74%">
            <stop offset="0%" stopColor="#26292d" />
            <stop offset="62%" stopColor="#101215" />
            <stop offset="100%" stopColor="#07080a" />
          </radialGradient>
          <linearGradient id={`apex-ring-${componentId}`} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#059669" />
            <stop offset="55%" stopColor="#10b981" />
            <stop offset="100%" stopColor="#6ee7b7" />
          </linearGradient>
          <filter id={`apex-node-glow-${componentId}`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="1.6" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Layer 1: 4 Outer Pillar Arcs (Performance / Progression / Achievement / Consistency) */}
        {activePillars.map((lit, idx) => (
          <circle
            key={idx}
            cx="70"
            cy="70"
            r={QUADRANT_RADIUS}
            fill="none"
            stroke={lit || isPeakOutput ? 'rgba(52, 211, 153, 0.55)' : 'rgba(255, 255, 255, 0.08)'}
            strokeWidth={lit ? '1.35' : '0.8'}
            strokeLinecap="round"
            strokeDasharray={`${quadrantArcLen} ${quadrantGapLen}`}
            transform={`rotate(${-123 + idx * 90} 70 70)`}
            className="transition-colors duration-300"
          />
        ))}

        {/* Layer 2: Precision Progress Track & Active Emerald Arc */}
        <circle className="apex-mark-ring-track" cx="70" cy="70" r={RING_RADIUS} />
        <circle
          className="apex-mark-ring-value"
          cx="70"
          cy="70"
          r={RING_RADIUS}
          stroke={`url(#apex-ring-${componentId})`}
          strokeDasharray={RING_CIRCUMFERENCE}
          strokeDashoffset={strokeDashoffset}
          transform="rotate(-90 70 70)"
        />

        {/* Layer 3: Kinetic Meridian Ring (Advances cleanly on tap + gently breathes when live) */}
        <g
          className="apex-meridian-group"
          style={{
            transform: `rotate(${rotationOffset}deg)`,
            transformOrigin: '70px 70px',
            transition: 'transform 340ms var(--ease-ui)',
          }}
        >
          {ticks.map(t => (
            <line
              key={t.id}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={t.isMajor ? 'rgba(255, 255, 255, 0.36)' : 'rgba(255, 255, 255, 0.1)'}
              strokeWidth={t.isMajor ? '0.95' : '0.55'}
              strokeLinecap="round"
            />
          ))}
        </g>

        {/* Core Graphite Dial Surface */}
        <circle cx="70" cy="70" r="39" fill={`url(#apex-core-${componentId})`} />
        <circle
          cx="70"
          cy="70"
          r="39"
          fill="none"
          stroke={isPeakOutput ? 'rgba(52, 211, 153, 0.55)' : 'rgba(255, 255, 255, 0.14)'}
          strokeWidth="0.85"
        />

        {/* Cardinal Crosshair Guides */}
        <path
          d="M70 28v4M70 108v4M28 70h4M108 70h4"
          stroke="rgba(255, 255, 255, 0.18)"
          strokeWidth="0.7"
          strokeLinecap="round"
        />

        {/* Luminous Terminal Tip Node */}
        <circle
          cx={nodeX}
          cy={nodeY}
          r="2.4"
          fill="#34d399"
          filter={`url(#apex-node-glow-${componentId})`}
          className="apex-mark-node-dynamic"
        />
        <circle cx={nodeX} cy={nodeY} r="1" fill="#ffffff" />
      </svg>

      {/* Center Grade & Lens Readout */}
      <div className="apex-mark-readout" aria-hidden="true">
        <div className="apex-grade">
          <span>{grade}</span>
          <i>+</i>
        </div>

        <div key={currentLens} className="apex-progress-readout apex-lens-swap">
          <span>{lensReadout.label}</span>
          <strong>{lensReadout.value}</strong>
        </div>

        {/* 4-Lens Mode Indicator Pips */}
        <div className="flex items-center gap-1 mt-1.5" aria-hidden="true">
          {LENSES.map((l, idx) => (
            <span
              key={l}
              className={`rounded-full transition-all duration-200 ${
                idx === lensIndex
                  ? 'w-2.5 h-1 bg-emerald-400'
                  : 'w-1 h-1 bg-white/20'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
