import React, { useState, useEffect, useRef } from 'react';
import {
  LayoutDashboard,
  Dumbbell,
  Calendar,
  Layers,
  Scale,
  History,
  TrendingUp,
  Footprints,
  BookOpen,
  Award,
  FileText,
  Settings,
  Menu,
  X,
  Play,
  ChevronRight,
  ArrowLeft,
  Sparkles,
} from 'lucide-react';
import { formatSecondsToTime } from '../utils/formatters';
import { BrandLogo } from './BrandLogo';

export type NavTab =
  | 'dashboard'
  | 'workout'
  | 'activity'
  | 'calendar'
  | 'schedule'
  | 'history'
  | 'analytics'
  | 'metrics'
  | 'exercises'
  | 'prs'
  | 'reports'
  | 'settings';

interface NavbarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  activeWorkoutSeconds?: number | null;
  hasActiveWorkout?: boolean;
}

interface NavItem {
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  hasBadge?: boolean;
  desc?: string;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  onSelectTab,
  activeWorkoutSeconds,
  hasActiveWorkout,
}) => {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [easterEgg, setEasterEgg] = useState(false);
  const logoTapCount = useRef(0);
  const logoTapTimer = useRef<number | undefined>(undefined);

  // Close drawer on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsDrawerOpen(false);
      }
    };
    if (isDrawerOpen) {
      window.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isDrawerOpen]);

  // Primary navigation (strictly 4 essentials)
  const primaryNavItems: NavItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'workout', label: 'Workout', icon: Dumbbell, hasBadge: hasActiveWorkout },
    { id: 'activity', label: 'Activity', icon: Footprints },
    { id: 'calendar', label: 'Calendar', icon: Calendar },
    { id: 'analytics', label: 'Analytics', icon: TrendingUp },
  ];

  // Drawer menu sections
  const drawerSections = [
    {
      title: 'Planning & Logs',
      items: [
        { id: 'schedule' as NavTab, label: 'Weekly Schedule', icon: Layers, desc: 'Split blueprint & workout templates' },
        { id: 'activity' as NavTab, label: 'Daily Activity', icon: Footprints, desc: 'Daily movement and GPS walks & runs' },
        { id: 'analytics' as NavTab, label: 'Analytics', icon: TrendingUp, desc: 'Training load and performance trends' },
        { id: 'history' as NavTab, label: 'Workout History', icon: History, desc: 'Complete session logs & set breakdowns' },
        { id: 'metrics' as NavTab, label: 'Body Metrics', icon: Scale, desc: 'Weight trend & body measurements' },
      ],
    },
    {
      title: 'Movement & Records',
      items: [
        { id: 'exercises' as NavTab, label: 'Exercise Library', icon: BookOpen, desc: 'Search and customize 40+ movements' },
        { id: 'prs' as NavTab, label: 'Personal Records', icon: Award, desc: 'Verified weights, reps & hold PRs' },
      ],
    },
    {
      title: 'Reports & Config',
      items: [
        { id: 'reports' as NavTab, label: 'PDF Reports', icon: FileText, desc: 'Vector multi-page AI analysis reports' },
        { id: 'settings' as NavTab, label: 'Settings', icon: Settings, desc: 'Units, timers, athlete profile & backup' },
      ],
    },
  ];

  const handleTabSelect = (tab: NavTab) => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate?.(10);
    }
    onSelectTab(tab);
    setIsDrawerOpen(false);
  };

  const handleBrandTap = () => {
    handleTabSelect('dashboard');
    logoTapCount.current += 1;
    window.clearTimeout(logoTapTimer.current);
    if (logoTapCount.current >= 5) {
      logoTapCount.current = 0;
      setEasterEgg(true);
      window.setTimeout(() => setEasterEgg(false), 2600);
      return;
    }
    logoTapTimer.current = window.setTimeout(() => { logoTapCount.current = 0; }, 1800);
  };

  const isWorkoutActiveMode = currentTab === 'workout' && hasActiveWorkout;

  return (
    <>
      {/* ======================================================== */}
      {/* TOP DESKTOP & TABLET HEADER */}
      {/* ======================================================== */}
      <header className="apex-navbar sticky top-0 z-40 w-full bg-black/90 backdrop-blur-md border-b border-neutral-900 select-none">
        <div className="apex-navbar-inner max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[68px] flex items-center justify-between gap-4">
          {/* Brand Mark or Back to Home in Active Session */}
          <div className="flex items-center gap-6">
            <button
              onClick={handleBrandTap}
              className="apex-brand flex items-center gap-2.5 text-left group cursor-pointer focus-visible:outline-none"
            >
              <BrandLogo
                variant="badge"
                size="sm"
                decorative
                className="apex-brand-mark transition-transform duration-200 group-hover:scale-[1.04]"
              />
              <div className="flex items-baseline gap-1.5">
                <span className="apex-brand-name font-semibold text-sm tracking-tight text-white group-hover:text-neutral-200 transition-colors">
                  ApexFit
                </span>
                <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-widest hidden sm:inline">
                  PRO
                </span>
              </div>
            </button>

            {/* Contextual Navigation: Simplified in active session, otherwise 4 primary links */}
            {!isWorkoutActiveMode ? (
              <nav className="primary-navigation hidden md:flex items-center gap-1">
                {primaryNavItems.map(item => {
                  const isActive = currentTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleTabSelect(item.id)}
                      className={`relative px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer flex items-center gap-1.5 ${
                        isActive
                          ? 'text-white bg-neutral-900 border border-neutral-800'
                          : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900/40'
                      }`}
                    >
                      <span>{item.label}</span>
                      {item.hasBadge && (
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      )}
                    </button>
                  );
                })}
              </nav>
            ) : (
              <div className="hidden sm:flex items-center gap-2 pl-4 border-l border-neutral-800">
                <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider bg-emerald-950/40 text-emerald-400 border border-emerald-900/40 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Live Workout Active
                </span>
              </div>
            )}
          </div>

          {/* Right Header Actions */}
          <div className="flex items-center gap-2.5">
            {/* Live Workout Active Pill (When NOT on workout screen) */}
            {hasActiveWorkout && currentTab !== 'workout' && (
              <button
                onClick={() => handleTabSelect('workout')}
                className="flex items-center gap-2 px-3 py-1 rounded-full bg-neutral-900 border border-neutral-700/80 hover:border-neutral-500 text-xs transition-colors cursor-pointer group"
                title="Return to Active Workout"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="font-mono text-xs font-semibold text-white tracking-wider">
                  {activeWorkoutSeconds !== null && activeWorkoutSeconds !== undefined
                    ? formatSecondsToTime(activeWorkoutSeconds)
                    : 'RESUME'}
                </span>
                <Play className="w-2.5 h-2.5 fill-current text-neutral-400 group-hover:text-white ml-0.5" />
              </button>
            )}

            {/* In active session on desktop: quick exit breadcrumb */}
            {isWorkoutActiveMode && (
              <button
                onClick={() => handleTabSelect('dashboard')}
                className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-neutral-400 hover:text-white hover:bg-neutral-900 transition-colors"
                title="Return to Dashboard (Workout continues in background)"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Dashboard</span>
              </button>
            )}

            {/* Menu / More Trigger (Opens Slide-over Drawer) */}
            <button
              onClick={() => setIsDrawerOpen(true)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#121215] hover:bg-[#18181c] border border-neutral-800 text-neutral-300 hover:text-white text-xs font-medium transition-colors cursor-pointer"
              aria-label="Open Navigation Menu"
            >
              <Menu className="w-4 h-4 text-neutral-400" />
              <span className="hidden sm:inline">Menu</span>
            </button>
          </div>
        </div>
      </header>

      {easterEgg && (
        <div className="apex-easter-egg" role="status" aria-live="polite">
          <Sparkles size={16} aria-hidden="true" />
          <span><strong>Beast mode.</strong> One more rep counts.</span>
        </div>
      )}

      {/* ======================================================== */}
      {/* MOBILE BOTTOM DOCK (Clean 5 anchors with safe-area insets) */}
      {/* ======================================================== */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-black/95 backdrop-blur-xl border-t border-neutral-900 px-2 pt-1.5 pb-[max(0.6rem,env(safe-area-inset-bottom))]"
      >
        <div className="flex items-center justify-around max-w-md mx-auto">
          {/* Dashboard */}
          <button
            onClick={() => handleTabSelect('dashboard')}
            className={`flex-1 min-h-[48px] flex flex-col items-center justify-center gap-1 py-1 px-1 rounded-xl text-[10px] font-mono transition-[color,background-color,transform] duration-150 active:scale-[0.97] cursor-pointer touch-manipulation ${
              currentTab === 'dashboard'
                ? 'text-white font-semibold bg-neutral-900/80 shadow-sm'
                : 'text-neutral-500 hover:text-neutral-300'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Home</span>
          </button>

          {/* Daily activity */}
          <button
            onClick={() => handleTabSelect('activity')}
            className={`flex-1 min-h-[48px] flex flex-col items-center justify-center gap-1 py-1 px-1 rounded-xl text-[10px] font-mono transition-[color,background-color,transform] duration-150 active:scale-[0.97] cursor-pointer touch-manipulation ${
              currentTab === 'activity'
                ? 'text-white font-semibold bg-neutral-900/80 shadow-sm'
                : 'text-neutral-500 hover:text-neutral-300'
            }`}
          >
            <Footprints className="w-4 h-4" />
            <span>Activity</span>
          </button>

          {/* Workout (Highlighted) */}
          <button
            onClick={() => handleTabSelect('workout')}
            className={`relative flex-1 min-h-[48px] flex flex-col items-center justify-center gap-1 py-1 px-1 rounded-xl text-[10px] font-mono transition-[color,background-color,transform] duration-150 active:scale-[0.97] cursor-pointer touch-manipulation ${
              currentTab === 'workout'
                ? 'text-white font-semibold bg-neutral-900/80 shadow-sm'
                : 'text-neutral-500 hover:text-neutral-300'
            }`}
          >
            <div className="relative">
              <Dumbbell className="w-4 h-4" />
              {hasActiveWorkout && (
                <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              )}
            </div>
            <span>Workout</span>
          </button>

          {/* Calendar */}
          <button
            onClick={() => handleTabSelect('calendar')}
            className={`flex-1 min-h-[48px] flex flex-col items-center justify-center gap-1 py-1 px-1 rounded-xl text-[10px] font-mono transition-[color,background-color,transform] duration-150 active:scale-[0.97] cursor-pointer touch-manipulation ${
              currentTab === 'calendar'
                ? 'text-white font-semibold bg-neutral-900/80 shadow-sm'
                : 'text-neutral-500 hover:text-neutral-300'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Calendar</span>
          </button>

          {/* Menu Drawer */}
          <button
            onClick={() => setIsDrawerOpen(true)}
            className="flex-1 min-h-[48px] flex flex-col items-center justify-center gap-1 py-1 px-1 rounded-xl text-[10px] font-mono text-neutral-500 hover:text-neutral-300 transition-[color,background-color,transform] duration-150 active:scale-[0.97] cursor-pointer touch-manipulation"
          >
            <Menu className="w-4 h-4" />
            <span>Menu</span>
          </button>
        </div>
      </nav>

      {/* ======================================================== */}
      {/* SLIDE-OVER NAVIGATION DRAWER (Desktop & Mobile) */}
      {/* ======================================================== */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden select-none">
          {/* Backdrop Blur */}
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity duration-200"
            onClick={() => setIsDrawerOpen(false)}
            aria-hidden="true"
          />

          {/* Slide-over Drawer Panel */}
          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
            <div className="w-screen max-w-sm sm:max-w-md bg-[#0c0c0e] border-l border-neutral-800 shadow-2xl flex flex-col justify-between overflow-y-auto drawer-enter">
              {/* Drawer Header */}
              <div className="p-5 border-b border-neutral-800/80 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <BrandLogo variant="badge" size="sm" decorative />
                  <span className="font-semibold text-sm tracking-tight text-white">
                    Navigation &amp; Utilities
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono text-neutral-500 hidden sm:inline">ESC</span>
                  <button
                    onClick={() => setIsDrawerOpen(false)}
                    className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800/80 transition-colors cursor-pointer"
                    aria-label="Close menu"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Active Session Status Card if running */}
              {hasActiveWorkout && (
                <div className="p-4 mx-5 mt-4 rounded-xl border border-emerald-900/40 bg-emerald-950/20 flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-semibold flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      Session In Progress
                    </div>
                    <div className="text-sm font-semibold text-white font-mono">
                      {activeWorkoutSeconds !== null && activeWorkoutSeconds !== undefined
                        ? formatSecondsToTime(activeWorkoutSeconds)
                        : 'Active'}
                    </div>
                  </div>
                  <button
                    onClick={() => handleTabSelect('workout')}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <span>Resume</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Categorized Drawer Menu Links */}
              <div className="p-5 space-y-6 flex-1">
                {drawerSections.map(section => (
                  <div key={section.title} className="space-y-1.5">
                    <div className="text-[10px] font-mono uppercase tracking-widest text-neutral-500 px-3 pb-1">
                      {section.title}
                    </div>
                    <div className="space-y-1">
                      {section.items.map(item => {
                        const Icon = item.icon;
                        const isActive = currentTab === item.id;
                        return (
                          <button
                            key={item.id}
                            onClick={() => handleTabSelect(item.id)}
                            className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left transition-colors cursor-pointer group ${
                              isActive
                                ? 'bg-neutral-900 border border-neutral-700 text-white font-semibold'
                                : 'hover:bg-neutral-900/60 text-neutral-300 hover:text-white border border-transparent'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div
                                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                                  isActive
                                    ? 'bg-white text-black'
                                    : 'bg-[#141417] text-neutral-400 group-hover:text-white group-hover:bg-neutral-800'
                                }`}
                              >
                                <Icon className="w-4 h-4" />
                              </div>
                              <div>
                                <div className="text-xs font-medium text-white">{item.label}</div>
                                <div className="text-[11px] text-neutral-500 font-normal leading-tight">
                                  {item.desc}
                                </div>
                              </div>
                            </div>
                            <ChevronRight className="w-3.5 h-3.5 text-neutral-600 group-hover:text-neutral-400 transition-colors" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {/* Drawer Footer */}
              <div className="p-5 border-t border-neutral-800/80 bg-[#09090b] flex items-center justify-between text-xs text-neutral-500 font-mono">
                <span className="flex items-center gap-2">
                  <BrandLogo variant="mark" size="xs" decorative />
                  <span>ApexFit Pro v2.0</span>
                </span>
                <span>Press ESC to exit</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
