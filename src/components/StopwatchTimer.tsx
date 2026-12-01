import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Check, Clock } from 'lucide-react';
import { formatSecondsToTime } from '../utils/formatters';
import { soundService } from '../services/soundService';
import { Button } from './ui/Button';

interface StopwatchTimerProps {
  initialSeconds?: number;
  onComplete: (durationSeconds: number) => void;
  label?: string;
  soundEnabled?: boolean;
}

export const StopwatchTimer: React.FC<StopwatchTimerProps> = ({
  initialSeconds = 0,
  onComplete,
  label = 'Hold Timer',
  soundEnabled = true,
}) => {
  const [seconds, setSeconds] = useState(initialSeconds);
  const [isRunning, setIsRunning] = useState(false);
  const [isManualEdit, setIsManualEdit] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = window.setInterval(() => {
        setSeconds(prev => prev + 1);
      }, 1000);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning]);

  const handleStartPause = () => {
    setIsRunning(!isRunning);
  };

  const handleReset = () => {
    setIsRunning(false);
    setSeconds(0);
  };

  const handleComplete = () => {
    setIsRunning(false);
    if (soundEnabled) soundService.playCompletionChime();
    onComplete(seconds);
  };

  const handleManualSave = () => {
    const val = parseInt(manualInput, 10);
    if (!isNaN(val) && val >= 0) {
      setSeconds(val);
      onComplete(val);
    }
    setIsManualEdit(false);
  };

  return (
    <div className="bg-[#0c0c0e] border border-neutral-800 rounded-xl p-4 flex flex-col items-center justify-center gap-3">
      <div className="flex items-center justify-between w-full px-1">
        <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-neutral-500" />
          {label}
        </span>
        <button
          type="button"
          onClick={() => {
            setManualInput(seconds.toString());
            setIsManualEdit(!isManualEdit);
          }}
          className="text-xs text-neutral-400 hover:text-white font-mono transition-colors"
        >
          {isManualEdit ? 'Cancel' : 'Edit Manually'}
        </button>
      </div>

      {isManualEdit ? (
        <div className="flex items-center gap-2 my-1">
          <input
            type="number"
            min="0"
            value={manualInput}
            onChange={e => setManualInput(e.target.value)}
            placeholder="Seconds"
            className="w-24 bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-1.5 text-center text-lg font-mono text-white focus:outline-none focus:border-white"
            autoFocus
          />
          <span className="text-xs text-neutral-400 font-mono">sec</span>
          <Button size="xs" variant="primary" onClick={handleManualSave}>
            Save
          </Button>
        </div>
      ) : (
        <div className="font-mono text-4xl sm:text-5xl font-semibold tracking-tight text-white my-1 tabular-nums">
          {formatSecondsToTime(seconds)}
        </div>
      )}

      <div className="flex items-center gap-2 pt-1 w-full justify-center">
        <Button
          variant={isRunning ? 'secondary' : 'primary'}
          size="sm"
          icon={isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
          onClick={handleStartPause}
        >
          {isRunning ? 'Pause' : 'Start'}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          icon={<RotateCcw className="w-3.5 h-3.5" />}
          onClick={handleReset}
          disabled={seconds === 0 && !isRunning}
        >
          Reset
        </Button>
        <Button
          variant="secondary"
          size="sm"
          icon={<Check className="w-3.5 h-3.5" />}
          onClick={handleComplete}
          disabled={seconds === 0}
        >
          Log Time
        </Button>
      </div>
    </div>
  );
};
