import React, { useEffect, useRef, useState } from 'react';
import { Check, Pause, Play, RotateCcw, Timer, Volume2, VolumeX } from 'lucide-react';
import { formatSecondsToTime } from '../../../utils/formatters';
import { playCompletionCue } from '../../../utils/audioCue';

const QUICK_DURATIONS = [
  { label: '30s', sec: 30 },
  { label: '45s', sec: 45 },
  { label: '60s', sec: 60 },
  { label: '90s', sec: 90 },
  { label: '2m', sec: 120 },
] as const;

export interface ActiveSetTimerProps {
  /** Changes when switching selected exercise or active set to resync default duration */
  exerciseKey: string;
  targetDurationSeconds?: number;
  hasTargetIncompleteSet: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onLogAndComplete: (recordedSeconds: number) => void;
}

/**
 * Isolated leaf timer module for timed holds, intervals, and conditioning sets.
 * Uses performance.now() timestamps so local ticks never drift or re-render parent tiles.
 */
export const ActiveSetTimer: React.FC<ActiveSetTimerProps> = ({
  exerciseKey,
  targetDurationSeconds,
  hasTargetIncompleteSet,
  soundEnabled,
  onToggleSound,
  onLogAndComplete,
}) => {
  const initialTarget = Math.max(5, Math.round(targetDurationSeconds || 45));

  const [mode, setMode] = useState<'countdown' | 'stopwatch'>('countdown');
  const [countdownTarget, setCountdownTarget] = useState<number>(initialTarget);
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [finishedFlash, setFinishedFlash] = useState<boolean>(false);

  const accumulatedMsRef = useRef<number>(0);
  const runStartPerfRef = useRef<number | null>(null);
  const chimedRef = useRef<boolean>(false);

  // Sync preset target when athlete switches exercises or updates target set
  useEffect(() => {
    setIsRunning(false);
    setFinishedFlash(false);
    accumulatedMsRef.current = 0;
    runStartPerfRef.current = null;
    chimedRef.current = false;
    setElapsedMs(0);
    setCountdownTarget(Math.max(5, Math.round(targetDurationSeconds || 45)));
  }, [exerciseKey, targetDurationSeconds]);

  useEffect(() => {
    if (!isRunning) return;
    runStartPerfRef.current = performance.now();

    const interval = window.setInterval(() => {
      if (runStartPerfRef.current === null) return;
      const total = accumulatedMsRef.current + (performance.now() - runStartPerfRef.current);

      if (mode === 'countdown') {
        const targetMs = countdownTarget * 1000;
        if (total >= targetMs) {
          accumulatedMsRef.current = targetMs;
          runStartPerfRef.current = null;
          setElapsedMs(targetMs);
          setIsRunning(false);
          setFinishedFlash(true);
          if (soundEnabled && !chimedRef.current) {
            chimedRef.current = true;
            playCompletionCue();
          }
          return;
        }
      }
      setElapsedMs(total);
    }, 100);

    return () => {
      if (runStartPerfRef.current !== null) {
        accumulatedMsRef.current += performance.now() - runStartPerfRef.current;
        runStartPerfRef.current = null;
      }
      window.clearInterval(interval);
    };
  }, [isRunning, mode, countdownTarget, soundEnabled]);

  const handleStartPause = () => {
    if (isRunning) {
      if (runStartPerfRef.current !== null) {
        accumulatedMsRef.current += performance.now() - runStartPerfRef.current;
        runStartPerfRef.current = null;
      }
      setIsRunning(false);
    } else {
      if (mode === 'countdown' && elapsedMs >= countdownTarget * 1000) {
        accumulatedMsRef.current = 0;
        setElapsedMs(0);
        setFinishedFlash(false);
        chimedRef.current = false;
      }
      setIsRunning(true);
    }
  };

  const handleReset = () => {
    setIsRunning(false);
    setFinishedFlash(false);
    accumulatedMsRef.current = 0;
    runStartPerfRef.current = null;
    chimedRef.current = false;
    setElapsedMs(0);
  };

  const handleSelectDuration = (seconds: number) => {
    const safe = Math.max(5, Math.min(3600, Math.round(seconds)));
    setMode('countdown');
    setCountdownTarget(safe);
    setIsRunning(false);
    setFinishedFlash(false);
    accumulatedMsRef.current = 0;
    runStartPerfRef.current = null;
    chimedRef.current = false;
    setElapsedMs(0);
  };

  const handleSwitchMode = (nextMode: 'countdown' | 'stopwatch') => {
    if (nextMode === mode) return;
    handleReset();
    setMode(nextMode);
  };

  const elapsedSeconds = Math.floor(elapsedMs / 1000);
  const remainingSeconds = Math.max(0, Math.ceil((countdownTarget * 1000 - elapsedMs) / 1000));
  const displayedSeconds = mode === 'countdown' ? remainingSeconds : elapsedSeconds;
  const progressPct =
    mode === 'countdown'
      ? Math.min(100, Math.max(0, (elapsedMs / (countdownTarget * 1000)) * 100))
      : Math.min(100, ((elapsedSeconds % 60) / 60) * 100);

  const recordedSecondsToLog =
    mode === 'countdown'
      ? elapsedSeconds > 0
        ? elapsedSeconds
        : countdownTarget
      : Math.max(1, elapsedSeconds);

  const handleLogSet = () => {
    const val = recordedSecondsToLog;
    handleReset();
    onLogAndComplete(val);
  };

  return (
    <div className="rounded-[14px] border border-white/[0.11] bg-white/[0.025] p-4 space-y-3.5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <Timer className="w-3.5 h-3.5 text-white/[0.6]" />
          <span className="text-[10.5px] uppercase tracking-[0.2em] text-white/[0.58]">
            EXERCISE TIMER · {mode === 'countdown' ? 'COUNTDOWN' : 'STOPWATCH'}
          </span>
          {finishedFlash && (
            <span className="rounded-full border border-white/[0.3] bg-white/[0.10] px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] text-white">
              Target Hit
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute timer chime' : 'Enable timer chime'}
            title={soundEnabled ? 'Timer chime on' : 'Timer chime muted'}
            className="w-7 h-7 rounded-full border border-white/[0.12] bg-white/[0.03] hover:border-white/35 text-white/[0.65] hover:text-white flex items-center justify-center transition-colors"
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>

          <div
            className="inline-flex rounded-full bg-[#09090a] p-[2.5px] border border-white/[0.12] text-[10.5px]"
            role="group"
            aria-label="Timer mode"
          >
            <button
              type="button"
              aria-pressed={mode === 'countdown'}
              onClick={() => handleSwitchMode('countdown')}
              className={`px-2.5 py-0.5 rounded-full transition-colors ${
                mode === 'countdown'
                  ? 'bg-white/[0.18] text-[#f5f4f0] font-medium'
                  : 'text-white/[0.45] hover:text-white/[0.8]'
              }`}
            >
              Countdown
            </button>
            <button
              type="button"
              aria-pressed={mode === 'stopwatch'}
              onClick={() => handleSwitchMode('stopwatch')}
              className={`px-2.5 py-0.5 rounded-full transition-colors ${
                mode === 'stopwatch'
                  ? 'bg-white/[0.18] text-[#f5f4f0] font-medium'
                  : 'text-white/[0.45] hover:text-white/[0.8]'
              }`}
            >
              Stopwatch
            </button>
          </div>
        </div>
      </div>

      {/* Main Clock + Primary Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-baseline gap-3">
          <span
            className={`text-[2.25rem] sm:text-[2.65rem] font-light tabular-nums leading-none tracking-[-0.03em] ${
              finishedFlash ? 'text-white drop-shadow-[0_0_12px_rgba(255,255,255,0.45)]' : 'text-[#f5f4f0]'
            }`}
          >
            {formatSecondsToTime(displayedSeconds)}
          </span>
          {mode === 'countdown' && (
            <span className="text-[12px] tabular-nums text-white/[0.45]">
              / {formatSecondsToTime(countdownTarget)}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleStartPause}
            className="kinetic-pill-smoked inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[12px] font-medium text-[#f5f4f0] hover:text-white min-h-[44px] sm:min-h-[34px]"
          >
            {isRunning ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{elapsedMs > 0 ? 'Resume' : 'Start'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset timer"
            className="w-11 h-11 sm:w-8 sm:h-8 rounded-full border border-white/[0.14] bg-white/[0.03] hover:border-white/35 text-white/[0.65] hover:text-white flex items-center justify-center transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleLogSet}
            disabled={!hasTargetIncompleteSet}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#eae8e1] hover:bg-white text-[#0a0a09] px-3.5 py-1.5 text-[12px] font-medium min-h-[44px] sm:min-h-[34px] disabled:opacity-35 disabled:pointer-events-none transition-colors shadow-[0_2px_10px_rgba(255,255,255,0.14)]"
          >
            <Check className="w-3.5 h-3.5 stroke-[2.2]" />
            <span>Log & Complete ({recordedSecondsToLog}s)</span>
          </button>
        </div>
      </div>

      {/* Monochrome Progress Line */}
      <div className="h-[2px] w-full rounded-full bg-white/[0.10] overflow-hidden">
        <div
          className="h-full rounded-full bg-white transition-[width] duration-150"
          style={{
            width: `${progressPct}%`,
            boxShadow: '0 0 8px rgba(255,255,255,0.45)',
          }}
        />
      </div>

      {/* Quick Presets (Countdown Mode) */}
      {mode === 'countdown' && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {QUICK_DURATIONS.map((chip) => (
              <button
                key={chip.sec}
                type="button"
                onClick={() => handleSelectDuration(chip.sec)}
                className={`rounded-full px-2.5 py-1 text-[11px] tabular-nums transition-colors border ${
                  countdownTarget === chip.sec
                    ? 'border-white/[0.45] bg-white/[0.14] text-white'
                    : 'border-white/[0.10] bg-white/[0.025] text-white/[0.55] hover:text-white hover:border-white/[0.24]'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleSelectDuration(countdownTarget - 15)}
              className="rounded-full border border-white/[0.12] bg-white/[0.03] hover:border-white/30 px-2.5 py-1 text-[11px] tabular-nums text-white/[0.68] hover:text-white"
            >
              -15s
            </button>
            <button
              type="button"
              onClick={() => handleSelectDuration(countdownTarget + 15)}
              className="rounded-full border border-white/[0.12] bg-white/[0.03] hover:border-white/30 px-2.5 py-1 text-[11px] tabular-nums text-white/[0.68] hover:text-white"
            >
              +15s
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
