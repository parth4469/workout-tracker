import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export type TelemetryMode = 'velocity' | 'force' | 'power';

interface CalloutConfig {
  label: string;
  value: string;
  u: number;
  dx: number;
  dy: number;
  elbow: number;
}

interface ModeProfile {
  id: TelemetryMode;
  tabLabel: string;
  metricLabel: string;
  baseValue: number;
  jitterAmp: number;
  formatValue: (v: number) => string;
  baseline: number;
  a1: number;
  c1: number;
  w1: number;
  a2: number;
  c2: number;
  w2: number;
  a3: number;
  c3: number;
  w3: number;
  callouts: [CalloutConfig, CalloutConfig, CalloutConfig];
}

const MODE_PROFILES: Record<TelemetryMode, ModeProfile> = {
  velocity: {
    id: 'velocity',
    tabLabel: 'VELOCITY',
    metricLabel: 'CURRENT VELOCITY',
    baseValue: 2.84,
    jitterAmp: 0.02,
    formatValue: (v) => `${v.toFixed(2)} m/s`,
    baseline: 212,
    a1: 110,
    c1: 0.275,
    w1: 0.092,
    a2: 68,
    c2: 0.52,
    w2: 0.09,
    a3: 148,
    c3: 0.755,
    w3: 0.098,
    callouts: [
      { label: 'FORM PRECISION:', value: '98.4%', u: 0.145, dx: 22, dy: 28, elbow: 14 },
      { label: 'PEAK VELOCITY:', value: '2.64 m/s', u: 0.275, dx: 18, dy: -26, elbow: 14 },
      { label: 'PEAK OUTPUT:', value: '642 W', u: 0.755, dx: 16, dy: -18, elbow: 10 },
    ],
  },
  force: {
    id: 'force',
    tabLabel: 'FORCE',
    metricLabel: 'CURRENT FORCE',
    baseValue: 1420,
    jitterAmp: 6,
    formatValue: (v) => `${Math.round(v).toLocaleString('en-US')} N`,
    baseline: 214,
    a1: 124,
    c1: 0.255,
    w1: 0.106,
    a2: 74,
    c2: 0.505,
    w2: 0.096,
    a3: 136,
    c3: 0.745,
    w3: 0.106,
    callouts: [
      { label: 'FORCE SYMMETRY:', value: '96.8%', u: 0.14, dx: 22, dy: 28, elbow: 14 },
      { label: 'PEAK IMPULSE:', value: '1,385 N', u: 0.255, dx: 18, dy: -24, elbow: 14 },
      { label: 'RFD PEAK:', value: '4,820 N/s', u: 0.745, dx: 16, dy: -18, elbow: 10 },
    ],
  },
  power: {
    id: 'power',
    tabLabel: 'POWER',
    metricLabel: 'CURRENT POWER',
    baseValue: 642,
    jitterAmp: 4,
    formatValue: (v) => `${Math.round(v)} W`,
    baseline: 216,
    a1: 96,
    c1: 0.295,
    w1: 0.084,
    a2: 58,
    c2: 0.535,
    w2: 0.084,
    a3: 160,
    c3: 0.765,
    w3: 0.09,
    callouts: [
      { label: 'MECHANICAL EFF:', value: '94.2%', u: 0.155, dx: 22, dy: 28, elbow: 14 },
      { label: 'AVG POWER:', value: '518 W', u: 0.295, dx: 18, dy: -26, elbow: 14 },
      { label: 'PEAK OUTPUT:', value: '684 W', u: 0.765, dx: 16, dy: -18, elbow: 10 },
    ],
  },
};

const TIMELINE_TICKS = [
  { label: '0.0s', pct: 0 },
  { label: '1.2s', pct: 25 },
  { label: '2.4s', pct: 50 },
  { label: '3.6s', pct: 75 },
  { label: '4.8s', pct: 100 },
] as const;

// 8 phase-shifted harmonic contours (0.24 -> 0.05) visible in both peaks and center trough
const HARMONIC_LAYERS = [
  { scale: 0.94, phaseOffset: -0.022, twist: 2.2, opacity: 0.24 },
  { scale: 0.85, phaseOffset: 0.015, twist: 3.0, opacity: 0.21 },
  { scale: 0.76, phaseOffset: -0.013, twist: 3.7, opacity: 0.18 },
  { scale: 0.67, phaseOffset: 0.028, twist: 4.4, opacity: 0.15 },
  { scale: 0.58, phaseOffset: 0.04, twist: 5.0, opacity: 0.12 },
  { scale: 0.49, phaseOffset: 0.052, twist: 5.6, opacity: 0.095 },
  { scale: 0.4, phaseOffset: 0.064, twist: 6.1, opacity: 0.07 },
  { scale: 0.31, phaseOffset: 0.076, twist: 6.6, opacity: 0.05 },
] as const;

// 3 detached tangent micro-arcs hugging slopes & ending in tiny 2px white dots
const TANGENT_ARCS = [
  { uStart: 0.075, uEnd: 0.195, liftStart: 5, liftEnd: 15 },
  { uStart: 0.565, uEnd: 0.675, liftStart: -8, liftEnd: -4 },
  { uStart: 0.685, uEnd: 0.742, liftStart: 8, liftEnd: 13 },
] as const;

const CHART_W = 640;
const CHART_H = 340;
const SAMPLE_COUNT = 88;

interface WaveParams {
  baseline: number;
  a1: number;
  c1: number;
  w1: number;
  a2: number;
  c2: number;
  w2: number;
  a3: number;
  c3: number;
  w3: number;
}

function evalWaveY(u: number, t: number, p: WaveParams): number {
  const g1 = p.a1 * Math.exp(-((u - p.c1) * (u - p.c1)) / (2 * p.w1 * p.w1));
  const g2 = p.a2 * Math.exp(-((u - p.c2) * (u - p.c2)) / (2 * p.w2 * p.w2));
  const g3 = p.a3 * Math.exp(-((u - p.c3) * (u - p.c3)) / (2 * p.w3 * p.w3));

  const tail = u > 0.86 ? Math.sin(((u - 0.86) / 0.14) * (Math.PI * 0.5)) * 11 : 0;
  const envelope = Math.sin(u * Math.PI);
  const breath =
    (Math.sin(u * 8.2 - t * 1.45) * 4.0 + Math.cos(u * 4.4 + t * 0.95) * 2.4) * envelope;

  return p.baseline - g1 + g2 - g3 + tail + breath;
}

function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? i : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

export interface MotionTelemetryCardProps {
  compact?: boolean;
}

export const MotionTelemetryCard: React.FC<MotionTelemetryCardProps> = ({ compact = false }) => {
  const uid = useId().replace(/:/g, '');
  const prefersReducedMotion = useReducedMotion();

  const [activeMode, setActiveMode] = useState<TelemetryMode>('velocity');
  const [displayMetric, setDisplayMetric] = useState<string>(
    MODE_PROFILES.velocity.formatValue(MODE_PROFILES.velocity.baseValue)
  );

  const profile = MODE_PROFILES[activeMode];

  const targetParamsRef = useRef<WaveParams>({ ...MODE_PROFILES.velocity });
  const currentParamsRef = useRef<WaveParams>({ ...MODE_PROFILES.velocity });

  const primaryPathRef = useRef<SVGPathElement | null>(null);
  const areaPathRef = useRef<SVGPathElement | null>(null);
  const outerGlowPathRef = useRef<SVGPathElement | null>(null);
  const innerGlowPathRef = useRef<SVGPathElement | null>(null);
  const tangentPathRefs = useRef<Array<SVGPathElement | null>>([]);
  const tangentDotRefs = useRef<Array<SVGCircleElement | null>>([]);
  const tangentHaloRefs = useRef<Array<SVGCircleElement | null>>([]);
  const harmonicRefs = useRef<Array<SVGPathElement | null>>([]);
  const calloutNodeRefs = useRef<Array<HTMLDivElement | null>>([]);
  const calloutsRef = useRef(profile.callouts);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const playheadRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const next = MODE_PROFILES[activeMode];
    targetParamsRef.current = {
      baseline: next.baseline,
      a1: next.a1,
      c1: next.c1,
      w1: next.w1,
      a2: next.a2,
      c2: next.c2,
      w2: next.w2,
      a3: next.a3,
      c3: next.c3,
      w3: next.w3,
    };
    calloutsRef.current = next.callouts;
    setDisplayMetric(next.formatValue(next.baseValue));
  }, [activeMode]);

  // Subtle realistic micro-fluctuation on the live top-right readout
  useEffect(() => {
    if (prefersReducedMotion) return;
    const currentProfile = MODE_PROFILES[activeMode];
    let step = 0;
    const offsets = [0, 0.45, -0.35, 0.7, -0.2, 0.25, -0.55];

    const intervalId = window.setInterval(() => {
      step = (step + 1) % offsets.length;
      const jitter = offsets[step] * currentProfile.jitterAmp;
      setDisplayMetric(currentProfile.formatValue(currentProfile.baseValue + jitter));
    }, 1350);

    return () => window.clearInterval(intervalId);
  }, [activeMode, prefersReducedMotion]);

  // 60fps phase-shifted 3D ribbon mesh, luminous wave, tangent arcs & scrubber
  useEffect(() => {
    let rafId = 0;
    const startTime = performance.now();

    const renderFrame = (now: number) => {
      const elapsedSec = prefersReducedMotion ? 0 : (now - startTime) / 1000;

      const cur = currentParamsRef.current;
      const tgt = targetParamsRef.current;
      const lerpAlpha = prefersReducedMotion ? 1 : 0.1;

      cur.baseline += (tgt.baseline - cur.baseline) * lerpAlpha;
      cur.a1 += (tgt.a1 - cur.a1) * lerpAlpha;
      cur.c1 += (tgt.c1 - cur.c1) * lerpAlpha;
      cur.w1 += (tgt.w1 - cur.w1) * lerpAlpha;
      cur.a2 += (tgt.a2 - cur.a2) * lerpAlpha;
      cur.c2 += (tgt.c2 - cur.c2) * lerpAlpha;
      cur.w2 += (tgt.w2 - cur.w2) * lerpAlpha;
      cur.a3 += (tgt.a3 - cur.a3) * lerpAlpha;
      cur.c3 += (tgt.c3 - cur.c3) * lerpAlpha;
      cur.w3 += (tgt.w3 - cur.w3) * lerpAlpha;

      const primaryPoints: Array<{ x: number; y: number }> = [];
      for (let i = 0; i <= SAMPLE_COUNT; i++) {
        const u = i / SAMPLE_COUNT;
        const x = u * CHART_W;
        const y = evalWaveY(u, elapsedSec, cur);
        primaryPoints.push({ x, y });
      }
      const primaryD = buildSmoothPath(primaryPoints);
      if (primaryPathRef.current) primaryPathRef.current.setAttribute('d', primaryD);
      if (outerGlowPathRef.current) outerGlowPathRef.current.setAttribute('d', primaryD);
      if (innerGlowPathRef.current) innerGlowPathRef.current.setAttribute('d', primaryD);
      if (areaPathRef.current) {
        areaPathRef.current.setAttribute('d', `${primaryD} L ${CHART_W} ${CHART_H} L 0 ${CHART_H} Z`);
      }

      // 8 phase-shifted harmonic contours weaving clearly inside peaks and center trough
      for (let k = 0; k < HARMONIC_LAYERS.length; k++) {
        const pathEl = harmonicRefs.current[k];
        if (!pathEl) continue;
        const layer = HARMONIC_LAYERS[k];
        const pts: Array<{ x: number; y: number }> = [];
        for (let i = 0; i <= SAMPLE_COUNT; i++) {
          const u = i / SAMPLE_COUNT;
          const x = u * CHART_W;
          const env = Math.sin(u * Math.PI);
          const uShifted = Math.min(1, Math.max(0, u + layer.phaseOffset * env));
          const dyShifted = evalWaveY(uShifted, elapsedSec, cur) - cur.baseline;
          const ampFactor = Math.min(1, Math.abs(dyShifted) / 84);
          const twistWave =
            Math.sin(u * 6.0 - elapsedSec * 1.15 + k * 0.6) * layer.twist * ampFactor;

          const y = cur.baseline + dyShifted * layer.scale + twistWave;
          pts.push({ x, y });
        }
        pathEl.setAttribute('d', buildSmoothPath(pts));
      }

      // 3 crisp detached tangent micro-arcs ending in tiny 2px white dots
      for (let a = 0; a < TANGENT_ARCS.length; a++) {
        const arc = TANGENT_ARCS[a];
        const arcPts: Array<{ x: number; y: number }> = [];
        const steps = 14;
        for (let i = 0; i <= steps; i++) {
          const r = i / steps;
          const u = arc.uStart + r * (arc.uEnd - arc.uStart);
          const x = u * CHART_W;
          const lift = arc.liftStart + r * (arc.liftEnd - arc.liftStart);
          const y = evalWaveY(u, elapsedSec, cur) - lift;
          arcPts.push({ x, y });
        }
        const arcPath = tangentPathRefs.current[a];
        const arcDot = tangentDotRefs.current[a];
        const arcHalo = tangentHaloRefs.current[a];
        if (arcPath) arcPath.setAttribute('d', buildSmoothPath(arcPts));
        if (arcPts.length > 0) {
          const end = arcPts[arcPts.length - 1];
          if (arcDot) {
            arcDot.setAttribute('cx', end.x.toFixed(2));
            arcDot.setAttribute('cy', end.y.toFixed(2));
          }
          if (arcHalo) {
            arcHalo.setAttribute('cx', end.x.toFixed(2));
            arcHalo.setAttribute('cy', end.y.toFixed(2));
          }
        }
      }

      // Pin callout nodes to live curve coordinates
      const activeCallouts = calloutsRef.current;
      for (let c = 0; c < activeCallouts.length; c++) {
        const nodeEl = calloutNodeRefs.current[c];
        if (!nodeEl) continue;
        const cfg = activeCallouts[c];
        const cy = evalWaveY(cfg.u, elapsedSec, cur);
        nodeEl.style.left = `${(cfg.u * 100).toFixed(2)}%`;
        nodeEl.style.top = `${((cy / CHART_H) * 100).toFixed(2)}%`;
      }

      // Smooth looping timeline scrubber
      const loopCycle = 8.4;
      const scrubberProgress = prefersReducedMotion
        ? 0.312
        : (0.312 + elapsedSec / loopCycle) % 1;
      const pct = `${(scrubberProgress * 100).toFixed(2)}%`;
      if (progressBarRef.current) progressBarRef.current.style.width = pct;
      if (playheadRef.current) playheadRef.current.style.left = pct;

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [prefersReducedMotion]);

  // 5 primary vertical hairlines locked to ticks + 4 subtle mid-interval subdivisions
  const primaryVerticalXs = useMemo(() => [0.5, 160, 320, 480, 639.5], []);
  const subVerticalXs = useMemo(() => [80, 240, 400, 560], []);
  // 5 evenly spaced horizontal hairlines forming crisp rectangular cells
  const horizontalGridYs = useMemo(() => [52, 112, 172, 232, 292], []);

  const modes: TelemetryMode[] = ['velocity', 'force', 'power'];

  return (
    <div
      className={
        compact
          ? 'relative z-10 flex h-full w-full flex-col justify-between px-4 py-3.5 select-none'
          : 'relative z-10 flex h-full w-full flex-col justify-between pl-[5.4%] pr-[8.4%] pt-[4.4%] pb-[6.6%] select-none'
      }
    >
      {/* Top Telemetry Header & Live Readout */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left: Live Status + Mode Tabs */}
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-2 w-2 items-center justify-center shrink-0">
              {!prefersReducedMotion && (
                <motion.span
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-white"
                  animate={{ scale: [1, 2.1, 1], opacity: [0.55, 0, 0.55] }}
                  transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                />
              )}
              <span
                className="relative h-[5px] w-[5px] rounded-full bg-white"
                style={{ boxShadow: '0 0 7px rgba(255, 255, 255, 0.95)' }}
              />
            </span>
            <span
              className={
                compact
                  ? 'font-mono text-[8.5px] font-normal uppercase tracking-[0.08em] text-white/[0.64] truncate'
                  : 'font-mono text-[clamp(0.55rem,0.66vw,0.74rem)] font-normal uppercase tracking-[0.08em] text-white/[0.64] whitespace-nowrap'
              }
            >
              MOTION TELEMETRY // REAL-TIME
            </span>
          </div>

          {/* Interactive Tabs */}
          <div
            role="tablist"
            aria-label="Motion telemetry metric mode"
            className={compact ? 'mt-2 flex items-center gap-1.5' : 'mt-3 flex items-center gap-2'}
          >
            {modes.map((modeKey) => {
              const item = MODE_PROFILES[modeKey];
              const isActive = activeMode === modeKey;
              return (
                <button
                  key={modeKey}
                  role="tab"
                  type="button"
                  aria-selected={isActive}
                  onClick={() => setActiveMode(modeKey)}
                  className={
                    compact
                      ? `relative rounded-full px-2.5 py-[2.5px] text-[8.5px] font-normal uppercase tracking-[0.08em] transition-all duration-200 cursor-pointer ${
                          isActive
                            ? 'border border-white/60 bg-white/[0.10] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                            : 'border border-white/[0.14] bg-white/[0.015] text-white/[0.45] hover:border-white/25 hover:text-white/[0.78]'
                        }`
                      : `relative rounded-full px-4 py-[4px] text-[clamp(0.52rem,0.58vw,0.68rem)] font-normal uppercase tracking-[0.08em] transition-all duration-200 cursor-pointer ${
                          isActive
                            ? 'border border-white/60 bg-white/[0.10] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                            : 'border border-white/[0.13] bg-white/[0.015] text-white/[0.45] hover:border-white/25 hover:text-white/[0.78]'
                        }`
                  }
                >
                  {item.tabLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Top-Right: Clean Light Tabular Readout + 2-Tier Label */}
        <div className="shrink-0 text-right">
          <div
            className={
              compact
                ? 'tabular-nums text-[19px] font-light tracking-[-0.025em] text-white/[0.92] leading-none'
                : 'tabular-nums text-[clamp(1.3rem,1.98vw,2.28rem)] font-light tracking-[-0.025em] text-white/[0.92] leading-none'
            }
          >
            {displayMetric}
          </div>
          <div
            className={
              compact
                ? 'mt-1 text-[8px] font-normal uppercase tracking-[0.08em] text-white/[0.48]'
                : 'mt-1.5 text-[clamp(0.49rem,0.56vw,0.64rem)] font-normal uppercase tracking-[0.08em] text-white/[0.48]'
            }
          >
            {profile.metricLabel}
          </div>
        </div>
      </div>

      {/* Center Animated Telemetry Visualization */}
      <div className={compact ? 'relative my-1.5 flex-1 min-h-0' : 'relative my-2 flex-1 min-h-0'}>
        {/* Layer 1: Crisp Structured Cartesian Coordinate Grid Behind Waveform */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            maskImage:
              'radial-gradient(96% 92% at 50% 50%, rgba(0,0,0,1) 54%, rgba(0,0,0,0.48) 85%, transparent 100%)',
            WebkitMaskImage:
              'radial-gradient(96% 92% at 50% 50%, rgba(0,0,0,1) 54%, rgba(0,0,0,0.48) 85%, transparent 100%)',
          }}
        >
          <svg
            viewBox={`0 0 ${CHART_W} ${CHART_H}`}
            preserveAspectRatio="none"
            className="h-full w-full"
          >
            {/* Mid-interval vertical subdivisions */}
            {subVerticalXs.map((vx, i) => (
              <line
                key={`sub-${i}`}
                x1={vx}
                y1="8"
                x2={vx}
                y2={CHART_H - 8}
                stroke="rgba(255, 255, 255, 0.045)"
                strokeWidth="0.75"
              />
            ))}

            {/* 5 primary vertical hairlines locked to 0.0s..4.8s */}
            {primaryVerticalXs.map((vx, i) => (
              <line
                key={`pri-${i}`}
                x1={vx}
                y1="8"
                x2={vx}
                y2={CHART_H - 8}
                stroke="rgba(255, 255, 255, 0.1)"
                strokeWidth="0.9"
              />
            ))}

            {/* 5 evenly spaced horizontal hairlines */}
            {horizontalGridYs.map((hy, i) => (
              <line
                key={`hor-${i}`}
                x1="0"
                y1={hy}
                x2={CHART_W}
                y2={hy}
                stroke={
                  i === 2 ? 'rgba(255, 255, 255, 0.11)' : 'rgba(255, 255, 255, 0.09)'
                }
                strokeWidth="0.85"
              />
            ))}
          </svg>
        </div>

        {/* Layer 2: Edge-Faded Luminous Waveform, 3D Ribbons & Tangent Micro-Arcs */}
        <svg
          viewBox={`0 0 ${CHART_W} ${CHART_H}`}
          preserveAspectRatio="none"
          className="relative z-10 h-full w-full overflow-visible"
          role="img"
          aria-label={`${profile.tabLabel} motion telemetry waveform`}
        >
          <defs>
            <filter id={`${uid}-glow-wide`} x="-10%" y="-30%" width="120%" height="160%">
              <feGaussianBlur stdDeviation="4.5" />
            </filter>
            <filter id={`${uid}-glow-tight`} x="-10%" y="-25%" width="120%" height="150%">
              <feGaussianBlur stdDeviation="1.6" />
            </filter>

            {/* Horizontal edge fade mask so only extreme 0.0s & 4.8s tails taper */}
            <linearGradient id={`${uid}-edge-fade-grad`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="6%" stopColor="#ffffff" stopOpacity="0.85" />
              <stop offset="16%" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="84%" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="94%" stopColor="#ffffff" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
            <mask id={`${uid}-edge-fade-mask`}>
              <rect x="0" y="0" width={CHART_W} height={CHART_H} fill={`url(#${uid}-edge-fade-grad)`} />
            </mask>

            {/* Luminous white energy across both peaks AND center trough, tapering softly at extreme tails */}
            <linearGradient id={`${uid}-wave-stroke`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.22" />
              <stop offset="10%" stopColor="#ffffff" stopOpacity="0.72" />
              <stop offset="27.5%" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="52%" stopColor="#ffffff" stopOpacity="0.94" />
              <stop offset="75.5%" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="90%" stopColor="#ffffff" stopOpacity="0.68" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.2" />
            </linearGradient>

            {/* Peak & trough luminous glow */}
            <linearGradient id={`${uid}-peak-glow-stroke`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="15%" stopColor="#ffffff" stopOpacity="0.32" />
              <stop offset="27.5%" stopColor="#ffffff" stopOpacity="0.95" />
              <stop offset="52%" stopColor="#ffffff" stopOpacity="0.78" />
              <stop offset="75.5%" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="88%" stopColor="#ffffff" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>

            <linearGradient id={`${uid}-wave-area`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.065" />
              <stop offset="50%" stopColor="#ffffff" stopOpacity="0.02" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>

            <linearGradient id={`${uid}-tangent-stroke`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="45%" stopColor="#ffffff" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.38" />
            </linearGradient>
          </defs>

          <g mask={`url(#${uid}-edge-fade-mask)`}>
            {/* Subtle vertical gradient fill beneath wave */}
            <path ref={areaPathRef} d="" fill={`url(#${uid}-wave-area)`} />

            {/* 8 phase-shifted 3D silk-ribbon contours (0.24 -> 0.05) */}
            <g aria-hidden="true">
              {HARMONIC_LAYERS.map((layer, idx) => (
                <path
                  key={idx}
                  ref={(el) => {
                    harmonicRefs.current[idx] = el;
                  }}
                  d=""
                  fill="none"
                  stroke="#ffffff"
                  strokeOpacity={layer.opacity}
                  strokeWidth="0.65"
                />
              ))}
            </g>

            {/* 3 crisp detached tangent micro-arcs ending in tiny 2px white dots */}
            <g aria-hidden="true">
              {TANGENT_ARCS.map((_, idx) => (
                <g key={idx}>
                  <path
                    ref={(el) => {
                      tangentPathRefs.current[idx] = el;
                    }}
                    d=""
                    fill="none"
                    stroke={`url(#${uid}-tangent-stroke)`}
                    strokeWidth="0.75"
                  />
                  <circle
                    ref={(el) => {
                      tangentHaloRefs.current[idx] = el;
                    }}
                    cx="0"
                    cy="0"
                    r="2.4"
                    fill="#ffffff"
                    fillOpacity="0.2"
                  />
                  <circle
                    ref={(el) => {
                      tangentDotRefs.current[idx] = el;
                    }}
                    cx="0"
                    cy="0"
                    r="1"
                    fill="#ffffff"
                    fillOpacity="0.92"
                  />
                </g>
              ))}
            </g>

            {/* Luminous under-glow across peaks & trough */}
            <path
              ref={outerGlowPathRef}
              d=""
              fill="none"
              stroke={`url(#${uid}-peak-glow-stroke)`}
              strokeOpacity="0.18"
              strokeWidth="4.5"
              filter={`url(#${uid}-glow-wide)`}
            />
            <path
              ref={innerGlowPathRef}
              d=""
              fill="none"
              stroke={`url(#${uid}-peak-glow-stroke)`}
              strokeOpacity="0.32"
              strokeWidth="2.1"
              filter={`url(#${uid}-glow-tight)`}
            />

            {/* Razor-sharp 1.5px primary waveform */}
            <path
              ref={primaryPathRef}
              d=""
              fill="none"
              stroke={`url(#${uid}-wave-stroke)`}
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </g>
        </svg>

        {/* Layer 3: Concentric Target Callout Nodes & Razor-Thin Leader Lines */}
        {!compact && (
          <div className="pointer-events-none absolute inset-0 z-20">
            {profile.callouts.map((callout, idx) => {
              const svgW = Math.abs(callout.dx) + callout.elbow;
              const svgH = Math.abs(callout.dy);
              const isDown = callout.dy > 0;
              const endY = isDown ? svgH : 0;
              const startY = isDown ? 0 : svgH;

              return (
                <div
                  key={callout.label}
                  ref={(el) => {
                    calloutNodeRefs.current[idx] = el;
                  }}
                  className="absolute"
                  style={{
                    left: `${(callout.u * 100).toFixed(2)}%`,
                    top: '50%',
                  }}
                >
                  {/* Concentric Target Ring (core r=2.5, tight optical glow r=9, outer ring r=6.5) */}
                  <div className="relative -translate-x-1/2 -translate-y-1/2 flex items-center justify-center">
                    <svg
                      width="24"
                      height="24"
                      viewBox="-12 -12 24 24"
                      className="overflow-visible"
                      aria-hidden="true"
                    >
                      <defs>
                        <radialGradient id={`${uid}-target-bloom-${idx}`}>
                          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
                          <stop offset="42%" stopColor="#ffffff" stopOpacity="0.28" />
                          <stop offset="72%" stopColor="#ffffff" stopOpacity="0.09" />
                          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                        </radialGradient>
                      </defs>
                      <circle cx="0" cy="0" r="9" fill={`url(#${uid}-target-bloom-${idx})`} />
                      <circle cx="0" cy="0" r="11.5" fill={`url(#${uid}-target-bloom-${idx})`} fillOpacity="0.45" />
                      {!prefersReducedMotion ? (
                        <motion.circle
                          cx="0"
                          cy="0"
                          r="6.5"
                          fill="none"
                          stroke="rgba(255, 255, 255, 0.48)"
                          strokeWidth="1"
                          animate={{ r: [6.3, 7.5, 6.3], strokeOpacity: [0.56, 0.28, 0.56] }}
                          transition={{
                            duration: 2.6,
                            delay: idx * 0.45,
                            repeat: Infinity,
                            ease: 'easeInOut',
                          }}
                        />
                      ) : (
                        <circle
                          cx="0"
                          cy="0"
                          r="6.5"
                          fill="none"
                          stroke="rgba(255, 255, 255, 0.48)"
                          strokeWidth="1"
                        />
                      )}
                      <circle cx="0" cy="0" r="2.5" fill="#ffffff" />
                    </svg>
                  </div>

                  {/* Razor-thin angled leader line (0.75px) */}
                  <svg
                    width={svgW}
                    height={svgH}
                    viewBox={`0 0 ${svgW} ${svgH}`}
                    className="absolute left-0 overflow-visible"
                    style={{
                      top: isDown ? 0 : -svgH,
                    }}
                  >
                    <path
                      d={`M 0 ${startY} L ${callout.dx} ${endY} L ${svgW} ${endY}`}
                      fill="none"
                      stroke="rgba(255, 255, 255, 0.38)"
                      strokeWidth="0.75"
                    />
                  </svg>

                  {/* 2-Tier Callout Typography */}
                  <div
                    className="absolute whitespace-nowrap"
                    style={{
                      left: svgW + 6,
                      top: isDown ? svgH - 6 : -svgH - 7,
                    }}
                  >
                    <div className="font-mono text-[clamp(0.52rem,0.6vw,0.7rem)] font-normal uppercase tracking-[0.07em] text-white/[0.48] leading-tight">
                      {callout.label}
                    </div>
                    <div className="mt-0.5 tabular-nums text-[clamp(0.72rem,0.84vw,0.96rem)] font-normal tracking-[0.01em] text-white/[0.92] leading-tight">
                      {callout.value}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Timeline Scrubber with Clean Clearance Above Kinetic Load Card */}
      <div className="relative mb-1.5 pt-1">
        <div className="relative">
          <div className="relative h-[1px] w-full bg-white/[0.14]">
            {/* Sleek 1.5px active white progress line */}
            <div
              ref={progressBarRef}
              className="absolute -top-[0.25px] left-0 h-[1.5px] bg-white/[0.92] shadow-[0_0_6px_rgba(255,255,255,0.4)]"
              style={{ width: '31.2%' }}
            />

            {/* Five 1px x 6px timestamp tick marks aligned with vertical gridlines */}
            {TIMELINE_TICKS.map((tick) => (
              <span
                key={tick.label}
                aria-hidden="true"
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-[6px] w-[1px] bg-white/[0.28]"
                style={{ left: `${tick.pct}%` }}
              />
            ))}

            {/* Tight 2px x 10px vertical playhead tick */}
            <div
              ref={playheadRef}
              aria-hidden="true"
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-[10px] w-[2px] rounded-full bg-white shadow-[0_0_6px_rgba(255,255,255,0.75)]"
              style={{ left: '31.2%' }}
            />
          </div>

          {/* Muted Tick Labels */}
          <div className="relative mt-2 h-4">
            {TIMELINE_TICKS.map((tick, idx) => (
              <span
                key={tick.label}
                className={`absolute top-0 font-mono font-normal tabular-nums tracking-[0.06em] ${
                  compact
                    ? 'text-[8.5px] text-white/[0.42]'
                    : 'text-[clamp(0.52rem,0.6vw,0.68rem)] text-white/[0.42]'
                } ${
                  idx === 0
                    ? 'left-0'
                    : idx === TIMELINE_TICKS.length - 1
                    ? 'right-0'
                    : '-translate-x-1/2'
                }`}
                style={idx > 0 && idx < TIMELINE_TICKS.length - 1 ? { left: `${tick.pct}%` } : undefined}
              >
                {tick.label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
