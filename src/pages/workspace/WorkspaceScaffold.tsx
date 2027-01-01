import React from 'react';
import { KineticTile, SectionStage } from '../../components/kinetic';
import { ArrowUpRightThin } from '../../components/FeatureIcons';
import { useKineticRouter } from '../../router/KineticRouter';
import { KINETIC_ROUTES, KineticRoutePath } from '../../tokens/routes';

interface SlotBlueprint {
  tileId: string;
  slotRole: 'primary' | 'secondary' | 'metric' | 'sequence' | 'anatomy' | 'recent' | 'panel';
  eyebrow: string;
  title: string;
  summary: string;
  colSpan: string;
  surface?: 'graphite' | 'obsidian' | 'elevated' | 'inset';
  specularBloom?: boolean;
  diagonalFacet?: boolean;
  targetPath?: KineticRoutePath;
  targetLabel?: string;
}

const ROUTE_SLOT_BLUEPRINTS: Record<Exclude<KineticRoutePath, '/'>, SlotBlueprint[]> = {
  '/app/dashboard': [
    {
      tileId: 'dashboard.readiness',
      slotRole: 'primary',
      eyebrow: 'TODAY',
      title: 'Scheduled Session Slot',
      summary: 'Connects to Workout & Calendar engines in Milestones 2–3.',
      colSpan: 'lg:col-span-6',
      surface: 'elevated',
      specularBloom: true,
      diagonalFacet: true,
      targetPath: '/app/workout',
      targetLabel: 'Open Training Room',
    },
    {
      tileId: 'dashboard.volume-snapshot',
      slotRole: 'metric',
      eyebrow: 'LOAD TELEMETRY',
      title: 'Weekly Load & Adherence',
      summary: 'Domain selectors for 7-day volume, streak cadence, and planned adherence.',
      colSpan: 'lg:col-span-3',
      surface: 'graphite',
      targetPath: '/app/analytics',
      targetLabel: 'View Progress',
    },
    {
      tileId: 'dashboard.anatomy-preview',
      slotRole: 'anatomy',
      eyebrow: 'RECOVERY MAP',
      title: 'Muscular Readiness',
      summary: 'Reusable anatomical focus preview linking training recency to muscle groups.',
      colSpan: 'lg:col-span-3',
      surface: 'obsidian',
      targetPath: '/app/exercises',
      targetLabel: 'Inspect Anatomy',
    },
    {
      tileId: 'dashboard.recent-log',
      slotRole: 'recent',
      eyebrow: 'RECENT LOG',
      title: 'Session Stream',
      summary: 'Chronological session cards wired to persistent storage in Milestone 2.',
      colSpan: 'lg:col-span-12',
      surface: 'graphite',
      targetPath: '/app/calendar',
      targetLabel: 'Open Calendar',
    },
  ],
  '/app/workout': [
    {
      tileId: 'workout.session-hero',
      slotRole: 'primary',
      eyebrow: "TODAY'S SESSION",
      title: 'Primary Session Tile',
      summary: 'Reserved asymmetric anchor matching the Training Room specification: split focus, exercise count, muscle targets, duration, and launch CTA.',
      colSpan: 'lg:col-span-5 lg:row-span-2',
      surface: 'elevated',
      specularBloom: true,
      diagonalFacet: true,
      targetPath: '/app/workout/active',
      targetLabel: 'Begin workout',
    },
    {
      tileId: 'workout.volume-panel',
      slotRole: 'metric',
      eyebrow: 'TRAINING VOLUME',
      title: 'Weekly Load Bars',
      summary: '7-day vertical volume bar tile prepared for Milestone 4 progression metrics.',
      colSpan: 'lg:col-span-4',
      surface: 'graphite',
      targetPath: '/app/analytics',
      targetLabel: 'Analytics',
    },
    {
      tileId: 'workout.muscle-focus',
      slotRole: 'anatomy',
      eyebrow: 'MUSCLE FOCUS',
      title: 'Anatomy Target Stage',
      summary: 'Reserved front/back torso musculature panel for active template preview.',
      colSpan: 'lg:col-span-3',
      surface: 'obsidian',
      targetPath: '/app/exercises',
      targetLabel: 'Open Anatomy',
    },
    {
      tileId: 'workout.exercise-sequence',
      slotRole: 'sequence',
      eyebrow: 'EXERCISE SEQUENCE',
      title: 'Ordered Movement Queue',
      summary: 'Indexed exercise prescription rows with set/rep targets ready for Milestone 4.',
      colSpan: 'lg:col-span-4',
      surface: 'graphite',
      targetPath: '/app/workout/active',
      targetLabel: 'View Sequence',
    },
    {
      tileId: 'workout.recent-session',
      slotRole: 'recent',
      eyebrow: 'RECENT SESSION',
      title: 'Last Completed Session',
      summary: 'Duration, tonnage and recovery reference card.',
      colSpan: 'lg:col-span-3',
      surface: 'graphite',
      targetPath: '/app/reports',
      targetLabel: 'Session Archive',
    },
  ],
  '/app/activity': [
    {
      tileId: 'activity.steps-hero',
      slotRole: 'primary',
      eyebrow: 'DAILY STEPS',
      title: 'Steps & Route Telemetry',
      summary: 'Activity, steps, distance and GPS route readiness.',
      colSpan: 'lg:col-span-12',
      surface: 'obsidian',
    },
  ],
  '/app/workout/active': [
    {
      tileId: 'active.clock-stage',
      slotRole: 'primary',
      eyebrow: 'LIVE CLOCK',
      title: 'Isolated Session & Rest Timers',
      summary: 'Dedicated leaf timer boundary so second-by-second ticks never re-render outer tiles.',
      colSpan: 'lg:col-span-4',
      surface: 'elevated',
      specularBloom: true,
    },
    {
      tileId: 'active.set-logger',
      slotRole: 'sequence',
      eyebrow: 'EXECUTION',
      title: 'Set, Weight & Rep Matrix',
      summary: 'Touch-calibrated logging grid and overload prompts queued for Milestone 4.',
      colSpan: 'lg:col-span-5',
      surface: 'graphite',
    },
    {
      tileId: 'active.anatomy-live',
      slotRole: 'anatomy',
      eyebrow: 'LIVE ACTIVATION',
      title: 'Session Muscle Diagnostics',
      summary: 'Transitions smoothly into the Finish Workout report upon session completion.',
      colSpan: 'lg:col-span-3',
      surface: 'obsidian',
    },
  ],
  '/app/calendar': [
    {
      tileId: 'calendar.matrix',
      slotRole: 'primary',
      eyebrow: 'MONTHLY MATRIX',
      title: 'Training Cadence Grid',
      summary: 'Monochrome semantic status cells (completed, missed, rest, recovery, planned) queued for Milestone 6.',
      colSpan: 'lg:col-span-8',
      surface: 'graphite',
      specularBloom: true,
    },
    {
      tileId: 'calendar.day-inspector',
      slotRole: 'secondary',
      eyebrow: 'DAY INSPECTOR',
      title: 'Selected Day Actions',
      summary: 'Log missed reason, recovery day, or launch planned workout.',
      colSpan: 'lg:col-span-4',
      surface: 'obsidian',
    },
  ],
  '/app/analytics': [
    {
      tileId: 'analytics.volume-curve',
      slotRole: 'primary',
      eyebrow: 'PROGRESSION',
      title: 'Load & Strength Trajectory',
      summary: 'Weekly volume trends, estimated 1RM trajectories and personal records.',
      colSpan: 'lg:col-span-7',
      surface: 'elevated',
      specularBloom: true,
    },
    {
      tileId: 'analytics.pr-ledger',
      slotRole: 'secondary',
      eyebrow: 'RECORDS',
      title: 'Personal Records & Body Metrics',
      summary: 'Unified records table and bodyweight/measurement progression.',
      colSpan: 'lg:col-span-5',
      surface: 'graphite',
    },
  ],
  '/app/exercises': [
    {
      tileId: 'exercises.anatomy-stage',
      slotRole: 'anatomy',
      eyebrow: 'ANATOMY STAGE',
      title: 'Interactive Body Map',
      summary: 'Front/back anatomical muscle filter driving the exercise library.',
      colSpan: 'lg:col-span-5',
      surface: 'obsidian',
      specularBloom: true,
    },
    {
      tileId: 'exercises.catalog',
      slotRole: 'primary',
      eyebrow: 'MOVEMENT INDEX',
      title: 'Exercise Catalog & Mechanics',
      summary: 'Consistent monochrome movement glyphs, primary/secondary targeting, and custom builder.',
      colSpan: 'lg:col-span-7',
      surface: 'graphite',
    },
  ],
  '/app/reports': [
    {
      tileId: 'reports.pdf-export',
      slotRole: 'primary',
      eyebrow: 'DOCUMENTATION',
      title: 'Performance PDF & JSON Backup',
      summary: 'Lazy-loaded PDF report synthesis and portable full-state export/import.',
      colSpan: 'lg:col-span-6',
      surface: 'graphite',
      specularBloom: true,
    },
    {
      tileId: 'reports.utilities',
      slotRole: 'secondary',
      eyebrow: 'UTILITIES',
      title: '1RM, Plate & Warm-up Calculators',
      summary: 'Precision gym math utilities sharing KINETIC tabular typography.',
      colSpan: 'lg:col-span-6',
      surface: 'obsidian',
    },
  ],
  '/app/profile': [
    {
      tileId: 'profile.athlete-identity',
      slotRole: 'primary',
      eyebrow: 'CALIBRATION',
      title: 'Athlete Profile & Preferences',
      summary: 'Units (kg/lb), weekly target, rest defaults, audio cues, and reduced motion.',
      colSpan: 'lg:col-span-7',
      surface: 'graphite',
      specularBloom: true,
    },
    {
      tileId: 'profile.storage-control',
      slotRole: 'secondary',
      eyebrow: 'DATA STEWARDSHIP',
      title: 'Local Persistence & Session',
      summary: 'Demo seed controls, storage diagnostics, and workspace session management.',
      colSpan: 'lg:col-span-5',
      surface: 'obsidian',
    },
  ],
  '/app/exercise-library': [
    {
      tileId: 'library.catalog',
      slotRole: 'primary',
      eyebrow: 'MOVEMENT INDEX',
      title: 'Exercise Catalog',
      summary: 'Searchable movements connected to workout preparation.',
      colSpan: 'lg:col-span-12',
      surface: 'graphite',
    },
  ],
  '/privacy': [
    {
      tileId: 'legal.privacy',
      slotRole: 'primary',
      eyebrow: 'PRIVACY',
      title: 'Privacy Policy',
      summary: 'Data stewardship and permissions transparency.',
      colSpan: 'lg:col-span-12',
      surface: 'obsidian',
    },
  ],
};

export interface WorkspaceRouteViewProps {
  route: Exclude<KineticRoutePath, '/'>;
}

/**
 * Milestone-1 architectural route foundation.
 * Establishes deterministic SectionStage boundaries and stable KineticTile IDs
 * without prematurely implementing full domain workflows.
 */
export const WorkspaceRouteView: React.FC<WorkspaceRouteViewProps> = ({ route }) => {
  const { navigate } = useKineticRouter();
  const meta = KINETIC_ROUTES[route];
  const blueprints = ROUTE_SLOT_BLUEPRINTS[route];

  return (
    <SectionStage
      stageId={meta.stageId}
      eyebrow={meta.eyebrow}
      title={meta.title}
      subtitle={meta.subtitle}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-5 auto-rows-[minmax(156px,auto)]">
        {blueprints.map((slot, index) => (
          <KineticTile
            key={slot.tileId}
            tileId={slot.tileId}
            layoutId={`spatial-${slot.tileId}`}
            slotRole={slot.slotRole}
            surface={slot.surface ?? 'graphite'}
            elevation={slot.slotRole === 'primary' ? 'front' : 'workspace'}
            rim={slot.slotRole === 'primary' ? 'bright' : 'default'}
            specularBloom={slot.specularBloom}
            diagonalFacet={slot.diagonalFacet}
            entranceIndex={index}
            className={slot.colSpan}
            contentClassName="p-5 sm:p-6 md:p-7 flex flex-col justify-between gap-6"
          >
            <div>
              <div className="flex items-center justify-between gap-3 mb-3">
                <span className="text-[10.5px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
                  {slot.eyebrow}
                </span>
                <span className="text-[10.5px] font-mono text-[var(--text-subtle)]">
                  {slot.tileId}
                </span>
              </div>

              <h2 className="text-[1.35rem] sm:text-[1.55rem] font-normal tracking-[-0.015em] text-[var(--text-primary)] leading-tight">
                {slot.title}
              </h2>

              <p className="mt-2 text-[13.5px] sm:text-[14px] font-light leading-relaxed text-[var(--k-silver-500)] max-w-[46ch]">
                {slot.summary}
              </p>
            </div>

            {slot.targetPath && slot.targetLabel && (
              <div>
                <button
                  type="button"
                  onClick={() => navigate(slot.targetPath!)}
                  className="kinetic-cta-ghost inline-flex items-center gap-2.5 rounded-full border border-[var(--cta-ghost-border)] bg-[var(--cta-ghost-bg)] px-4 py-2 text-[13px] font-normal text-[var(--cta-ghost-fg)] min-h-[40px]"
                >
                  <span>{slot.targetLabel}</span>
                  <ArrowUpRightThin className="kinetic-arrow w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </KineticTile>
        ))}
      </div>
    </SectionStage>
  );
};
