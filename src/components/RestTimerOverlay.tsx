import React, { useState, useEffect } from 'react';
import { Timer, Plus, FastForward, Minimize2, Maximize2, X, Check } from 'lucide-react';
import { formatSecondsToTime } from '../utils/formatters';
import { soundService } from '../services/soundService';
import { Button } from './ui/Button';

interface RestTimerOverlayProps {
  initialDuration: number;
  onDismiss: () => void;
  soundEnabled?: boolean;
}

export const RestTimerOverlay: React.FC<RestTimerOverlayProps> = ({
  initialDuration = 60,
  onDismiss,
  soundEnabled = true,
}) => {
  const [totalDuration, setTotalDuration] = useState(initialDuration);
  const [timeLeft, setTimeLeft] = useState(initialDuration);
  const [isMinimized, setIsMinimized] = useState(false);

  useEffect(() => {
    setTimeLeft(initialDuration);
    setTotalDuration(initialDuration);
  }, [initialDuration]);

  useEffect(() => {
    if (timeLeft <= 0) {
      if (soundEnabled) soundService.playRestDoneAlert();
      const timer = setTimeout(() => {
        onDismiss();
      }, 1000);
      return () => clearTimeout(timer);
    }

    const interval = setInterval(() => {
      setTimeLeft(prev => prev - 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [timeLeft, onDismiss, soundEnabled]);

  const addTime = (seconds: number) => {
    setTimeLeft(prev => prev + seconds);
    setTotalDuration(prev => prev + seconds);
  };

  const progressPct =
    totalDuration > 0
      ? Math.max(0, Math.min(100, ((totalDuration - timeLeft) / totalDuration) * 100))
      : 100;

  if (isMinimized) {
    return (
      <div className="fixed bottom-20 right-4 z-50">
        <button
          onClick={() => setIsMinimized(false)}
          aria-label={`Expand rest timer, ${formatSecondsToTime(timeLeft)} remaining`}
          className="min-h-11 flex items-center gap-2 px-3 py-1.5 bg-neutral-900 text-white rounded-full font-mono text-xs border border-neutral-700 shadow-xl cursor-pointer hover:border-neutral-500 transition-colors"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>REST: {formatSecondsToTime(timeLeft)}</span>
          <Maximize2 className="w-3 h-3 text-neutral-400 ml-1" />
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-x-4 bottom-20 md:bottom-8 md:right-8 md:left-auto md:w-80 z-50">
      <div className={`rest-timer-card bg-[#0c0c0e] border border-neutral-800 rounded-2xl p-4 shadow-2xl backdrop-blur-xl space-y-3 ${timeLeft <= 0 ? 'is-complete' : ''}`} role="timer" aria-label={`Rest timer: ${formatSecondsToTime(timeLeft)} remaining`}>
        {/* Header */}
        <div className="flex items-center justify-between pb-2 border-b border-neutral-900">
          <div className="flex items-center gap-2 text-neutral-400 font-mono text-[11px] uppercase tracking-wider">
            <Timer className="w-3.5 h-3.5" />
            <span>Rest Countdown</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setIsMinimized(true)}
              className="p-1 rounded text-neutral-500 hover:text-white transition-colors"
              title="Minimize"
            >
              <Minimize2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onDismiss}
              className="p-1 rounded text-neutral-500 hover:text-white transition-colors"
              title="Dismiss"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Minimal Progress hairline */}
        <div className="w-full bg-neutral-900 h-1 rounded-full overflow-hidden">
          <div
            className="bg-white h-full origin-left transition-transform duration-1000 ease-linear"
            style={{ transform: `scaleX(${progressPct / 100})` }}
          />
        </div>

        {/* Big Countdown Number */}
        <div className="flex items-baseline justify-between pt-1">
          <div
            className={`text-4xl font-mono font-semibold tracking-tight tabular-nums ${
              timeLeft <= 5 ? 'text-amber-400 animate-pulse' : 'text-white'
            }`}
          >
            {formatSecondsToTime(timeLeft)}
          </div>
            <span className="rest-timer-status text-[10px] font-mono uppercase tracking-widest text-neutral-500">
            {timeLeft > 0 ? 'Recovering' : <><Check className="timer-ready-check h-3 w-3" aria-hidden="true" /> Ready</>}
          </span>
        </div>

        {/* Quick adjustments */}
        <div className="flex items-center gap-2 pt-1">
          <Button
            variant="secondary"
            size="xs"
            onClick={() => addTime(15)}
            icon={<Plus className="w-3 h-3" />}
          >
            15s
          </Button>
          <Button
            variant="secondary"
            size="xs"
            onClick={() => addTime(30)}
            icon={<Plus className="w-3 h-3" />}
          >
            30s
          </Button>
          <Button
            variant="ghost"
            size="xs"
            onClick={onDismiss}
            icon={<FastForward className="w-3 h-3" />}
            className="ml-auto"
          >
            Skip Rest
          </Button>
        </div>
      </div>
    </div>
  );
};
