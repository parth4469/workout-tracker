import React from 'react';
import { Cloud, CloudOff, RefreshCw, AlertTriangle } from 'lucide-react';
import type { SyncManagerState } from '../../services/sync/syncTypes';
import { cn } from '../../utils/cn';

export interface SyncStatusDescriptor {
  label: string;
  tone: 'neutral' | 'active' | 'warning' | 'muted';
  icon: 'cloud' | 'off' | 'syncing' | 'alert';
}

export function describeSyncStatus(
  syncState: SyncManagerState,
  options: { isGuestMode: boolean; isCloudAuthenticated: boolean }
): SyncStatusDescriptor {
  if (options.isGuestMode) {
    return { label: 'Local Demo', tone: 'muted', icon: 'off' };
  }
  if (!options.isCloudAuthenticated) {
    return { label: 'Local Only', tone: 'muted', icon: 'off' };
  }
  if (syncState.status === 'syncing') {
    return { label: 'Syncing…', tone: 'active', icon: 'syncing' };
  }
  if (syncState.status === 'offline' || !syncState.isOnline) {
    const queued = syncState.pendingCount;
    return {
      label: queued > 0 ? `Offline · ${queued} queued` : 'Offline',
      tone: 'warning',
      icon: 'off',
    };
  }
  if (syncState.status === 'conflict') {
    return { label: 'Conflict · Retry pending', tone: 'warning', icon: 'alert' };
  }
  if (syncState.status === 'error') {
    return {
      label: syncState.pendingCount > 0 ? `Retry pending · ${syncState.pendingCount}` : 'Retry pending',
      tone: 'warning',
      icon: 'alert',
    };
  }
  if (syncState.pendingCount > 0) {
    return {
      label: `Queued · ${syncState.pendingCount}`,
      tone: 'neutral',
      icon: 'cloud',
    };
  }
  return { label: 'Synced', tone: 'active', icon: 'cloud' };
}

export function formatLastSynced(iso: string | null): string {
  if (!iso) return 'Not synced yet';
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return 'Not synced yet';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 15) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(ts).toLocaleDateString();
}

export const KineticSyncStatusPill: React.FC<{
  syncState: SyncManagerState;
  isGuestMode: boolean;
  isCloudAuthenticated: boolean;
  className?: string;
}> = ({ syncState, isGuestMode, isCloudAuthenticated, className }) => {
  const info = describeSyncStatus(syncState, { isGuestMode, isCloudAuthenticated });
  const Icon =
    info.icon === 'syncing'
      ? RefreshCw
      : info.icon === 'off'
        ? CloudOff
        : info.icon === 'alert'
          ? AlertTriangle
          : Cloud;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border border-white/[0.14] bg-white/[0.04] px-2.5 py-1 text-[10.5px] tracking-[0.06em] whitespace-nowrap',
        info.tone === 'active'
          ? 'text-[#f2f1ed] border-white/25'
          : info.tone === 'warning'
            ? 'text-[#dcdbd6] border-white/20'
            : 'text-[var(--text-muted)]',
        className
      )}
    >
      <Icon
        className={cn(
          'w-3 h-3 shrink-0',
          info.icon === 'syncing' && 'animate-spin'
        )}
      />
      <span>{info.label}</span>
    </span>
  );
};
