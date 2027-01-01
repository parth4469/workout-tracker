import React, { useEffect, useRef } from 'react';
import { FastForward, Minus, Plus, Volume2, VolumeX } from 'lucide-react';
import { useActiveSession, useRestRemainingSeconds } from '../../../store';
import { formatSecondsToTime } from '../../../utils/formatters';
import { playCompletionCue } from '../../../utils/audioCue';

export interface RestTimerDockProps {
  soundEnabled: boolean;
  onToggleSound: () => void;
}

/**
 * Isolated leaf Rest Timer bar subscribed to `useRestRemainingSeconds()`.
 * Plays an optional subtle chime at 00:00 and clears cleanly without page re-renders.
 */
export const RestTimerDock: React.FC<RestTimerDockProps> = ({
  soundEnabled,
  onToggleSound,
}) => {
  const { activeSession, startRestTimer, clearRestTimer } = useActiveSession();
  const remaining = useRestRemainingSeconds();
  const restTimer = activeSession?.restTimer;
  const hadActiveRestRef = useRef(false);

  useEffect(() => {
    if (restTimer && remaining > 0) {
      hadActiveRestRef.current = true;
      return;
    }

    if (restTimer && remaining <= 0 && hadActiveRestRef.current) {
      hadActiveRestRef.current = false;
      if (soundEnabled) {
        playCompletionCue();
      }
      const timeout = window.setTimeout(() => {
        clearRestTimer();
      }, 650);
      return () => window.clearTimeout(timeout);
    }

    if (!restTimer) {
      hadActiveRestRef.current = false;
    }
  }, [restTimer, remaining, soundEnabled, clearRestTimer]);

  if (!restTimer || remaining <= 0) return null;

  const totalDur = Math.max(5, restTimer.durationSeconds);
  const progressPct = Math.min(100, Math.max(0, (remaining / totalDur) * 100));

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[calc(var(--bottom-nav-h)+env(safe-area-inset-bottom)+8px)] md:bottom-5 left-1/2 -translate-x-1/2 z-[var(--k-z-overlay)] w-[94vw] max-w-md"
    >
      <div className="rounded-[16px] border border-white/[0.22] bg-[#0c0c0e]/95 backdrop-blur-md px-3.5 sm:px-4 py-3 shadow-[0_14px_40px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.22)] space-y-2.5">
        <div className="flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-2 h-2 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.9)] animate-pulse shrink-0"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <div className="text-[9px] sm:text-[9.5px] uppercase tracking-[0.18em] text-white/[0.52] leading-none truncate">
                REST RECOVERY
              </div>
              <div className="text-[1.35rem] sm:text-[1.45rem] font-light tabular-nums text-white leading-tight mt-0.5">
                {formatSecondsToTime(remaining)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Mute rest chime' : 'Enable rest chime'}
              className="w-11 h-11 sm:w-8 sm:h-8 rounded-full border border-white/[0.12] bg-white/[0.03] hover:border-white/35 text-white/[0.65] hover:text-white flex items-center justify-center transition-colors"
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => {
                if (remaining <= 15) clearRestTimer();
                else startRestTimer(remaining - 15, restTimer.exerciseId);
              }}
              aria-label="Subtract 15 seconds"
              className="kinetic-pill-smoked inline-flex items-center justify-center gap-0.5 rounded-full px-2.5 py-1 text-[11px] tabular-nums text-[#eae8e1] hover:text-white min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-[32px]"
            >
              <Minus className="w-2.5 h-2.5" />
              <span>15s</span>
            </button>

            <button
              type="button"
              onClick={() => startRestTimer(remaining + 15, restTimer.exerciseId)}
              aria-label="Add 15 seconds"
              className="kinetic-pill-smoked inline-flex items-center justify-center gap-0.5 rounded-full px-2.5 py-1 text-[11px] tabular-nums text-[#eae8e1] hover:text-white min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-[32px]"
            >
              <Plus className="w-2.5 h-2.5" />
              <span>15s</span>
            </button>

            <button
              type="button"
              onClick={clearRestTimer}
              className="inline-flex items-center justify-center gap-1 rounded-full bg-white/[0.14] hover:bg-white/[0.22] border border-white/[0.26] px-3 py-1 text-[11.5px] font-medium text-white min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-[32px] transition-colors"
            >
              <span>Skip</span>
              <FastForward className="w-3 h-3" />
            </button>
          </div>
        </div>

        <div className="h-[2px] w-full rounded-full bg-white/[0.10] overflow-hidden">
          <div
            className="h-full rounded-full bg-white transition-[width] duration-300"
            style={{
              width: `${progressPct}%`,
              boxShadow: '0 0 8px rgba(255,255,255,0.55)',
            }}
          />
        </div>
      </div>
    </div>
  );
};
