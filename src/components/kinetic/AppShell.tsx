import React from 'react';
import { KineticFrame } from './KineticFrame';
import { KineticSlab } from './KineticSlab';
import { KineticNavBar } from './KineticNavBar';
import { FeatureStrip } from './FeatureStrip';

export interface AppShellProps {
  ambientWave?: boolean;
  children: React.ReactNode;
}

/**
 * Authenticated KINETIC Workspace Shell:
 * Establishes studio ground, shared ambient wave atmosphere across all
 * workspace routes, left architectural slab anchor, 3-compartment top navbar,
 * mobile bottom nav, and shared 4-pillar bottom strip.
 */
export const AppShell: React.FC<AppShellProps> = ({ ambientWave = true, children }) => {
  return (
    <KineticFrame ambientWave={ambientWave}>
      <KineticSlab slabId="workspace.left-bleed" variant="left-bleed" />
      <KineticNavBar mode="workspace" />

      <main
        data-shell="workspace"
        className="relative z-[var(--k-z-content)] flex-1 w-full pt-[calc(var(--nav-mobile-h)+env(safe-area-inset-top))] md:pt-0 pb-[calc(var(--bottom-nav-h)+2rem+env(safe-area-inset-bottom))] md:pb-4"
      >
        {children}
      </main>

      <FeatureStrip variant="workspace" />
    </KineticFrame>
  );
};
