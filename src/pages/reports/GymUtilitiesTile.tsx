import React, { useEffect, useMemo, useState } from 'react';
import { Calculator } from 'lucide-react';
import { KineticTile } from '../../components/kinetic';
import { calculateEstimated1RM, convertWeight, roundTo } from '../../domain/calculations/unitsAndMetrics';
import { WeightUnit } from '../../domain/models/workout';

type UtilityTab = 'one_rm' | 'plates' | 'warmup';

const TRAINING_ZONES = [
  { pct: 100, reps: '1 rep · Peak Max' },
  { pct: 95, reps: '2 reps · Neural Peak' },
  { pct: 90, reps: '3–4 reps · Heavy Strength' },
  { pct: 85, reps: '5–6 reps · Strength' },
  { pct: 80, reps: '7–8 reps · Power Hypertrophy' },
  { pct: 75, reps: '9–10 reps · Hypertrophy' },
  { pct: 70, reps: '11–12 reps · Volume Base' },
  { pct: 60, reps: '15+ reps · Speed / Tech' },
] as const;

const KG_PLATES = [25, 20, 15, 10, 5, 2.5, 1.25] as const;
const LB_PLATES = [45, 35, 25, 10, 5, 2.5] as const;

function roundToIncrement(value: number, increment: number): number {
  if (!Number.isFinite(value) || value <= 0) return increment;
  return Math.round(value / increment) * increment;
}

function computePlatesPerSide(targetTotal: number, barWeight: number, unit: WeightUnit) {
  const plateSet = unit === 'kg' ? KG_PLATES : LB_PLATES;
  const remainingTotal = Math.max(0, targetTotal - barWeight);
  let perSide = remainingTotal / 2;

  const perSidePlates: Array<{ weight: number; count: number }> = [];
  for (const plate of plateSet) {
    if (perSide + 1e-6 < plate) continue;
    const count = Math.floor((perSide + 1e-6) / plate);
    if (count > 0) {
      perSidePlates.push({ weight: plate, count });
      perSide = roundTo(perSide - count * plate, 3);
    }
  }

  const loadedPerSide = perSidePlates.reduce((sum, p) => sum + p.weight * p.count, 0);
  const actualLoadedTotal = roundTo(barWeight + loadedPerSide * 2, 2);
  const flatVisualPlates = perSidePlates.flatMap((p) =>
    Array.from({ length: Math.min(8, p.count) }, (_, i) => ({
      key: `${p.weight}-${i}`,
      weight: p.weight,
    }))
  );

  return {
    perSidePlates,
    flatVisualPlates,
    actualLoadedTotal,
    exactMatch: Math.abs(actualLoadedTotal - targetTotal) < 0.05,
  };
}

function plateHeightPx(plateWeight: number, unit: WeightUnit): number {
  const ratio = unit === 'kg' ? plateWeight / 25 : plateWeight / 45;
  return Math.round(24 + Math.min(1, Math.max(0.15, ratio)) * 38);
}

function plateWidthPx(plateWeight: number, unit: WeightUnit): number {
  if (unit === 'kg') {
    if (plateWeight >= 20) return 11;
    if (plateWeight >= 10) return 9;
    return 6;
  }
  if (plateWeight >= 35) return 11;
  if (plateWeight >= 25) return 9;
  return 6;
}

export interface GymUtilitiesTileProps {
  unit: WeightUnit;
}

/**
 * Interactive monochrome precision gym calculators:
 * 1RM & Training Zones, Barbell Plate Loader with visual sleeve diagram,
 * and 4-step Warm-up Ramp protocol generator.
 */
export const GymUtilitiesTile: React.FC<GymUtilitiesTileProps> = ({ unit }) => {
  const defaultBar = unit === 'kg' ? 20 : 45;
  const stepInc = unit === 'kg' ? 2.5 : 5;

  const [tab, setTab] = useState<UtilityTab>('one_rm');
  const [rmWeight, setRmWeight] = useState<string>(unit === 'kg' ? '80' : '185');
  const [rmReps, setRmReps] = useState<string>('5');
  const [rmFormula, setRmFormula] = useState<'epley' | 'brzycki'>('epley');

  const [plateTarget, setPlateTarget] = useState<string>(unit === 'kg' ? '100' : '225');
  const [barWeight, setBarWeight] = useState<number>(defaultBar);

  const [warmupWorkWeight, setWarmupWorkWeight] = useState<string>(unit === 'kg' ? '100' : '225');

  useEffect(() => {
    setRmWeight(unit === 'kg' ? '80' : '185');
    setPlateTarget(unit === 'kg' ? '100' : '225');
    setBarWeight(unit === 'kg' ? 20 : 45);
    setWarmupWorkWeight(unit === 'kg' ? '100' : '225');
  }, [unit]);

  const parsedRmW = Number(rmWeight);
  const parsedRmR = Math.round(Number(rmReps));
  const est1RM = useMemo(
    () =>
      Number.isFinite(parsedRmW) && Number.isFinite(parsedRmR)
        ? calculateEstimated1RM(parsedRmW, parsedRmR, rmFormula)
        : null,
    [parsedRmW, parsedRmR, rmFormula]
  );

  const safeBarWeight =
    unit === 'kg'
      ? [20, 15].includes(barWeight)
        ? barWeight
        : 20
      : [45, 35].includes(barWeight)
        ? barWeight
        : 45;

  const plateBreakdown = useMemo(
    () => computePlatesPerSide(Math.max(0, Number(plateTarget) || 0), safeBarWeight, unit),
    [plateTarget, safeBarWeight, unit]
  );

  const warmupSteps = useMemo(() => {
    const target = Math.max(0, Number(warmupWorkWeight) || 0);
    if (target <= 0) return [];
    const specs = [
      { pct: 40, reps: 8, note: 'Neural prime & groove' },
      { pct: 60, reps: 5, note: 'Bar speed buildup' },
      { pct: 75, reps: 3, note: 'Potentiation set' },
      { pct: 88, reps: 1, note: 'Top primer single' },
    ];

    return specs.map((spec) => {
      const raw = (target * spec.pct) / 100;
      const rounded = roundToIncrement(raw, stepInc);
      const safeLoad =
        target >= safeBarWeight ? Math.max(safeBarWeight, rounded) : Math.max(stepInc, rounded);
      const perSide =
        safeLoad >= safeBarWeight ? roundTo((safeLoad - safeBarWeight) / 2, 2) : null;
      return {
        ...spec,
        load: roundTo(safeLoad, 1),
        perSide,
      };
    });
  }, [warmupWorkWeight, stepInc, safeBarWeight]);

  return (
    <KineticTile
      tileId="reports.gym-utilities"
      slotRole="secondary"
      surface="graphite"
      elevation="workspace"
      rim="default"
      className="no-print"
      contentClassName="p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="text-[10px] uppercase tracking-[0.22em] text-white/[0.5]">
            PRECISION UTILITIES
          </span>
          <h2 className="text-[1.3rem] font-normal text-[#f5f4f0] mt-0.5 flex items-center gap-2">
            <Calculator className="w-4 h-4 text-white/[0.62]" />
            <span>1RM, Plate &amp; Warm-up Calculators</span>
          </h2>
        </div>

        <div
          className="inline-flex max-w-full overflow-x-auto kinetic-scroll rounded-full bg-[#09090a] p-[3px] border border-white/[0.13]"
          role="group"
          aria-label="Gym calculator utility"
        >
          {(
            [
              { id: 'one_rm', label: '1RM Zones' },
              { id: 'plates', label: 'Plate Loader' },
              { id: 'warmup', label: 'Warm-up Ramp' },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setTab(item.id)}
                className={`px-3 py-1.5 rounded-full text-[11px] transition-colors min-h-[40px] sm:min-h-0 shrink-0 whitespace-nowrap ${
                  active
                    ? 'bg-gradient-to-b from-white/[0.22] to-white/[0.10] text-white font-medium'
                    : 'text-white/[0.5] hover:text-white/[0.84]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. 1RM & Training Zones */}
      {tab === 'one_rm' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="util-rm-weight"
                  className="block text-[10px] uppercase tracking-[0.18em] text-white/[0.48] mb-1.5"
                >
                  Load ({unit})
                </label>
                <input
                  id="util-rm-weight"
                  type="number"
                  inputMode="decimal"
                  min={1}
                  step="0.5"
                  value={rmWeight}
                  onChange={(e) => setRmWeight(e.target.value)}
                  className="w-full tabular-nums rounded-[10px] bg-[#0a0a0c] border border-white/[0.14] px-3.5 py-2 text-[14px] text-[#f5f4f0] focus:border-white/[0.45] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="util-rm-reps"
                  className="block text-[10px] uppercase tracking-[0.18em] text-white/[0.48] mb-1.5"
                >
                  Reps (1–12)
                </label>
                <input
                  id="util-rm-reps"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={12}
                  value={rmReps}
                  onChange={(e) => setRmReps(e.target.value)}
                  className="w-full tabular-nums rounded-[10px] bg-[#0a0a0c] border border-white/[0.14] px-3.5 py-2 text-[14px] text-[#f5f4f0] focus:border-white/[0.45] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] uppercase tracking-[0.16em] text-white/[0.48]">
                Formula
              </span>
              <div className="inline-flex rounded-full bg-[#09090a] p-[2.5px] border border-white/[0.12] text-[11px]">
                {(['epley', 'brzycki'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    aria-pressed={rmFormula === f}
                    onClick={() => setRmFormula(f)}
                    className={`px-3 py-1 rounded-full capitalize transition-colors ${
                      rmFormula === f
                        ? 'bg-white/[0.18] text-white font-medium'
                        : 'text-white/[0.48] hover:text-white'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-[12px] border border-white/[0.12] bg-white/[0.03] p-4">
              <div className="text-[10px] uppercase tracking-[0.2em] text-white/[0.48]">
                ESTIMATED 1-REP MAX
              </div>
              {est1RM !== null ? (
                <div className="mt-1.5 flex items-baseline gap-2.5">
                  <span className="text-[2.15rem] font-light tabular-nums text-[#f5f4f0] leading-none">
                    {est1RM}
                  </span>
                  <span className="text-[14px] text-white/[0.58]">{unit}</span>
                  <span className="text-[11px] text-white/[0.44] ml-auto tabular-nums">
                    ({convertWeight(est1RM, unit, unit === 'kg' ? 'lb' : 'kg', 1)}{' '}
                    {unit === 'kg' ? 'lb' : 'kg'})
                  </span>
                </div>
              ) : (
                <p className="mt-1.5 text-[12px] text-white/[0.52]">
                  Enter valid load and 1–12 reps for validated physiological 1RM prediction.
                </p>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-2">
            {TRAINING_ZONES.map((z) => {
              const load =
                est1RM !== null ? roundToIncrement((est1RM * z.pct) / 100, unit === 'kg' ? 1.25 : 2.5) : null;
              return (
                <div
                  key={z.pct}
                  className="rounded-[11px] border border-white/[0.09] bg-white/[0.025] p-3 space-y-1"
                >
                  <div className="text-[10px] uppercase tracking-[0.16em] text-white/[0.45] tabular-nums">
                    {z.pct}% 1RM
                  </div>
                  <div className="text-[1.1rem] font-light tabular-nums text-[#f5f4f0]">
                    {load !== null ? `${roundTo(load, 2)} ${unit}` : '—'}
                  </div>
                  <div className="text-[10px] text-white/[0.44] truncate">{z.reps}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. Barbell Plate Loader */}
      {tab === 'plates' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-5 space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="util-plate-target"
                  className="block text-[10px] uppercase tracking-[0.18em] text-white/[0.48] mb-1.5"
                >
                  Target Total ({unit})
                </label>
                <input
                  id="util-plate-target"
                  type="number"
                  inputMode="decimal"
                  min={safeBarWeight}
                  step={unit === 'kg' ? 2.5 : 5}
                  value={plateTarget}
                  onChange={(e) => setPlateTarget(e.target.value)}
                  className="w-full tabular-nums rounded-[10px] bg-[#0a0a0c] border border-white/[0.14] px-3.5 py-2 text-[14px] text-[#f5f4f0] focus:border-white/[0.45] focus:outline-none"
                />
              </div>

              <div>
                <span className="block text-[10px] uppercase tracking-[0.18em] text-white/[0.48] mb-1.5">
                  Barbell Weight
                </span>
                <div className="inline-flex w-full rounded-[10px] bg-[#09090a] p-1 border border-white/[0.12] gap-1">
                  {(unit === 'kg' ? [20, 15] : [45, 35]).map((bw) => (
                    <button
                      key={bw}
                      type="button"
                      aria-pressed={safeBarWeight === bw}
                      onClick={() => setBarWeight(bw)}
                      className={`flex-1 py-1.5 rounded-[7px] text-[12px] tabular-nums transition-colors ${
                        safeBarWeight === bw
                          ? 'bg-white/[0.18] text-white font-medium'
                          : 'text-white/[0.5] hover:text-white'
                      }`}
                    >
                      {bw} {unit}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-[12px] border border-white/[0.10] bg-white/[0.025] p-3.5 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="uppercase tracking-[0.16em] text-white/[0.48]">
                  PER SIDE BREAKDOWN
                </span>
                <span className="tabular-nums text-white/[0.65]">
                  Loaded: {plateBreakdown.actualLoadedTotal} {unit}
                </span>
              </div>
              {plateBreakdown.perSidePlates.length === 0 ? (
                <p className="text-[12.5px] text-white/[0.62]">Empty {safeBarWeight} {unit} barbell.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {plateBreakdown.perSidePlates.map((p) => (
                    <span
                      key={p.weight}
                      className="rounded-full border border-white/[0.22] bg-white/[0.08] px-3 py-1 text-[12px] tabular-nums text-[#f5f4f0]"
                    >
                      {p.count} × {p.weight} {unit}
                    </span>
                  ))}
                </div>
              )}
              {!plateBreakdown.exactMatch && (
                <p className="text-[11px] text-white/[0.48] pt-0.5">
                  Rounded to nearest loadable plate increment ({plateBreakdown.actualLoadedTotal} {unit}).
                </p>
              )}
            </div>
          </div>

          {/* Monochrome Visual Barbell Schematic */}
          <div className="lg:col-span-7 rounded-[14px] border border-white/[0.10] bg-[#09090b] p-5 flex flex-col items-center justify-center gap-3 min-h-[146px]">
            <div className="w-full flex items-center justify-center gap-0.5 overflow-x-auto py-2">
              {/* Left Sleeve Plates (mirrored outermost to innermost) */}
              <div className="flex items-center gap-[2px] flex-row-reverse">
                {plateBreakdown.flatVisualPlates.map((pl) => (
                  <div
                    key={`l-${pl.key}`}
                    title={`${pl.weight} ${unit}`}
                    className="rounded-[2px] border border-white/[0.42] bg-gradient-to-b from-white/[0.34] to-white/[0.12] flex items-center justify-center"
                    style={{
                      width: `${plateWidthPx(pl.weight, unit)}px`,
                      height: `${plateHeightPx(pl.weight, unit)}px`,
                    }}
                  />
                ))}
              </div>
              {/* Left Sleeve Collar */}
              <div className="w-2.5 h-6 rounded-[2px] bg-white/[0.32] border border-white/[0.5]" />
              {/* Center Shaft */}
              <div className="flex-1 min-w-[72px] max-w-[180px] h-2 bg-gradient-to-b from-white/[0.55] via-white/[0.25] to-white/[0.45] rounded-full" />
              {/* Right Sleeve Collar */}
              <div className="w-2.5 h-6 rounded-[2px] bg-white/[0.32] border border-white/[0.5]" />
              {/* Right Sleeve Plates (innermost to outermost) */}
              <div className="flex items-center gap-[2px]">
                {plateBreakdown.flatVisualPlates.map((pl) => (
                  <div
                    key={`r-${pl.key}`}
                    title={`${pl.weight} ${unit}`}
                    className="rounded-[2px] border border-white/[0.42] bg-gradient-to-b from-white/[0.34] to-white/[0.12]"
                    style={{
                      width: `${plateWidthPx(pl.weight, unit)}px`,
                      height: `${plateHeightPx(pl.weight, unit)}px`,
                    }}
                  />
                ))}
              </div>
            </div>
            <span className="text-[10.5px] uppercase tracking-[0.18em] text-white/[0.44] tabular-nums">
              BARBELL {safeBarWeight} {unit} · TOTAL {plateBreakdown.actualLoadedTotal} {unit}
            </span>
          </div>
        </div>
      )}

      {/* 3. Warm-up Ramp Generator */}
      {tab === 'warmup' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-4 space-y-3">
            <div>
              <label
                htmlFor="util-warmup-work"
                className="block text-[10px] uppercase tracking-[0.18em] text-white/[0.48] mb-1.5"
              >
                Working Set Target ({unit})
              </label>
              <input
                id="util-warmup-work"
                type="number"
                inputMode="decimal"
                min={stepInc}
                step={stepInc}
                value={warmupWorkWeight}
                onChange={(e) => setWarmupWorkWeight(e.target.value)}
                className="w-full tabular-nums rounded-[10px] bg-[#0a0a0c] border border-white/[0.14] px-3.5 py-2 text-[14px] text-[#f5f4f0] focus:border-white/[0.45] focus:outline-none"
              />
            </div>
            <p className="text-[11.5px] font-light text-white/[0.48] leading-relaxed">
              4-step progressive potentiation ramp rounded cleanly to {stepInc} {unit} increments above the {safeBarWeight} {unit} bar.
            </p>
          </div>

          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {warmupSteps.map((step, idx) => (
              <div
                key={step.pct}
                className="rounded-[12px] border border-white/[0.11] bg-white/[0.025] p-3.5 space-y-1.5"
              >
                <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-white/[0.46]">
                  <span>Step {idx + 1}</span>
                  <span>{step.pct}%</span>
                </div>
                <div className="text-[1.25rem] font-light tabular-nums text-[#f5f4f0] leading-tight">
                  {step.load} {unit}
                </div>
                <div className="text-[12px] font-normal text-white/[0.78] tabular-nums">
                  {step.reps} {step.reps === 1 ? 'rep' : 'reps'}
                </div>
                <div className="text-[10px] text-white/[0.42] truncate">
                  {step.perSide !== null ? `${step.perSide} ${unit}/side` : step.note}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </KineticTile>
  );
};
