import { WeightUnit } from '../domain/models/workout';

export function formatSecondsToTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds || 0));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = Math.floor(safe % 60);
  const pad = (num: number) => num.toString().padStart(2, '0');
  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

export function formatDurationHuman(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds || 0));
  if (safe < 60) return `${safe}s`;
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = Math.floor(safe % 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (seconds > 0 && minutes < 5) return `${minutes}m ${seconds}s`;
  return `${minutes} min`;
}

export function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDateKey(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

export function addDaysToDateKey(dateStr: string, deltaDays: number): string {
  const dt = parseLocalDateKey(dateStr);
  dt.setDate(dt.getDate() + deltaDays);
  return toLocalDateKey(dt);
}

export function diffDateKeysDays(earlierDateStr: string, laterDateStr: string): number {
  const a = parseLocalDateKey(earlierDateStr);
  const b = parseLocalDateKey(laterDateStr);
  return Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

export function getTodayDateString(): string {
  return toLocalDateKey(new Date());
}

export function formatDate(dateString: string): string {
  if (!dateString) return '';
  const date = /^\d{4}-\d{2}-\d{2}$/.test(dateString)
    ? parseLocalDateKey(dateString)
    : new Date(dateString);
  return date.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatNumber(val: number, decimals: number = 0): string {
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: decimals,
  }).format(val);
}

export function formatWeight(val: number, unit: WeightUnit): string {
  return `${formatNumber(val, 1)} ${unit}`;
}

export function formatPace(distanceMeters: number, durationSeconds: number): string {
  if (distanceMeters < 10 || durationSeconds <= 0) return '—';
  const secondsPerKm = Math.round(durationSeconds / (distanceMeters / 1000));
  return `${Math.floor(secondsPerKm / 60)}:${String(secondsPerKm % 60).padStart(2, '0')} /km`;
}

export function formatExerciseDisplayName(name: string): string {
  const trimmed = (name || '').trim();
  if (!trimmed) return '';
  if (!trimmed.includes('/')) return trimmed;
  const primary = trimmed.split(/\s*\/\s*/)[0]?.trim() || trimmed;
  return primary.toLowerCase() === 'shoulder exercise' ? 'Shoulder Movement' : primary;
}
