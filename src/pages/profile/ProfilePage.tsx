import React from 'react';
import { ChevronRight, Cloud, LogOut, RefreshCw, RotateCcw, ShieldCheck } from 'lucide-react';
import { KineticTile, SectionStage } from '../../components/kinetic';
import {
  KineticSyncStatusPill,
  formatLastSynced,
} from '../../components/kinetic/KineticSyncStatusBadge';
import { useAuthModal } from '../../components/auth/AuthModalContext';
import { useKineticRouter } from '../../router/KineticRouter';
import { useKineticStore } from '../../store';
import { KineticRoutePath } from '../../tokens/routes';
import { formatDate } from '../../utils/formatters';
import { ProfileEditor } from './ProfileEditor';

const PROFILE_QUICK_LINKS: ReadonlyArray<{
  path: KineticRoutePath;
  label: string;
  sublabel: string;
}> = [
  { path: '/app/activity', label: 'Activity & Maps', sublabel: 'Steps, distance & route canvas' },
  { path: '/app/reports', label: 'Reports & Export', sublabel: 'CSV, JSON backups & utilities' },
  { path: '/app/exercises', label: 'Anatomy', sublabel: '16-muscle readiness & targeting' },
  { path: '/app/exercise-library', label: 'Exercise Library', sublabel: 'Catalog & custom movements' },
  { path: '/privacy', label: 'Privacy Policy', sublabel: 'Data storage & permission notice' },
];

export const ProfilePage: React.FC = () => {
  const {
    state,
    isGuestMode,
    syncState,
    updateProfileAndSyncWeight,
    enterGuestMode,
    exitGuestToPersonal,
    signOutAccount,
    syncNow,
  } = useKineticStore();
  const { openAuthModal } = useAuthModal();
  const { navigate } = useKineticRouter();

  const sortedMetrics = [...state.bodyMetrics].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );

  const isCloudAuthenticated =
    !isGuestMode &&
    state.authSession.mode === 'cloud' &&
    state.authSession.isAuthenticated;

  const providerLabel =
    state.authSession.provider === 'google'
      ? 'Google'
      : state.authSession.provider === 'email'
        ? 'Email'
        : state.authSession.provider === 'google-prototype'
          ? 'Google (Local)'
          : isGuestMode
            ? 'Demo'
            : 'Local';

  return (
    <SectionStage
      stageId="stage.profile"
      eyebrow="SYSTEM / ATHLETE 07"
      title="Athlete Profile."
      subtitle="Calibration preferences, units, goals, cloud sync and data stewardship."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-5">
        <ProfileEditor
          settings={state.settings}
          onSaveProfile={updateProfileAndSyncWeight}
        />

        <div className="lg:col-span-5 space-y-4 md:space-y-5">
          {/* Session Mode & Account Controls */}
          <KineticTile
            tileId="profile.storage-control"
            layoutId="spatial-profile.storage-control"
            slotRole="secondary"
            surface="obsidian"
            elevation="workspace"
            rim="default"
            entranceIndex={1}
            contentClassName="p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10.5px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
                  SESSION SCOPE
                </span>
                <h3 className="text-[1.2rem] font-normal text-[#f3f2ee] mt-1">
                  {isGuestMode
                    ? 'Guest Demo Workspace'
                    : isCloudAuthenticated
                      ? 'Cloud-Synced Account'
                      : 'Personal Local Profile'}
                </h3>
              </div>
              <ShieldCheck className="w-4 h-4 mt-1 text-[#eae8e1]" />
            </div>

            <div className="rounded-[10px] border border-white/10 bg-[#0b0b0a] p-3.5 text-[12.5px] space-y-1.5">
              <div className="flex justify-between text-[var(--text-secondary)]">
                <span>Display Name</span>
                <span className="text-[#f2f1ed] font-medium">{state.authSession.displayName}</span>
              </div>
              {state.authSession.email && (
                <div className="flex justify-between gap-3 text-[var(--text-secondary)]">
                  <span>Email</span>
                  <span className="text-[#f2f1ed] truncate">{state.authSession.email}</span>
                </div>
              )}
              <div className="flex items-center justify-between text-[var(--text-secondary)]">
                <span>Provider</span>
                <span className="inline-flex items-center rounded-full border border-white/15 bg-white/[0.04] px-2.5 py-0.5 text-[10.5px] uppercase tracking-[0.12em] text-[#eae8e1]">
                  {providerLabel}
                </span>
              </div>
              <div className="flex justify-between text-[var(--text-secondary)]">
                <span>Workouts Stored</span>
                <span className="tabular-nums text-[#f2f1ed]">{state.workouts.length}</span>
              </div>
            </div>

            {isGuestMode ? (
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => openAuthModal('register-email')}
                  className="kinetic-cta-solid flex-1 rounded-full bg-[#eae8e1] px-4 py-2.5 text-[12.5px] font-medium text-[#0a0a09] min-h-[44px]"
                >
                  Create Personal Account
                </button>
                <button
                  type="button"
                  onClick={() => enterGuestMode(true)}
                  className="kinetic-cta-ghost inline-flex items-center justify-center gap-1.5 rounded-full border border-white/20 px-4 py-2.5 text-[12.5px] text-[#e0dfda] min-h-[44px]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Demo</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    exitGuestToPersonal();
                    navigate('/app/dashboard');
                  }}
                  className="w-full text-center text-[12px] text-[var(--text-muted)] hover:text-white pt-1 min-h-[40px]"
                >
                  Return to Personal Storage
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => enterGuestMode(true)}
                  className="kinetic-cta-ghost flex-1 rounded-full border border-white/20 px-4 py-2.5 text-[12.5px] text-[#e0dfda] min-h-[44px]"
                >
                  Guest Demo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void signOutAccount().then(() => {
                      navigate('/');
                    });
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2.5 text-[12.5px] text-[#f2f1ed] hover:border-white/35 min-h-[44px]"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign out</span>
                </button>
              </div>
            )}
          </KineticTile>

          {/* Monochrome Cloud Sync Status Card */}
          <KineticTile
            tileId="profile.sync-status"
            slotRole="secondary"
            surface="obsidian"
            elevation="workspace"
            rim="subtle"
            entranceIndex={2}
            contentClassName="p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10.5px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
                  CLOUD SYNC
                </span>
                <div className="mt-2">
                  <KineticSyncStatusPill
                    syncState={syncState}
                    isGuestMode={isGuestMode}
                    isCloudAuthenticated={isCloudAuthenticated}
                  />
                </div>
              </div>
              <Cloud className="w-4 h-4 mt-1 text-[var(--text-secondary)]" />
            </div>

            <div className="rounded-[10px] border border-white/10 bg-[#0b0b0a] p-3.5 text-[12.5px] space-y-1.5">
              <div className="flex justify-between text-[var(--text-secondary)]">
                <span>Last synced</span>
                <span className="tabular-nums text-[#f2f1ed]">
                  {isCloudAuthenticated ? formatLastSynced(syncState.lastSyncedAt) : 'Local only'}
                </span>
              </div>
              <div className="flex justify-between text-[var(--text-secondary)]">
                <span>Snapshot revision</span>
                <span className="tabular-nums text-[#f2f1ed]">
                  {isCloudAuthenticated ? `#${syncState.lastSyncedRevision}` : '—'}
                </span>
              </div>
              <div className="flex justify-between text-[var(--text-secondary)]">
                <span>Pending changes</span>
                <span className="tabular-nums text-[#f2f1ed]">
                  {isCloudAuthenticated ? syncState.pendingCount : 0}
                </span>
              </div>
            </div>

            {syncState.lastError && isCloudAuthenticated && (
              <p className="text-[11.5px] text-[var(--text-secondary)] leading-relaxed">
                {syncState.lastError}
              </p>
            )}

            <button
              type="button"
              disabled={!isCloudAuthenticated || syncState.status === 'syncing'}
              onClick={() => void syncNow()}
              className="kinetic-cta-ghost w-full inline-flex items-center justify-center gap-2 rounded-full border border-white/20 bg-white/[0.03] px-4 py-2.5 text-[13px] text-[#f2f1ed] min-h-[44px] disabled:opacity-45"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${syncState.status === 'syncing' ? 'animate-spin' : ''}`}
              />
              <span>
                {syncState.status === 'syncing'
                  ? 'Syncing…'
                  : isCloudAuthenticated
                    ? 'Sync now'
                    : isGuestMode
                      ? 'Demo stays local'
                      : 'Sign in to enable sync'}
              </span>
            </button>
          </KineticTile>

          {/* Weight History Trail */}
          <KineticTile
            tileId="profile.weight-history"
            layoutId="spatial-profile.weight-history"
            slotRole="recent"
            surface="graphite"
            elevation="workspace"
            rim="subtle"
            entranceIndex={3}
            contentClassName="p-5 sm:p-6 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
                WEIGHT HISTORY
              </span>
              <span className="text-[11px] tabular-nums text-[var(--text-subtle)]">
                {sortedMetrics.length} entries
              </span>
            </div>

            {sortedMetrics.length === 0 ? (
              <p className="text-[12.5px] font-light text-[var(--text-muted)]">
                Updating your current weight appends a dated entry automatically without erasing history.
              </p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {sortedMetrics.slice(0, 6).map((m, idx) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between py-1.5 border-b border-white/[0.06] last:border-b-0 text-[12.5px]"
                  >
                    <span className="text-[var(--text-secondary)]">{formatDate(m.date)}</span>
                    <span className="tabular-nums text-[#f2f1ed] font-medium">
                      {m.weight} {m.unit || state.settings.preferredUnit}
                      {idx === 0 && (
                        <span className="ml-2 text-[10px] uppercase tracking-[0.14em] text-[#eae8e1]">
                          Latest
                        </span>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </KineticTile>

          {/* Quick Links to Activity, Reports, Anatomy, Library & Privacy */}
          <KineticTile
            tileId="profile.quick-links"
            slotRole="secondary"
            surface="obsidian"
            elevation="workspace"
            rim="subtle"
            entranceIndex={4}
            contentClassName="p-5 sm:p-6 space-y-2.5"
          >
            <span className="block text-[10.5px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
              MODULES &amp; LEGAL
            </span>
            <div className="divide-y divide-white/[0.07]">
              {PROFILE_QUICK_LINKS.map((item) => (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => navigate(item.path)}
                  className="w-full py-2.5 flex items-center justify-between gap-3 text-left min-h-[44px] group hover:text-white transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-normal text-[#f2f1ed] group-hover:text-white">
                      {item.label}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] truncate">
                      {item.sublabel}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[var(--text-subtle)] group-hover:text-white shrink-0" />
                </button>
              ))}
            </div>
          </KineticTile>
        </div>
      </div>
    </SectionStage>
  );
};
