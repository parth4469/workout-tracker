export type KineticRoutePath =
  | '/'
  | '/app/dashboard'
  | '/app/workout'
  | '/app/workout/active'
  | '/app/activity'
  | '/app/calendar'
  | '/app/analytics'
  | '/app/exercises'
  | '/app/exercise-library'
  | '/app/reports'
  | '/app/profile'
  | '/privacy';

export interface RouteMeta {
  path: KineticRoutePath;
  label: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  stageId: string;
  mode: 'persuade' | 'operate';
}

export const KINETIC_ROUTES: Record<KineticRoutePath, RouteMeta> = {
  '/': {
    path: '/',
    label: 'Home',
    eyebrow: 'Performance Fitness Platform',
    title: 'Strength in Motion',
    subtitle: 'Adaptive training, real-time guidance and measurable progress — built for your next level.',
    stageId: 'stage.landing',
    mode: 'persuade',
  },
  '/app/dashboard': {
    path: '/app/dashboard',
    label: 'Dashboard',
    eyebrow: 'COMMAND / OVERVIEW 01',
    title: 'Performance Desk.',
    subtitle: 'Readiness telemetry, scheduled training and weekly load balance.',
    stageId: 'stage.dashboard',
    mode: 'operate',
  },
  '/app/workout': {
    path: '/app/workout',
    label: 'Workout',
    eyebrow: 'TRAINING / WORKSPACE 01',
    title: 'The Training Room.',
    subtitle: 'Consistency creates strength. Every repetition counts.',
    stageId: 'stage.workout',
    mode: 'operate',
  },
  '/app/workout/active': {
    path: '/app/workout/active',
    label: 'Active Session',
    eyebrow: 'TRAINING / LIVE EXECUTION',
    title: 'Active Session.',
    subtitle: 'Precision set logging, rest pacing and live muscular telemetry.',
    stageId: 'stage.workout.active',
    mode: 'operate',
  },
  '/app/activity': {
    path: '/app/activity',
    label: 'Activity',
    eyebrow: 'TELEMETRY / ACTIVITY 02',
    title: 'Daily Activity.',
    subtitle: 'Steps, distance, route readiness and biometric daily burn.',
    stageId: 'stage.activity',
    mode: 'operate',
  },
  '/app/calendar': {
    path: '/app/calendar',
    label: 'Calendar',
    eyebrow: 'SCHEDULE / PLANNER 03',
    title: 'Training Cadence.',
    subtitle: 'Monthly adherence, planned splits and recovery discipline.',
    stageId: 'stage.calendar',
    mode: 'operate',
  },
  '/app/analytics': {
    path: '/app/analytics',
    label: 'Progress',
    eyebrow: 'TELEMETRY / ANALYTICS 04',
    title: 'Measured Progress.',
    subtitle: 'Training volume curves, overload signals and personal records.',
    stageId: 'stage.analytics',
    mode: 'operate',
  },
  '/app/exercises': {
    path: '/app/exercises',
    label: 'Anatomy & Library',
    eyebrow: 'BIOMECHANICS / INDEX 05',
    title: 'Movement & Anatomy.',
    subtitle: 'Curated movement catalog paired with primary muscle targeting.',
    stageId: 'stage.exercises',
    mode: 'operate',
  },
  '/app/exercise-library': {
    path: '/app/exercise-library',
    label: 'Exercise Library',
    eyebrow: 'MOVEMENT / CATALOG 08',
    title: 'Exercise Library.',
    subtitle: 'Explore canonical movements, inspect performance and prepare your next session.',
    stageId: 'stage.exercise-library',
    mode: 'operate',
  },
  '/app/reports': {
    path: '/app/reports',
    label: 'Reports',
    eyebrow: 'ARCHIVE / EXPORTS 06',
    title: 'Session Reports.',
    subtitle: 'Exportable training logs, PDF summaries and performance utilities.',
    stageId: 'stage.reports',
    mode: 'operate',
  },
  '/app/profile': {
    path: '/app/profile',
    label: 'Profile',
    eyebrow: 'SYSTEM / ATHLETE 07',
    title: 'Athlete Profile.',
    subtitle: 'Calibration preferences, units, goals and local data stewardship.',
    stageId: 'stage.profile',
    mode: 'operate',
  },
  '/privacy': {
    path: '/privacy',
    label: 'Privacy Policy',
    eyebrow: 'LEGAL / PRIVACY',
    title: 'Privacy Policy.',
    subtitle: 'How Kinetic stores, protects and handles your training and activity data.',
    stageId: 'stage.privacy',
    mode: 'operate',
  },
};

export interface NavItemConfig {
  path: KineticRoutePath;
  label: string;
  shortLabel: string;
  matchPaths?: KineticRoutePath[];
}

/** Primary desktop workspace links aligned to the KINETIC 5-slot center compartment */
export const WORKSPACE_PRIMARY_NAV: NavItemConfig[] = [
  { path: '/app/dashboard', label: 'Dashboard', shortLabel: 'Home' },
  {
    path: '/app/workout',
    label: 'Workout',
    shortLabel: 'Workout',
    matchPaths: ['/app/workout', '/app/workout/active'],
  },
  { path: '/app/analytics', label: 'Progress', shortLabel: 'Progress' },
  { path: '/app/calendar', label: 'Calendar', shortLabel: 'Calendar' },
  { path: '/app/exercises', label: 'Anatomy', shortLabel: 'Anatomy' },
];

/** Primary mobile bottom bar slots (4 direct tabs + 5th More slot) */
export const MOBILE_PRIMARY_NAV: NavItemConfig[] = [
  { path: '/app/dashboard', label: 'Dashboard', shortLabel: 'Home' },
  {
    path: '/app/workout',
    label: 'Workout',
    shortLabel: 'Workout',
    matchPaths: ['/app/workout', '/app/workout/active'],
  },
  { path: '/app/activity', label: 'Activity', shortLabel: 'Activity' },
  { path: '/app/calendar', label: 'Calendar', shortLabel: 'Calendar' },
];

/** Secondary utility links accessible via Workspace header menu & mobile More drawer */
export const WORKSPACE_UTILITY_NAV: NavItemConfig[] = [
  { path: '/app/analytics', label: 'Progress', shortLabel: 'Progress' },
  { path: '/app/exercises', label: 'Anatomy', shortLabel: 'Anatomy' },
  { path: '/app/exercise-library', label: 'Exercise Library', shortLabel: 'Library' },
  { path: '/app/workout/active', label: 'Active Session', shortLabel: 'Active' },
  { path: '/app/reports', label: 'Reports & Export', shortLabel: 'Reports' },
  { path: '/app/profile', label: 'Profile & Settings', shortLabel: 'Profile' },
  { path: '/privacy', label: 'Privacy Policy', shortLabel: 'Privacy' },
];
