import React, { useState } from 'react';
import { Info, Loader2 } from 'lucide-react';
import { ArrowUpRightThin } from '../../components/FeatureIcons';
import type { AuthResult } from '../../services/auth/authTypes';

export const GoogleMarkIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      fill="currentColor"
      d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.8-5.4 3.8-3.3 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"
    />
  </svg>
);

export interface GoogleAuthenticationProps {
  onConfirmGooglePrototype: (data: { displayName: string; email: string; needsOnboarding: boolean }) => void;
  onCloudGoogleSignIn?: () => Promise<AuthResult>;
  cloudAuthEnabled?: boolean;
  hasExistingProfile: boolean;
  onBack: () => void;
}

export const GoogleAuthentication: React.FC<GoogleAuthenticationProps> = ({
  onConfirmGooglePrototype,
  onCloudGoogleSignIn,
  cloudAuthEnabled = false,
  hasExistingProfile,
  onBack,
}) => {
  const [displayName, setDisplayName] = useState('Jordan Vance');
  const [email, setEmail] = useState('jordan.vance@gmail.com');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCloudGoogle = async () => {
    if (!onCloudGoogleSignIn) return;
    setError(null);
    setLoading(true);
    const res = await onCloudGoogleSignIn();
    setLoading(false);
    if (!res.ok) {
      setError(res.error || 'Google sign-in is unavailable right now.');
    }
  };

  const handleContinuePrototype = (e: React.FormEvent) => {
    e.preventDefault();
    if (displayName.trim().length < 2) {
      setError('Enter a display name.');
      return;
    }
    if (!email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    onConfirmGooglePrototype({
      displayName: displayName.trim(),
      email: email.trim().toLowerCase(),
      needsOnboarding: !hasExistingProfile,
    });
  };

  if (cloudAuthEnabled && onCloudGoogleSignIn) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <GoogleMarkIcon className="w-5 h-5 text-[#f2f1ed]" />
            <span className="text-[14px] font-medium text-[#f2f1ed]">Continue with Google</span>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="text-[12px] text-[var(--text-muted)] hover:text-white transition-colors min-h-[40px]"
          >
            Back
          </button>
        </div>

        <div className="rounded-[10px] border border-white/15 bg-white/[0.03] px-3.5 py-2.5 flex items-start gap-2.5">
          <Info className="w-4 h-4 text-[var(--text-secondary)] shrink-0 mt-0.5" />
          <p className="text-[12px] font-light text-[var(--text-secondary)] leading-relaxed">
            You will be redirected to Google to sign in securely. Returning athletes resume their cloud-synced workspace automatically.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-[10px] border border-white/25 bg-white/[0.06] px-3.5 py-2.5 text-[12.5px] text-[#f2f1ed]"
          >
            {error}
          </div>
        )}

        <button
          type="button"
          disabled={loading}
          onClick={() => void handleCloudGoogle()}
          className="kinetic-cta-solid w-full inline-flex items-center justify-center gap-2.5 rounded-full bg-[#eae8e1] px-5 py-3 text-[13.5px] font-medium text-[#0a0a09] min-h-[48px] disabled:opacity-60"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin text-[#0a0a09]" />
          ) : (
            <GoogleMarkIcon className="w-4 h-4 text-[#0a0a09]" />
          )}
          <span>{loading ? 'Redirecting to Google…' : 'Continue with Google'}</span>
          {!loading && <ArrowUpRightThin className="kinetic-arrow w-3.5 h-3.5 text-[#0a0a09]" />}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleContinuePrototype} className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <GoogleMarkIcon className="w-5 h-5 text-[#f2f1ed]" />
          <span className="text-[14px] font-medium text-[#f2f1ed]">Google Sign-In Prototype</span>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="text-[12px] text-[var(--text-muted)] hover:text-white transition-colors"
        >
          Back
        </button>
      </div>

      <div className="rounded-[10px] border border-white/15 bg-white/[0.03] px-3.5 py-2.5 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-[var(--text-secondary)] shrink-0 mt-0.5" />
        <p className="text-[12px] font-light text-[var(--text-secondary)] leading-relaxed">
          Local prototype flow. Cloud auth is not configured in this environment; this initializes a local KINETIC athlete profile tied to your device storage.
        </p>
      </div>

      <div>
        <label htmlFor="g-name" className="block text-[11px] uppercase tracking-[0.18em] text-[var(--text-muted)] mb-1.5">
          Account Display Name
        </label>
        <input
          id="g-name"
          type="text"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          className="w-full rounded-[10px] bg-[#0b0b0a] border border-white/15 px-3.5 py-2.5 text-[14px] text-[#f2f1ed] focus:border-white/50 focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="g-email" className="block text-[11px] uppercase tracking-[0.18em] text-[var(--text-muted)] mb-1.5">
          Google Account Email
        </label>
        <input
          id="g-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-[10px] bg-[#0b0b0a] border border-white/15 px-3.5 py-2.5 text-[14px] text-[#f2f1ed] focus:border-white/50 focus:outline-none"
        />
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-[10px] border border-white/25 bg-white/[0.06] px-3.5 py-2 text-[12.5px] text-[#f2f1ed]"
        >
          {error}
        </div>
      )}

      <div className="flex justify-end pt-1">
        <button
          type="submit"
          className="kinetic-cta-solid inline-flex items-center gap-2 rounded-full bg-[#eae8e1] px-5 py-2.5 text-[13.5px] font-medium text-[#0a0a09] min-h-[42px]"
        >
          <span>{hasExistingProfile ? 'Enter Dashboard' : 'Continue to calibration'}</span>
          <ArrowUpRightThin className="kinetic-arrow w-3.5 h-3.5 text-[#0a0a09]" />
        </button>
      </div>
    </form>
  );
};
