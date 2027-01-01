import React, { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, Loader2, Mail } from 'lucide-react';
import { ArrowUpRightThin } from '../../components/FeatureIcons';
import type { AuthResult } from '../../services/auth/authTypes';

export interface EmailAuthenticationProps {
  initialTab: 'login' | 'register';
  existingEmail?: string;
  cloudAuthEnabled?: boolean;
  onLoginSuccess: () => void;
  onSubmitLogin: (email: string, password: string) => { ok: boolean; error?: string };
  onCloudSignIn?: (email: string, password: string) => Promise<AuthResult>;
  onSendPasswordReset?: (email: string) => Promise<{ ok: boolean; error?: string }>;
  onProceedToOnboarding: (data: { name: string; email: string; password: string }) => void;
  onSwitchToGoogle: () => void;
  onBack: () => void;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const EmailAuthentication: React.FC<EmailAuthenticationProps> = ({
  initialTab,
  existingEmail,
  cloudAuthEnabled = false,
  onLoginSuccess,
  onSubmitLogin,
  onCloudSignIn,
  onSendPasswordReset,
  onProceedToOnboarding,
  onSwitchToGoogle,
  onBack,
}) => {
  const [tab, setTab] = useState<'login' | 'register' | 'forgot'>(initialTab);
  const [name, setName] = useState('');
  const [email, setEmail] = useState(existingEmail || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!EMAIL_RE.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }

    if (tab === 'forgot') {
      if (!cloudAuthEnabled || !onSendPasswordReset) {
        setError('Password recovery requires cloud authentication to be configured.');
        return;
      }
      setSubmitting(true);
      const res = await onSendPasswordReset(email.trim().toLowerCase());
      setSubmitting(false);
      if (!res.ok) {
        setError(res.error || 'Unable to send password reset link.');
        return;
      }
      setNotice('Reset link sent. Check your email inbox to choose a new password.');
      return;
    }

    if (tab === 'login') {
      if (password.length < 4) {
        setError('Enter your password (at least 4 characters).');
        return;
      }

      if (cloudAuthEnabled && onCloudSignIn) {
        setSubmitting(true);
        const res = await onCloudSignIn(email, password);
        setSubmitting(false);
        if (!res.ok) {
          setError(res.error || 'Unable to sign in with those credentials.');
          return;
        }
        onLoginSuccess();
        return;
      }

      const res = onSubmitLogin(email, password);
      if (!res.ok) {
        setError(res.error || 'Unable to sign in with those local credentials.');
        return;
      }
      onLoginSuccess();
      return;
    }

    if (name.trim().length < 2) {
      setError('Enter your full name (at least 2 characters).');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    onProceedToOnboarding({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        {tab === 'forgot' ? (
          <span className="text-[11px] uppercase tracking-[0.2em] text-[var(--text-secondary)]">
            Password Recovery
          </span>
        ) : (
          <div className="inline-flex rounded-full bg-white/[0.04] p-1 border border-white/10">
            <button
              type="button"
              onClick={() => {
                setTab('register');
                setError(null);
                setNotice(null);
              }}
              className={`px-3.5 py-1.5 rounded-full text-[12px] font-medium transition-colors ${
                tab === 'register'
                  ? 'bg-[#eae8e1] text-[#0a0a09]'
                  : 'text-[var(--text-muted)] hover:text-white'
              }`}
            >
              Create account
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setError(null);
                setNotice(null);
              }}
              className={`px-3.5 py-1.5 rounded-full text-[12px] font-medium transition-colors ${
                tab === 'login'
                  ? 'bg-[#eae8e1] text-[#0a0a09]'
                  : 'text-[var(--text-muted)] hover:text-white'
              }`}
            >
              Log in
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={tab === 'forgot' ? () => { setTab('login'); setError(null); setNotice(null); } : onBack}
          className="text-[12px] text-[var(--text-muted)] hover:text-white transition-colors"
        >
          {tab === 'forgot' ? 'Back to sign in' : 'All options'}
        </button>
      </div>

      {tab === 'register' && (
        <div>
          <label htmlFor="auth-name" className="block text-[11px] uppercase tracking-[0.18em] text-[var(--text-muted)] mb-1.5">
            Full Name
          </label>
          <input
            id="auth-name"
            type="text"
            autoComplete="name"
            placeholder="Alex Mercer"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-[10px] bg-[#0b0b0a] border border-white/15 px-3.5 py-2.5 text-[14px] text-[#f2f1ed] placeholder:text-[#666561] focus:border-white/50 focus:outline-none"
          />
        </div>
      )}

      <div>
        <label htmlFor="auth-email" className="block text-[11px] uppercase tracking-[0.18em] text-[var(--text-muted)] mb-1.5">
          Email Address
        </label>
        <div className="relative">
          <Mail className="w-4 h-4 text-[var(--text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="auth-email"
            type="email"
            autoComplete="email"
            placeholder="athlete@kinetic.fit"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-[10px] bg-[#0b0b0a] border border-white/15 pl-10 pr-3.5 py-2.5 text-[14px] text-[#f2f1ed] placeholder:text-[#666561] focus:border-white/50 focus:outline-none"
          />
        </div>
      </div>

      {tab !== 'forgot' && (
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="auth-password" className="block text-[11px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
              Password
            </label>
            {tab === 'login' && cloudAuthEnabled && onSendPasswordReset && (
              <button
                type="button"
                onClick={() => {
                  setTab('forgot');
                  setError(null);
                  setNotice(null);
                }}
                className="text-[11.5px] text-[var(--text-muted)] hover:text-[#f2f1ed] transition-colors"
              >
                Forgot password?
              </button>
            )}
          </div>
          <div className="relative">
            <input
              id="auth-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete={tab === 'register' ? 'new-password' : 'current-password'}
              placeholder={tab === 'register' ? 'Minimum 6 characters' : 'Enter password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-[10px] bg-[#0b0b0a] border border-white/15 px-3.5 pr-10 py-2.5 text-[14px] text-[#f2f1ed] placeholder:text-[#666561] focus:border-white/50 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[var(--text-muted)] hover:text-white"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>
      )}

      {tab === 'register' && (
        <div>
          <label htmlFor="auth-confirm-password" className="block text-[11px] uppercase tracking-[0.18em] text-[var(--text-muted)] mb-1.5">
            Confirm Password
          </label>
          <input
            id="auth-confirm-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Repeat password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full rounded-[10px] bg-[#0b0b0a] border border-white/15 px-3.5 py-2.5 text-[14px] text-[#f2f1ed] placeholder:text-[#666561] focus:border-white/50 focus:outline-none"
          />
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-[10px] border border-white/25 bg-white/[0.06] px-3.5 py-2.5 text-[12.5px] text-[#f2f1ed]"
        >
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="rounded-[10px] border border-white/25 bg-white/[0.06] px-3.5 py-2.5 flex items-start gap-2.5 text-[12.5px] text-[#f2f1ed]"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#eae8e1]" />
          <span>{notice}</span>
        </div>
      )}

      <p className="text-[11.5px] font-light text-[var(--text-subtle)] leading-relaxed">
        {cloudAuthEnabled
          ? 'Encrypted account authentication with automatic offline-first cloud sync across devices.'
          : 'Local prototype session stored on this device. Credentials are hashed locally and never transmitted.'}
      </p>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        {tab !== 'forgot' ? (
          <button
            type="button"
            onClick={onSwitchToGoogle}
            className="text-[12.5px] text-[var(--text-secondary)] hover:text-white underline underline-offset-4 text-left"
          >
            Continue with Google
          </button>
        ) : (
          <span />
        )}

        <button
          type="submit"
          disabled={submitting}
          className="kinetic-cta-solid inline-flex items-center justify-center gap-2 rounded-full bg-[#eae8e1] px-5 py-2.5 text-[13.5px] font-medium text-[#0a0a09] min-h-[42px] disabled:opacity-60"
        >
          {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0a0a09]" />}
          <span>
            {tab === 'forgot'
              ? 'Send reset link'
              : tab === 'register'
                ? 'Continue to calibration'
                : 'Sign in to workspace'}
          </span>
          {!submitting && <ArrowUpRightThin className="kinetic-arrow w-3.5 h-3.5 text-[#0a0a09]" />}
        </button>
      </div>
    </form>
  );
};
