import React from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { KineticFrame, KineticTile } from '../../components/kinetic';
import { useKineticRouter } from '../../router/KineticRouter';
import { useKineticStore } from '../../store';

const POLICY_SECTIONS = [
  {
    eyebrow: '01 // LOCAL-FIRST STORAGE',
    title: 'Browser & Device Storage',
    body: 'Kinetic stores your workouts, training templates, athlete calibration metrics, and calendar history locally on your device using browser storage (Personal records and the Guest Demo sandbox are kept in separate storage spaces). Your records remain on your device unless you choose to export a backup or enable an optional sync account.',
  },
  {
    eyebrow: '02 // OPTIONAL ACCOUNT & CLOUD SYNC',
    title: 'Account & Synchronization Data',
    body: 'When optional cloud synchronization is enabled, Kinetic processes your account credentials and training/activity snapshots over encrypted transport solely to authenticate your session and sync your history across your own devices. Kinetic does not monetize your training logs.',
  },
  {
    eyebrow: '03 // HEALTH CONNECT & STEP SENSORS',
    title: 'Steps & Biometric Activity Data',
    body: 'On supported Android builds, Kinetic requests read access through Health Connect or device step sensors solely to display verified daily step counts, active movement minutes, and combined daily calorie expenditure inside your Activity and Analytics views. Health data is never sold, shared with data brokers, or used for third-party advertising.',
  },
  {
    eyebrow: '04 // LOCATION & GPS ROUTES',
    title: 'Outdoor Route Telemetry',
    body: 'Foreground location access (and optional background tracking only while you have an active outdoor session running) is used exclusively to calculate distance, pace, and route paths on your Activity map. Kinetic never collects location data passively in the background when no route session is active.',
  },
  {
    eyebrow: '05 // YOUR CONTROLS & DELETION',
    title: 'Export, Reset & Deletion Rights',
    body: 'You maintain full ownership of your data. You can export complete CSV or JSON backups from Reports & Export at any time, clear local workspace records from Profile & Settings, or permanently delete your account and synchronized cloud records once cloud sync is enabled.',
  },
  {
    eyebrow: '06 // OPERATOR & CONTACT NOTICE',
    title: 'Contact Information',
    body: 'Published operator contact details and a dedicated privacy support address will be listed on this page prior to public app store distribution.',
  },
] as const;

export const PrivacyPolicyPage: React.FC = () => {
  const { navigate } = useKineticRouter();
  const { hasExistingPersonalProfile } = useKineticStore();

  const handleBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      window.history.back();
      return;
    }
    navigate(hasExistingPersonalProfile() ? '/app/profile' : '/');
  };

  return (
    <KineticFrame ambientWave>
      <header
        className="sticky top-0 z-[var(--k-z-nav)] w-full backdrop-blur-md pt-[env(safe-area-inset-top)]"
        style={{
          background:
            'linear-gradient(180deg, rgba(6,6,8,0.92) 0%, rgba(9,9,11,0.80) 70%, rgba(6,6,8,0.68) 100%)',
        }}
      >
        <div className="mx-auto max-w-4xl h-[var(--nav-mobile-h)] px-4 min-[390px]:px-5 sm:px-8 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleBack}
            className="kinetic-pill-smoked inline-flex items-center gap-2 rounded-full px-4 py-2 text-[12.5px] text-[#f2f1ed] hover:text-white min-h-[44px]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>

          <span className="text-[13px] font-medium uppercase tracking-[var(--k-track-brand)] text-[#f2f1ed]">
            KINETIC
          </span>
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 inset-x-0 h-px"
          style={{
            background:
              'linear-gradient(90deg, rgba(248,246,240,0.06) 0%, rgba(248,246,240,0.18) 50%, rgba(248,246,240,0.06) 100%)',
          }}
        />
      </header>

      <main className="relative z-[var(--k-z-content)] flex-1 w-full mx-auto max-w-4xl px-5 sm:px-8 py-8 sm:py-12 pb-[calc(2rem+env(safe-area-inset-bottom))]">
        <div className="mb-6 space-y-2.5">
          <div className="flex items-center gap-3">
            <span className="text-[10.5px] uppercase tracking-[var(--k-track-eyebrow)] text-[var(--text-muted)]">
              LEGAL // PRIVACY POLICY
            </span>
            <span className="h-px w-16 bg-white/25" aria-hidden="true" />
          </div>
          <h1 className="text-[2rem] sm:text-[2.75rem] font-light tracking-[var(--k-track-tight)] text-[#f5f4f0] leading-tight">
            Privacy Policy.
          </h1>
          <p className="text-[14px] font-light text-[var(--k-silver-500)] max-w-[58ch] leading-relaxed">
            Clear, honest stewardship for your workouts, biometrics, steps, and outdoor route telemetry.
          </p>
        </div>

        <KineticTile
          tileId="legal.privacy-document"
          slotRole="primary"
          surface="obsidian"
          elevation="front"
          rim="bright"
          specularBloom
          contentClassName="p-5 sm:p-8 space-y-6"
        >
          <div className="flex items-center gap-2.5 pb-4 border-b border-white/[0.08] text-[12px] text-[var(--text-secondary)]">
            <ShieldCheck className="w-4 h-4 text-[var(--signal-active)] shrink-0" />
            <span>Zero third-party ad trackers · No health data resale · Full export control</span>
          </div>

          <div className="space-y-6">
            {POLICY_SECTIONS.map((section) => (
              <section key={section.eyebrow} className="space-y-1.5">
                <span className="block text-[10px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
                  {section.eyebrow}
                </span>
                <h2 className="text-[1.15rem] sm:text-[1.25rem] font-normal text-[#f5f4f0]">
                  {section.title}
                </h2>
                <p className="text-[13.5px] sm:text-[14px] font-light text-[#cfceca] leading-relaxed">
                  {section.body}
                </p>
              </section>
            ))}
          </div>
        </KineticTile>
      </main>
    </KineticFrame>
  );
};
