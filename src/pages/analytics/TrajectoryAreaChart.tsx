import React, { useId, useMemo, useState } from 'react';
import { formatDate, formatNumber } from '../../utils/formatters';

export interface TrajectoryPoint {
  id: string;
  date: string;
  label: string;
  value: number;
  sublabel?: string;
}

export interface TrajectoryAreaChartProps {
  points: TrajectoryPoint[];
  unitLabel: string;
  decimals?: number;
  emptyTitle?: string;
  emptyHint?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
}

/**
 * Custom lightweight monochrome SVG spline/area trajectory chart inspired by
 * Kinetic's Motion Telemetry signature (faint horizontal hairlines, vertical
 * silver-to-transparent fill, glowing white curve, concentric target nodes).
 */
export const TrajectoryAreaChart: React.FC<TrajectoryAreaChartProps> = ({
  points,
  unitLabel,
  decimals = 0,
  emptyTitle = 'No trajectory data yet.',
  emptyHint = 'Complete sessions in this window to unlock trend telemetry.',
  emptyActionLabel,
  onEmptyAction,
}) => {
  const gradId = useId().replace(/:/g, '');
  const glowId = `${gradId}-glow`;
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  const safePoints = useMemo(() => points.filter((p) => Number.isFinite(p.value)), [points]);

  const geom = useMemo(() => {
    if (safePoints.length === 0) return null;

    const W = 720;
    const H = 220;
    const padX = 28;
    const padTop = 24;
    const padBottom = 30;
    const innerW = W - padX * 2;
    const innerH = H - padTop - padBottom;

    const values = safePoints.map((p) => p.value);
    const rawMin = Math.min(...values);
    const rawMax = Math.max(...values);
    const span = rawMax - rawMin;
    const yMin = span > 0 ? Math.max(0, rawMin - span * 0.14) : Math.max(0, rawMin * 0.8);
    const yMax = span > 0 ? rawMax + span * 0.16 : rawMax > 0 ? rawMax * 1.2 : 100;
    const ySpan = Math.max(1e-6, yMax - yMin);

    const coords = safePoints.map((p, idx) => {
      const x =
        safePoints.length === 1
          ? W / 2
          : padX + (idx / (safePoints.length - 1)) * innerW;
      const normY = (p.value - yMin) / ySpan;
      const y = padTop + innerH - normY * innerH;
      return { ...p, x, y };
    });

    // Smooth Catmull-Rom-like cubic Bezier path
    let lineD = '';
    if (coords.length === 1) {
      const pt = coords[0];
      lineD = `M ${Math.max(padX, pt.x - 120)} ${pt.y.toFixed(2)} L ${Math.min(W - padX, pt.x + 120)} ${pt.y.toFixed(2)}`;
    } else {
      lineD = `M ${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)}`;
      for (let i = 0; i < coords.length - 1; i++) {
        const p0 = coords[Math.max(0, i - 1)];
        const p1 = coords[i];
        const p2 = coords[i + 1];
        const p3 = coords[Math.min(coords.length - 1, i + 2)];
        const tension = 0.2;
        const cp1x = p1.x + (p2.x - p0.x) * tension;
        const cp1y = clampCoord(p1.y + (p2.y - p0.y) * tension, padTop, H - padBottom);
        const cp2x = p2.x - (p3.x - p1.x) * tension;
        const cp2y = clampCoord(p2.y - (p3.y - p1.y) * tension, padTop, H - padBottom);
        lineD += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
      }
    }

    const first = coords[0];
    const last = coords[coords.length - 1];
    const baseY = H - padBottom;
    const areaD =
      coords.length === 1
        ? `M ${Math.max(padX, first.x - 120)} ${baseY} L ${Math.max(padX, first.x - 120)} ${first.y.toFixed(2)} L ${Math.min(W - padX, first.x + 120)} ${first.y.toFixed(2)} L ${Math.min(W - padX, first.x + 120)} ${baseY} Z`
        : `${lineD} L ${last.x.toFixed(2)} ${baseY} L ${first.x.toFixed(2)} ${baseY} Z`;

    return { W, H, padX, padTop, padBottom, baseY, coords, lineD, areaD, rawMin, rawMax };
  }, [safePoints]);

  if (!geom || safePoints.length === 0) {
    return (
      <div className="rounded-[14px] border border-dashed border-white/[0.12] bg-white/[0.015] py-12 px-6 text-center space-y-3">
        <p className="text-[14px] font-normal text-[#f2f1ed]">{emptyTitle}</p>
        <p className="text-[12px] font-light text-white/[0.48] max-w-md mx-auto">
          {emptyHint}
        </p>
        {emptyActionLabel && onEmptyAction && (
          <button
            type="button"
            onClick={onEmptyAction}
            className="kinetic-pill-smoked inline-flex items-center gap-2 rounded-full px-4 py-2 text-[12px] text-[#f5f4f0] hover:text-white mt-1"
          >
            <span>{emptyActionLabel}</span>
          </button>
        )}
      </div>
    );
  }

  const clampedIdx =
    activeIdx !== null && activeIdx >= 0 && activeIdx < geom.coords.length
      ? activeIdx
      : geom.coords.length - 1;
  const inspected = geom.coords[clampedIdx];
  const prev = clampedIdx > 0 ? geom.coords[clampedIdx - 1] : null;
  const delta = prev ? roundDelta(inspected.value - prev.value) : null;

  // Pick up to 6 sparse x-axis labels so dates never overlap
  const labelIndices = new Set<number>();
  if (geom.coords.length <= 7) {
    geom.coords.forEach((_, idx) => labelIndices.add(idx));
  } else {
    const step = Math.ceil((geom.coords.length - 1) / 5);
    for (let i = 0; i < geom.coords.length; i += step) labelIndices.add(i);
    labelIndices.add(geom.coords.length - 1);
  }

  return (
    <div className="space-y-3">
      {/* Live Readout Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[11px] border border-white/[0.08] bg-white/[0.02] px-3.5 py-2">
        <div className="flex items-baseline gap-2.5 min-w-0">
          <span className="text-[11px] text-white/[0.5] tabular-nums">
            {formatDate(inspected.date)}
          </span>
          <span className="text-[1.15rem] font-light tabular-nums text-[#f5f4f0]">
            {formatNumber(inspected.value, decimals)}{' '}
            <span className="text-[12px] text-white/[0.55]">{unitLabel}</span>
          </span>
          {inspected.sublabel && (
            <span className="text-[11px] text-white/[0.45] truncate">
              · {inspected.sublabel}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 text-[11px] tabular-nums">
          {delta !== null && (
            <span className="rounded-full border border-white/[0.14] bg-white/[0.04] px-2.5 py-0.5 text-[#eae8e1]">
              {delta >= 0 ? '+' : ''}
              {formatNumber(delta, decimals)} {unitLabel} vs prev
            </span>
          )}
          <span className="text-white/[0.42] hidden sm:inline">
            Peak {formatNumber(geom.rawMax, decimals)} {unitLabel}
          </span>
        </div>
      </div>

      {/* Monochrome SVG Area + Concentric Target Plot */}
      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${geom.W} ${geom.H}`}
          className="w-full h-[210px] sm:h-[235px] overflow-visible select-none"
          role="img"
          aria-label={`Trajectory chart in ${unitLabel}`}
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.20" />
              <stop offset="55%" stopColor="#ffffff" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.0" />
            </linearGradient>
            <filter id={glowId} x="-10%" y="-20%" width="120%" height="140%">
              <feGaussianBlur stdDeviation="2.6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Horizontal Hairline Reference Guides */}
          {[0, 0.33, 0.66, 1].map((t) => {
            const y = geom.padTop + (geom.baseY - geom.padTop) * t;
            return (
              <line
                key={t}
                x1={geom.padX}
                x2={geom.W - geom.padX}
                y1={y}
                y2={y}
                stroke="rgba(255,255,255,0.075)"
                strokeWidth="1"
              />
            );
          })}

          {/* Area Fill */}
          <path d={geom.areaD} fill={`url(#${gradId})`} />

          {/* Glowing Monochrome Primary Trajectory Curve */}
          <path
            d={geom.lineD}
            fill="none"
            stroke="#f5f4f0"
            strokeWidth="1.85"
            strokeLinecap="round"
            filter={`url(#${glowId})`}
          />

          {/* Vertical Drop Hairline on Active Target */}
          <line
            x1={inspected.x}
            x2={inspected.x}
            y1={inspected.y}
            y2={geom.baseY}
            stroke="rgba(255,255,255,0.22)"
            strokeDasharray="2 3"
            strokeWidth="1"
          />

          {/* Interactive Concentric Nodes & Accessible Hit Regions */}
          {geom.coords.map((pt, idx) => {
            const isActive = idx === clampedIdx;
            const showDot = isActive || geom.coords.length <= 24;
            return (
              <g key={pt.id}>
                {showDot && (
                  <>
                    {isActive && (
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={8}
                        fill="rgba(255,255,255,0.16)"
                        stroke="rgba(255,255,255,0.52)"
                        strokeWidth="1"
                      />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isActive ? 3.2 : 2.1}
                      fill={isActive ? '#ffffff' : 'rgba(245,244,240,0.72)'}
                    />
                  </>
                )}

                {labelIndices.has(idx) && (
                  <text
                    x={pt.x}
                    y={geom.H - 8}
                    textAnchor="middle"
                    fill={isActive ? 'rgba(255,255,255,0.88)' : 'rgba(255,255,255,0.42)'}
                    fontSize="10"
                    className="font-mono"
                  >
                    {pt.label}
                  </text>
                )}

                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={16}
                  fill="transparent"
                  tabIndex={0}
                  role="button"
                  aria-label={`${formatDate(pt.date)}: ${formatNumber(pt.value, decimals)} ${unitLabel}`}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onFocus={() => setActiveIdx(idx)}
                  onClick={() => setActiveIdx(idx)}
                  className="cursor-pointer focus:outline-none"
                />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

function clampCoord(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function roundDelta(val: number): number {
  return Math.round(val * 100) / 100;
}
