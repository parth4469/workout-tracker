import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Activity,
  Calendar,
  Dumbbell,
  FileText,
  Footprints,
  LayoutGrid,
  Library,
  LogOut,
  Menu,
  Play,
  ShieldCheck,
  TrendingUp,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { KineticLink, useKineticRouter } from '../../router/KineticRouter';
import { useAuthModal } from '../auth/AuthModalContext';
import { useActiveSession, useKineticStore } from '../../store';
import {
  KineticRoutePath,
  MOBILE_PRIMARY_NAV,
  WORKSPACE_PRIMARY_NAV,
  WORKSPACE_UTILITY_NAV,
} from '../../tokens/routes';
import { ArrowUpRightThin } from '../FeatureIcons';
import { KineticSyncStatusPill } from './KineticSyncStatusBadge';
import { cn } from '../../utils/cn';

const ROUTE_ICONS: Record<KineticRoutePath, React.ComponentType<{ className?: string }>> = {
  '/': LayoutGrid,
  '/app/dashboard': LayoutGrid,
  '/app/workout': Dumbbell,
  '/app/workout/active': Play,
  '/app/activity': Footprints,
  '/app/analytics': TrendingUp,
  '/app/calendar': Calendar,
  '/app/exercises': Activity,
  '/app/exercise-library': Library,
  '/app/reports': FileText,
  '/app/profile': User,
  '/privacy': ShieldCheck,
};

export interface KineticNavBarProps {
  mode: 'landing' | 'workspace';
}

/**
 * Three-compartment architectural top navigation on desktop matching the KINETIC visual system,
 * paired with a fixed safe-area mobile hardware header (with consolidated LIVE / DEMO MODE pill),
 * 5-slot bottom bar & portal More sheet.
 */
export const KineticNavBar: React.FC<KineticNavBarProps> = ({ mode }) => {
  const { pathname, isActive, navigate } = useKineticRouter();
  const { state, isGuestMode, syncState, exitGuestToPersonal } = useKineticStore();
  const { hasActiveSession } = useActiveSession();
  const isCloudAuthenticated =
    !isGuestMode &&
    state.authSession.mode === 'cloud' &&
    state.authSession.isAuthenticated;
  const { openAuthModal } = useAuthModal();
  const [moreOpen, setMoreOpen] = useState(false);
  const [demoSheetOpen, setDemoSheetOpen] = useState(false);

  useEffect(() => {
    if (!moreOpen && !demoSheetOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMoreOpen(false);
        setDemoSheetOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [moreOpen, demoSheetOpen]);

  if (mode === 'landing') {
    return null; // LandingPage renders its preserved self-contained animated navbar on desktop & MobileAuthEntry on mobile
  }

  const mobileUtilityItems = WORKSPACE_UTILITY_NAV.filter(
    (item) => item.path !== '/app/workout/active' || hasActiveSession
  );

  const isInMoreSheet = mobileUtilityItems.some((item) => item.path === pathname);

  const demoSheetNode = demoSheetOpen ? (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Demo workspace options"
      className="md:hidden fixed inset-0 z-[calc(var(--k-z-overlay)+6)] flex flex-col justify-end"
    >
      <button
        type="button"
        aria-label="Close demo mode menu"
        className="flex-1 bg-black/75 backdrop-blur-sm"
        onClick={() => setDemoSheetOpen(false)}
      />
      <div className="relative max-h-[90dvh] overflow-y-auto overscroll-contain bg-[#0c0c0d] border-t border-[var(--border-hairline-strong)] rounded-t-[20px] px-5 pt-5 pb-[calc(var(--bottom-nav-h)+1.5rem+env(safe-area-inset-bottom))] shadow-[0_-16px_48px_rgba(0,0,0,0.85)] space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <span className="text-[10.5px] uppercase tracking-[var(--k-track-eyebrow)] text-[var(--text-muted)]">
              DEMO SANDBOX // MAYA LIN
            </span>
            <p className="text-[13px] font-light text-[#cfceca] mt-1">
              Demo training logs stay isolated from your personal account.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDemoSheetOpen(false)}
            className="kinetic-icon-circle w-11 h-11 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:text-white shrink-0"
            aria-label="Close demo options"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => {
              setDemoSheetOpen(false);
              openAuthModal('register-email');
            }}
            className="kinetic-cta-bezel w-full rounded-full p-[3px] cursor-pointer"
          >
            <span className="kinetic-cta-bezel-inner flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-[13.5px] font-medium text-[#0a0a09] min-h-[48px]">
              <UserPlus className="w-4 h-4 text-[#0a0a09]" />
              <span>Create personal account</span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setDemoSheetOpen(false);
              exitGuestToPersonal();
              navigate('/');
            }}
            className="kinetic-pill-smoked w-full min-h-[48px] rounded-full px-5 py-3 flex items-center justify-center gap-2 text-[13.5px] text-[#e0dfda]"
          >
            <LogOut className="w-4 h-4" />
            <span>Exit Demo</span>
          </button>
        </div>
      </div>
    </div>
  ) : null;

  const moreSheetNode = moreOpen ? (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Workspace modules"
      className="md:hidden fixed inset-0 z-[calc(var(--k-z-overlay)+5)] flex flex-col justify-end"
    >
      <button
        type="button"
        aria-label="Close navigation menu"
        className="flex-1 bg-black/75 backdrop-blur-sm"
        onClick={() => setMoreOpen(false)}
      />
      <div className="relative max-h-[90dvh] overflow-y-auto overscroll-contain bg-[#0c0c0d] border-t border-[var(--border-hairline-strong)] rounded-t-[20px] px-5 pt-5 pb-[calc(var(--bottom-nav-h)+1.25rem+env(safe-area-inset-bottom))] shadow-[0_-16px_48px_rgba(0,0,0,0.85)]">
        <div className="flex items-center justify-between mb-4">
          <span className="text-[11px] uppercase tracking-[var(--k-track-eyebrow)] text-[var(--text-muted)]">
            Workspace Modules
          </span>
          <button
            type="button"
            onClick={() => setMoreOpen(false)}
            className="kinetic-icon-circle w-11 h-11 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:text-white"
            aria-label="Close menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {mobileUtilityItems.map((item) => {
            const Icon = ROUTE_ICONS[item.path];
            const active = pathname === item.path;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  navigate(item.path);
                }}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-2.5 px-3.5 py-3 rounded-[12px] border text-left min-h-[48px] transition-colors',
                  active
                    ? 'bg-[#1a1a1c] border-white/35 text-[#f3f2ee]'
                    : 'bg-[#080809] border-white/10 text-[#cfceca] hover:border-white/25'
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="text-[13px] font-medium truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 pt-3 border-t border-white/10 space-y-2.5">
          <div className="flex items-center justify-between px-3.5 py-2.5 rounded-[12px] border border-white/[0.08] bg-[#080809]">
            <span className="text-[11px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
              Sync Status
            </span>
            <KineticSyncStatusPill
              syncState={syncState}
              isGuestMode={isGuestMode}
              isCloudAuthenticated={isCloudAuthenticated}
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setMoreOpen(false);
              navigate('/');
            }}
            className="w-full min-h-[44px] py-2.5 text-[13px] text-[var(--text-muted)] hover:text-white text-center rounded-full border border-white/[0.08] bg-white/[0.02]"
          >
            Return to Showcase
          </button>
        </div>
      </div>
    </div>
  ) : null;

  return (
    <>
      <header className="fixed top-0 inset-x-0 md:relative md:top-auto md:inset-x-auto z-[var(--k-z-nav)] w-full pt-[env(safe-area-inset-top)] md:pt-0 h-[calc(var(--nav-mobile-h)+env(safe-area-inset-top))] md:h-[var(--nav-desktop-h)] shrink-0 backdrop-blur-md md:backdrop-blur-none">
        {/* Mobile-only continuous translucent obsidian glass wash (covers notch + full header seamlessly) */}
        <div
          aria-hidden="true"
          className="md:hidden pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(6,6,8,0.92) 0%, rgba(9,9,11,0.80) 70%, rgba(6,6,8,0.68) 100%)',
          }}
        />

        {/* Mobile Seamless Header Bar (< 768px): zero compartment backgrounds or black center gap */}
        <div className="md:hidden relative z-10 h-full w-full flex items-center justify-between gap-3 px-4 min-[390px]:px-5 bg-transparent border-0">
          <KineticLink
            to="/"
            aria-label="KINETIC Home"
            className="inline-flex items-center min-h-[44px] bg-transparent border-0 text-[14px] min-[390px]:text-[15px] font-medium uppercase tracking-[0.38em] min-[390px]:tracking-[var(--k-track-brand)] text-[#f2f1ed] whitespace-nowrap leading-none"
          >
            KINETIC
          </KineticLink>

          <div className="flex items-center gap-2 bg-transparent border-0 shrink-0">
            {hasActiveSession ? (
              <button
                type="button"
                onClick={() => navigate('/app/workout/active')}
                aria-label="Open active workout session"
                className="kinetic-pill-smoked inline-flex items-center gap-1.5 rounded-full px-3 min-h-[44px] text-[10.5px] uppercase tracking-[0.14em] text-[#f3f2ee] whitespace-nowrap"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--signal-active)] animate-pulse" />
                <span>LIVE</span>
              </button>
            ) : (
              isGuestMode && (
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    setDemoSheetOpen(true);
                  }}
                  aria-label="Demo mode options"
                  aria-expanded={demoSheetOpen}
                  className="kinetic-pill-smoked inline-flex items-center gap-1.5 rounded-full px-3 min-h-[44px] text-[10px] uppercase tracking-[0.14em] text-[#eae8e1] whitespace-nowrap"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--signal-warning)]" />
                  <span>DEMO MODE</span>
                </button>
              )
            )}

            <button
              type="button"
              onClick={() => navigate('/app/profile')}
              aria-label="Open athlete profile"
              aria-current={pathname === '/app/profile' ? 'page' : undefined}
              className={cn(
                'kinetic-icon-circle w-11 h-11 rounded-full flex items-center justify-center shrink-0',
                pathname === '/app/profile'
                  ? 'border-white/50 text-white'
                  : 'text-[#e0dfda]'
              )}
            >
              <User className="w-[18px] h-[18px]" />
            </button>
          </div>
        </div>

        {/* Desktop 3-Compartment Architectural Header (>= 768px — untouched) */}
        <div className="hidden md:grid relative h-full w-full md:grid-cols-[28.47%_43.36%_28.17%]">
          {/* Left Compartment: KINETIC Wordmark */}
          <div
            className="relative h-full flex items-center md:pl-[26.2%] overflow-hidden"
            style={{ background: 'var(--nav-bg-left)' }}
          >
            <div className="kinetic-brushed pointer-events-none absolute inset-0 opacity-35" />
            <div className="kinetic-grain pointer-events-none absolute inset-0 opacity-[0.095] mix-blend-soft-light" />
            <KineticLink
              to="/"
              aria-label="KINETIC Home"
              className="relative z-10 inline-flex items-center min-h-[44px] text-[clamp(1.02rem,1.25vw,1.5rem)] font-medium uppercase tracking-[var(--k-track-brand)] text-[#f2f1ed] whitespace-nowrap leading-none"
            >
              KINETIC
            </KineticLink>
          </div>

          {/* Center Compartment: Desktop 5-link Workspace Navigation */}
          <nav
            aria-label="Workspace navigation"
            className="flex relative h-full items-center justify-center px-4 overflow-hidden"
            style={{ background: 'var(--nav-bg-center)' }}
          >
            <div className="kinetic-brushed pointer-events-none absolute inset-0 opacity-60" />
            <div className="kinetic-grain pointer-events-none absolute inset-0 opacity-[0.11] mix-blend-soft-light" />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-0 inset-y-0 w-px"
              style={{ background: 'var(--nav-seam-divider)' }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-0 inset-y-0 w-px"
              style={{ background: 'var(--nav-seam-divider)' }}
            />

            <ul className="relative z-10 flex h-full items-center justify-center gap-[clamp(1.1rem,2.6vw,2.75rem)]">
              {WORKSPACE_PRIMARY_NAV.map((item) => {
                const active = isActive(item.path, item.matchPaths);
                return (
                  <li key={item.path} className="relative flex h-full items-center">
                    <KineticLink
                      to={item.path}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'kinetic-nav-link text-[clamp(0.84rem,0.95vw,1.02rem)] font-normal tracking-[0.01em] whitespace-nowrap leading-none',
                        active ? 'text-[#f6f5f2] font-medium' : 'text-[#aaa9a4]'
                      )}
                    >
                      {item.label}
                    </KineticLink>
                    {active && (
                      <>
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 w-[165%] h-8"
                          style={{
                            background:
                              'radial-gradient(ellipse at 50% 100%, rgba(255,255,255,0.18) 0%, transparent 72%)',
                          }}
                        />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute bottom-0 left-0 right-0 h-[2px] bg-white"
                          style={{
                            boxShadow: '0 0 10px rgba(255,255,255,0.85)',
                          }}
                        />
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Right Compartment: Desktop Utility Links + Primary CTA */}
          <div
            className="relative h-full flex items-center justify-end gap-4 pr-[10%] overflow-hidden shrink-0"
            style={{ background: 'var(--nav-bg-right)' }}
          >
            <div className="kinetic-brushed pointer-events-none absolute inset-0 opacity-35" />
            <div className="kinetic-grain pointer-events-none absolute inset-0 opacity-[0.095] mix-blend-soft-light" />

            <KineticLink
              to="/app/activity"
              className={cn(
                'hidden xl:inline-flex kinetic-nav-link relative z-10 text-[13.5px] whitespace-nowrap',
                pathname === '/app/activity' ? 'text-[#f6f5f2]' : 'text-[#aaa9a4]'
              )}
            >
              Activity
            </KineticLink>

            <KineticLink
              to="/app/reports"
              className={cn(
                'hidden lg:inline-flex kinetic-nav-link relative z-10 text-[13.5px] whitespace-nowrap',
                pathname === '/app/reports' ? 'text-[#f6f5f2]' : 'text-[#aaa9a4]'
              )}
            >
              Reports
            </KineticLink>

            <KineticLink
              to="/app/profile"
              className={cn(
                'inline-flex kinetic-nav-link relative z-10 text-[13.5px] whitespace-nowrap',
                pathname === '/app/profile' ? 'text-[#f6f5f2]' : 'text-[#aaa9a4]'
              )}
            >
              Profile
            </KineticLink>

            <button
              type="button"
              onClick={() => navigate(hasActiveSession ? '/app/workout/active' : '/app/workout')}
              className="kinetic-cta-solid relative z-10 inline-flex items-center gap-2 rounded-full bg-[var(--cta-solid-bg)] px-4 lg:px-5 py-2 text-[13px] font-medium text-[var(--cta-solid-fg)] whitespace-nowrap shadow-[var(--cta-solid-shadow)] min-h-[36px]"
            >
              {hasActiveSession && (
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--signal-active)]" />
              )}
              <span>{hasActiveSession ? 'Resume live' : 'Start workout'}</span>
              <ArrowUpRightThin className="kinetic-arrow w-3.5 h-3.5 text-[#0a0a09]" />
            </button>
          </div>
        </div>

        {/* Mobile Continuous 100%-Width Specular Bottom Hairline */}
        <div
          aria-hidden="true"
          className="md:hidden pointer-events-none absolute bottom-0 inset-x-0 h-px"
          style={{
            background:
              'linear-gradient(90deg, rgba(248,246,240,0.06) 0%, rgba(248,246,240,0.18) 50%, rgba(248,246,240,0.06) 100%)',
          }}
        />

        {/* Desktop Specular Bottom Ridge (untouched) */}
        <div
          aria-hidden="true"
          className="hidden md:block pointer-events-none absolute bottom-0 inset-x-0 h-px"
          style={{ background: 'var(--nav-bottom-ridge)' }}
        />
      </header>

      {/* Mobile Bottom Navigation Bar (5-slot: Home, Workout, Activity, Calendar, More) */}
      <nav
        aria-label="Mobile workspace navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-[var(--k-z-overlay)] bg-[#070707]/[0.92] backdrop-blur-md border-t border-[var(--border-hairline-strong)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 h-[var(--bottom-nav-h)] px-1.5">
          {MOBILE_PRIMARY_NAV.map((item) => {
            const active = isActive(item.path, item.matchPaths);
            const Icon = ROUTE_ICONS[item.path];
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  setDemoSheetOpen(false);
                  navigate(item.path);
                }}
                aria-label={item.label}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative flex flex-col items-center justify-center gap-1 min-h-[44px] min-w-[44px] rounded-lg transition-colors duration-150',
                  active ? 'text-[#f3f2ee]' : 'text-[#8c8b87]'
                )}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 w-7 h-[2px] rounded-full bg-[#eae8e1] shadow-[0_0_8px_rgba(255,255,255,0.65)]"
                  />
                )}
                <Icon className="w-[18px] h-[18px]" />
                <span className="text-[10.5px] font-medium tracking-[0.02em] leading-none">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => {
              setDemoSheetOpen(false);
              setMoreOpen((prev) => !prev);
            }}
            aria-label="More workspace modules"
            aria-expanded={moreOpen}
            className={cn(
              'relative flex flex-col items-center justify-center gap-1 min-h-[44px] min-w-[44px] rounded-lg transition-colors duration-150',
              moreOpen || isInMoreSheet ? 'text-[#f3f2ee]' : 'text-[#8c8b87]'
            )}
          >
            {(moreOpen || isInMoreSheet) && (
              <span
                aria-hidden="true"
                className="absolute top-0 w-7 h-[2px] rounded-full bg-[#eae8e1] shadow-[0_0_8px_rgba(255,255,255,0.65)]"
              />
            )}
            {moreOpen ? <X className="w-[18px] h-[18px]" /> : <Menu className="w-[18px] h-[18px]" />}
            <span className="text-[10.5px] font-medium tracking-[0.02em] leading-none">More</span>
          </button>
        </div>
      </nav>

      {typeof document !== 'undefined' && moreSheetNode
        ? createPortal(moreSheetNode, document.body)
        : moreSheetNode}
      {typeof document !== 'undefined' && demoSheetNode
        ? createPortal(demoSheetNode, document.body)
        : demoSheetNode}
    </>
  );
};
