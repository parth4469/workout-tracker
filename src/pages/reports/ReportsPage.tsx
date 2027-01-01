import React, { useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  Download,
  FileSpreadsheet,
  Printer,
  Upload,
} from 'lucide-react';
import { KineticTile, SectionStage } from '../../components/kinetic';
import { ArrowUpRightThin } from '../../components/FeatureIcons';
import { useKineticStore } from '../../store';
import { buildPerformanceReportPayload } from '../../domain/engines/reportEngine';
import { calculateNormalizedWorkoutVolume, roundTo } from '../../domain/calculations/unitsAndMetrics';
import {
  addDaysToDateKey,
  formatDate,
  formatDurationHuman,
  formatNumber,
  getTodayDateString,
} from '../../utils/formatters';
import { GymUtilitiesTile } from './GymUtilitiesTile';

type ReportRangePreset = '7D' | '30D' | '90D' | 'ALL' | 'CUSTOM';

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerFileDownload(filename: string, mimeType: string, content: string): void {
  if (typeof document === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const ReportsPage: React.FC = () => {
  const { state, isGuestMode, exportJson, importJson } = useKineticStore();
  const today = getTodayDateString();
  const unit = state.settings.preferredUnit || 'kg';

  const [preset, setPreset] = useState<ReportRangePreset>('30D');
  const [customFrom, setCustomFrom] = useState<string>(() => addDaysToDateKey(today, -29));
  const [customTo, setCustomTo] = useState<string>(today);
  const [expandedSessionId, setExpandedSessionId] = useState<string | null | undefined>(undefined);
  const [importFeedback, setImportFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const dateRange = useMemo<{ from?: string; to?: string }>(() => {
    if (preset === 'ALL') return {};
    if (preset === 'CUSTOM') {
      const from = customFrom <= customTo ? customFrom : customTo;
      const to = customFrom <= customTo ? customTo : customFrom;
      return { from, to };
    }
    const days = preset === '7D' ? 7 : preset === '90D' ? 90 : 30;
    return {
      from: addDaysToDateKey(today, -(days - 1)),
      to: today,
    };
  }, [preset, customFrom, customTo, today]);

  const report = useMemo(
    () =>
      buildPerformanceReportPayload({
        workouts: state.workouts,
        exercises: state.exercises,
        personalRecords: state.personalRecords,
        settings: state.settings,
        bodyMetrics: state.bodyMetrics,
        plannedWorkouts: state.plannedWorkouts,
        dayRecords: state.dayRecords,
        weeklySchedule: state.weeklySchedule,
        dateRange,
        referenceToday: today,
      }),
    [
      state.workouts,
      state.exercises,
      state.personalRecords,
      state.settings,
      state.bodyMetrics,
      state.plannedWorkouts,
      state.dayRecords,
      state.weeklySchedule,
      dateRange,
      today,
    ]
  );

  // Pair workouts + biometric breakdowns newest-first cleanly
  const sessionsNewestFirst = useMemo(() => {
    const items = report.workouts.map((workout, idx) => ({
      workout,
      breakdown: report.sessionBreakdowns[idx],
    }));
    return items.reverse();
  }, [report.workouts, report.sessionBreakdowns]);

  const activeExpandedId =
    expandedSessionId === undefined
      ? sessionsNewestFirst[0]?.workout.id ?? null
      : expandedSessionId;

  const prsInRangeCount = useMemo(() => {
    if (!dateRange.from && !dateRange.to) return report.personalRecords.length;
    return report.personalRecords.filter((pr) => {
      if (dateRange.from && pr.date < dateRange.from) return false;
      if (dateRange.to && pr.date > dateRange.to) return false;
      return true;
    }).length;
  }, [report.personalRecords, dateRange]);

  const weightDisplay = roundTo(
    unit === 'kg' ? report.biometrics.weightKg : report.biometrics.weightKg * 2.20462262185,
    1
  );

  const handleExportCsv = () => {
    const header = [
      'session_date',
      'session_name',
      'duration_min',
      'workout_calories_kcal',
      'exercise_name',
      'muscle_group',
      'tracking_method',
      'completed_sets',
      'total_reps',
      'volume',
      'unit',
      'kcal_per_rep',
      'kcal_per_set',
      'exercise_calories',
    ];

    const rows: string[] = [header.join(',')];
    for (let i = 0; i < report.workouts.length; i++) {
      const w = report.workouts[i];
      const b = report.sessionBreakdowns[i];
      const durMin = Math.round((w.duration || 0) / 60);

      if (!b || b.exercises.length === 0) {
        rows.push(
          [
            w.date,
            w.name,
            durMin,
            b?.totalCalories ?? 0,
            'Session Summary',
            'Full Body',
            'reps',
            w.totalSets,
            w.totalReps,
            calculateNormalizedWorkoutVolume(w, unit),
            unit,
            '',
            '',
            b?.totalCalories ?? 0,
          ]
            .map(escapeCsvCell)
            .join(',')
        );
        continue;
      }

      for (const ex of b.exercises) {
        const matchedEx = w.exercises.find((item) => item.id === ex.workoutExerciseId);
        const exNormVol = matchedEx
          ? roundTo(
              (matchedEx.sets || [])
                .filter((s) => s.completed && (s.weight ?? 0) > 0 && (s.reps ?? 0) > 0)
                .reduce((acc, s) => {
                  const mult =
                    (w.unit || 'kg') === unit
                      ? 1
                      : unit === 'lb'
                        ? 2.20462262185
                        : 1 / 2.20462262185;
                  return acc + s.weight! * mult * s.reps!;
                }, 0),
              1
            )
          : ex.totalVolume;

        rows.push(
          [
            w.date,
            w.name,
            durMin,
            b.totalCalories,
            ex.exerciseName,
            ex.muscleGroup,
            ex.method,
            ex.completedSets,
            ex.totalReps,
            exNormVol,
            unit,
            ex.avgCaloriesPerRep ?? '',
            ex.avgCaloriesPerSet,
            ex.totalCalories,
          ]
            .map(escapeCsvCell)
            .join(',')
        );
      }
    }

    const fromTag = dateRange.from || report.dateRange.from || today;
    const toTag = dateRange.to || report.dateRange.to || today;
    triggerFileDownload(
      `kinetic-performance-report-${fromTag}_to_${toTag}.csv`,
      'text/csv;charset=utf-8',
      rows.join('\n')
    );
  };

  const handleExportJsonBackup = () => {
    const json = exportJson();
    triggerFileDownload(
      `kinetic-backup-${today}.json`,
      'application/json;charset=utf-8',
      json
    );
  };

  const handleImportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = importJson(text);
      if (result.valid && result.snapshot) {
        setImportFeedback({
          ok: true,
          message: `Backup restored cleanly (${result.snapshot.workouts.length} workouts, ${result.snapshot.exercises.length} exercises).`,
        });
      } else {
        setImportFeedback({
          ok: false,
          message: result.errors[0] || 'Invalid Kinetic backup JSON structure.',
        });
      }
    };
    reader.onerror = () => {
      setImportFeedback({
        ok: false,
        message: 'Could not read the selected JSON backup file.',
      });
    };
    reader.readAsText(file);
  };

  const rangeControls = (
    <div className="no-print flex flex-wrap items-center gap-2 max-w-full">
      <div
        className="inline-flex max-w-full overflow-x-auto kinetic-scroll rounded-full bg-[#09090a]/90 p-[3px] border border-white/[0.13]"
        role="group"
        aria-label="Report window preset"
      >
        {(
          [
            { id: '7D', label: '7 Days' },
            { id: '30D', label: '30 Days' },
            { id: '90D', label: '90 Days' },
            { id: 'ALL', label: 'All Time' },
            { id: 'CUSTOM', label: 'Custom' },
          ] as const
        ).map((item) => {
          const active = preset === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => setPreset(item.id)}
              className={`px-3 py-1.5 rounded-full text-[11px] transition-all min-h-[40px] sm:min-h-[32px] shrink-0 whitespace-nowrap ${
                active
                  ? 'bg-gradient-to-b from-white/[0.22] to-white/[0.10] text-white font-medium'
                  : 'text-white/[0.5] hover:text-white/[0.85]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <SectionStage
      stageId="stage.reports"
      eyebrow="ARCHIVE / EXPORTS 06"
      title="Session Reports."
      subtitle="Concise performance exports, per-exercise biometric calorie audits and precision gym utilities."
      actionSlot={rangeControls}
    >
      <div className="space-y-4">
        {/* Custom Date Range Strip */}
        {preset === 'CUSTOM' && (
          <KineticTile
            tileId="reports.custom-dates"
            surface="obsidian"
            elevation="workspace"
            rim="default"
            className="no-print"
            contentClassName="p-4 flex flex-wrap items-center gap-4"
          >
            <div className="flex items-center gap-2">
              <label htmlFor="report-from" className="text-[11px] uppercase tracking-[0.16em] text-white/[0.5]">
                From
              </label>
              <input
                id="report-from"
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="rounded-[9px] bg-[#0a0a0c] border border-white/[0.15] px-3 py-1.5 text-[12.5px] text-[#f5f4f0] tabular-nums"
              />
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="report-to" className="text-[11px] uppercase tracking-[0.16em] text-white/[0.5]">
                To
              </label>
              <input
                id="report-to"
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="rounded-[9px] bg-[#0a0a0c] border border-white/[0.15] px-3 py-1.5 text-[12.5px] text-[#f5f4f0] tabular-nums"
              />
            </div>
          </KineticTile>
        )}

        {/* Primary Concise Athlete Performance Report Studio */}
        <div data-print-report="true">
          <KineticTile
            tileId="reports.executive-report"
            slotRole="primary"
            surface="elevated"
            elevation="front"
            rim="bright"
            specularBloom
            contentClassName="p-5 sm:p-7 space-y-5"
          >
            {/* Report Header + Export Controls */}
            <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-4 border-b border-white/[0.10] pb-5">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.22em] text-white/[0.54]">
                  <span>KINETIC PERFORMANCE REPORT</span>
                  <span>·</span>
                  <span>{formatDate(report.dateRange.from)} — {formatDate(report.dateRange.to)}</span>
                  <span className="rounded-full border border-white/[0.16] bg-white/[0.04] px-2 py-0.5 text-[9.5px] text-[#e6e5df]">
                    {isGuestMode ? 'Guest Demo' : 'Personal'}
                  </span>
                </div>

                <h2 className="text-[1.45rem] sm:text-[1.75rem] font-normal tracking-[-0.02em] text-[#f5f4f0]">
                  {report.athleteName}
                </h2>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] font-light text-white/[0.64] tabular-nums">
                  <span>Age {report.biometrics.age} yrs</span>
                  <span>·</span>
                  <span>Height {report.biometrics.heightCm} cm</span>
                  <span>·</span>
                  <span>Weight {weightDisplay} {unit}</span>
                  <span>·</span>
                  <span>Goal: {report.biometrics.goal || 'Strength'}</span>
                  <span>·</span>
                  <span>Est. BMR: <strong className="font-normal text-[#f5f4f0]">{formatNumber(report.summary.estimatedBmr, 0)} kcal/day</strong></span>
                </div>
              </div>

              {/* Action Toolbar (Hidden in Print) */}
              <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="kinetic-pill-smoked inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[12px] text-[#f2f1ed] hover:text-white min-h-[44px] sm:min-h-[38px]"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportJsonBackup}
                  className="kinetic-pill-smoked inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[12px] text-[#f2f1ed] hover:text-white min-h-[44px] sm:min-h-[38px]"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export JSON</span>
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportFileChange}
                  className="hidden"
                  aria-label="Import Kinetic JSON Backup"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="kinetic-pill-smoked inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[12px] text-[#f2f1ed] hover:text-white min-h-[44px] sm:min-h-[38px]"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Import JSON</span>
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="kinetic-cta-bezel rounded-full p-[3px] cursor-pointer"
                >
                  <span className="kinetic-cta-bezel-inner inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[12.5px] font-medium text-[#0a0a09] min-h-[40px] sm:min-h-[36px]">
                    <Printer className="w-3.5 h-3.5 text-[#0a0a09]" />
                    <span>Print / Save PDF</span>
                    <ArrowUpRightThin className="kinetic-arrow w-3.5 h-3.5 text-[#0a0a09]" />
                  </span>
                </button>
              </div>
            </div>

            {importFeedback && (
              <div
                role="status"
                className="no-print rounded-[11px] border border-white/[0.18] bg-white/[0.04] px-4 py-2.5 flex items-center justify-between gap-3 text-[12.5px] text-[#f2f1ed]"
              >
                <span>{importFeedback.message}</span>
                <button
                  type="button"
                  onClick={() => setImportFeedback(null)}
                  className="text-[11px] text-white/[0.55] hover:text-white"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* Concise 5-Metric Summary Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 py-2 border-b border-white/[0.09]">
              <div>
                <div className="text-[1.55rem] font-light tabular-nums text-[#f5f4f0] leading-none">
                  {report.summary.totalWorkouts}
                </div>
                <div className="mt-1.5 text-[11px] text-white/[0.5]">Sessions</div>
              </div>

              <div>
                <div className="text-[1.55rem] font-light tabular-nums text-[#f5f4f0] leading-none">
                  {formatDurationHuman(report.summary.totalDurationMinutes * 60)}
                </div>
                <div className="mt-1.5 text-[11px] text-white/[0.5]">Active Time</div>
              </div>

              <div>
                <div className="text-[1.55rem] font-light tabular-nums text-[#f5f4f0] leading-none">
                  {formatNumber(report.summary.totalVolume, 0)}{' '}
                  <span className="text-[12px] text-white/[0.56]">{unit}</span>
                </div>
                <div className="mt-1.5 text-[11px] text-white/[0.5]">Total Tonnage</div>
              </div>

              <div>
                <div className="text-[1.55rem] font-light tabular-nums text-[#f5f4f0] leading-none">
                  {formatNumber(report.summary.totalCalories, 1)}{' '}
                  <span className="text-[12px] text-white/[0.56]">kcal</span>
                </div>
                <div className="mt-1.5 text-[11px] text-white/[0.5]">Calories Burned</div>
              </div>

              <div>
                <div className="text-[1.55rem] font-light tabular-nums text-[#f5f4f0] leading-none">
                  {prsInRangeCount}
                </div>
                <div className="mt-1.5 text-[11px] text-white/[0.5]">PRs Achieved</div>
              </div>
            </div>

            {/* Expandable Per-Session & Per-Exercise Calorie Breakdown Table */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-white/[0.52]">
                <span>SESSION &amp; PER-EXERCISE CALORIE AUDIT</span>
                <span className="no-print text-white/[0.42]">Click any session for set-by-set energy</span>
              </div>

              {sessionsNewestFirst.length === 0 ? (
                <div className="rounded-[12px] border border-dashed border-white/[0.12] py-10 text-center text-[13px] text-white/[0.5]">
                  No completed sessions recorded inside this date window.
                </div>
              ) : (
                <div className="divide-y divide-white/[0.08] border border-white/[0.10] rounded-[14px] overflow-hidden bg-white/[0.015]">
                  {sessionsNewestFirst.map(({ workout, breakdown }) => {
                    const isOpen = activeExpandedId === workout.id;
                    const sessionVolume = calculateNormalizedWorkoutVolume(workout, unit);

                    return (
                      <div key={workout.id} className="print-avoid-break">
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() =>
                            setExpandedSessionId(isOpen ? null : workout.id)
                          }
                          className="w-full px-4 py-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 text-left hover:bg-white/[0.03] transition-colors"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2.5">
                              <span className="text-[11.5px] tabular-nums text-white/[0.52]">
                                {formatDate(workout.date)}
                              </span>
                              <span className="text-[14px] font-normal text-[#f5f4f0] truncate">
                                {workout.name}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-5 tabular-nums text-[12.5px] shrink-0">
                            <span className="text-white/[0.58] hidden md:inline">
                              {formatDurationHuman(workout.duration)}
                            </span>
                            <span className="text-white/[0.7]">
                              {formatNumber(sessionVolume, 0)} {unit}
                            </span>
                            <span className="font-medium text-[#f5f4f0] min-w-[78px] text-right">
                              {formatNumber(breakdown.totalCalories, 1)} kcal
                            </span>
                            <ChevronDown
                              className={`no-print w-4 h-4 text-white/[0.5] transition-transform ${
                                isOpen ? 'rotate-180 text-white' : ''
                              }`}
                            />
                          </div>
                        </button>

                        {isOpen && (
                          <div className="px-4 pb-4 pt-2 border-t border-white/[0.07] bg-black/25 space-y-2.5">
                            <div className="overflow-x-auto">
                              <table className="w-full text-left border-collapse text-[12px]">
                                <thead>
                                  <tr className="border-b border-white/[0.08] text-[9.5px] uppercase tracking-[0.16em] text-white/[0.45]">
                                    <th className="py-2 pr-3 font-normal">Exercise</th>
                                    <th className="py-2 pr-3 font-normal">Work</th>
                                    <th className="py-2 pr-3 font-normal text-right">kcal / rep</th>
                                    <th className="py-2 pr-3 font-normal text-right">kcal / set</th>
                                    <th className="py-2 font-normal text-right">Exercise kcal</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-white/[0.05]">
                                  {breakdown.exercises.map((ex) => {
                                    const completedSetPills = ex.sets.filter((s) => s.completed);
                                    const rateLabel =
                                      ex.avgCaloriesPerRep !== null
                                        ? `${ex.avgCaloriesPerRep}`
                                        : ex.avgCaloriesPerMinute !== null
                                          ? `${ex.avgCaloriesPerMinute}/m`
                                          : '—';

                                    const workText =
                                      ex.method === 'duration' || ex.method === 'distance_duration'
                                        ? `${ex.completedSets} set${ex.completedSets === 1 ? '' : 's'} · ${formatDurationHuman(ex.totalDurationSeconds)}`
                                        : `${ex.completedSets} × ${ex.totalReps} reps`;

                                    return (
                                      <tr key={ex.workoutExerciseId}>
                                        <td className="py-2.5 pr-3 align-top">
                                          <div className="text-[#f2f1ed] font-normal">
                                            {ex.exerciseName}
                                          </div>
                                          <div className="text-[10.5px] text-white/[0.44]">
                                            {ex.muscleGroup}
                                          </div>
                                          {completedSetPills.length > 0 && (
                                            <div className="mt-1.5 flex flex-wrap gap-1">
                                              {completedSetPills.map((s) => (
                                                <span
                                                  key={s.setId}
                                                  className="rounded-full border border-white/[0.12] bg-white/[0.03] px-2 py-0.5 text-[10px] tabular-nums text-white/[0.7]"
                                                >
                                                  S{s.setNumber}: {formatNumber(s.calories, 1)} kcal
                                                </span>
                                              ))}
                                            </div>
                                          )}
                                        </td>
                                        <td className="py-2.5 pr-3 align-top tabular-nums text-white/[0.68] whitespace-nowrap">
                                          {workText}
                                        </td>
                                        <td className="py-2.5 pr-3 align-top text-right tabular-nums text-white/[0.68]">
                                          {rateLabel}
                                        </td>
                                        <td className="py-2.5 pr-3 align-top text-right tabular-nums text-white/[0.68]">
                                          {formatNumber(ex.avgCaloriesPerSet, 2)}
                                        </td>
                                        <td className="py-2.5 align-top text-right tabular-nums font-medium text-[#f5f4f0] whitespace-nowrap">
                                          {formatNumber(ex.totalCalories, 1)} kcal
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </KineticTile>
        </div>

        {/* Precision Gym Utilities Tile */}
        <GymUtilitiesTile unit={unit} />
      </div>
    </SectionStage>
  );
};
