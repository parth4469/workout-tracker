import React, { useEffect, useState } from 'react';
import { CheckCircle2, Eye, EyeOff, Loader2, Mail } from 'lucide-react';
import { KineticTile } from '../../components/kinetic';
import { ArrowUpRightThin } from '../../components/FeatureIcons';
import { KineticLink, useKineticRouter } from '../../router/KineticRouter';
import { publicAsset } from '../../utils/publicAsset';
import { useKineticStore } from '../../store';
import { GoogleAuthentication, GoogleMarkIcon } from '../auth/GoogleAuthentication';
import { OnboardingFlow } from '../onboarding/OnboardingFlow';

type MobileAuthMode = 'signin' | 'onboarding' | 'google' | 'forgot' | 'recovery';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Minimal, centered obsidian app entry gate rendered exclusively on mobile (< 768px) at `/`.
 * Wired to AuthService via useKineticStore() with zero direct Supabase imports.
 */
export const MobileAuthEntry: React.FC = () => {
  const {
    state,
    isGuestMode,
    cloudAuthEnabled,
    passwordRecoveryActive,
    needsCloudOnboarding,
    hasExistingPersonalProfile,
    signUpWithEmail,
    signInWithEmail,
    signInWithGoogle,
    sendPasswordReset,
    updatePassword,
    dismissPasswordRecovery,
    loginWithLocalEmail,
    loginWithGooglePrototype,
    completeOnboardingProfile,
    enterGuestMode,
    signOutAccount,
  } = useKineticStore();
  const { navigate } = useKineticRouter();

  const [mode, setMode] = useState<MobileAuthMode>('signin');
  const [onboardingStage, setOnboardingStage] = useState<1 | 2>(1);
  const [onboardingProvider, setOnboardingProvider] = useState<'email' | 'google' | 'google-prototype'>('email');
  const [onboardingIdentity, setOnboardingIdentity] = useState({
    name: '',
    email: '',
    password: '',
  });
  const [showAuthForm, setShowAuthForm] = useState(false);
  const [email, setEmail] = useState(() =>
    state.sessionMode === 'personal' ? state.authSession.email || '' : ''
  );
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (passwordRecoveryActive) {
      setMode('recovery');
      setShowAuthForm(true);
      setError(null);
      setNotice(null);
      return;
    }
    if (needsCloudOnboarding && state.authSession.mode === 'cloud' && state.authSession.isAuthenticated) {
      setOnboardingProvider(state.authSession.provider === 'google' ? 'google' : 'email');
      setOnboardingIdentity({
        name: state.authSession.displayName || '',
        email: state.authSession.email || '',
        password: '',
      });
      setOnboardingStage(2);
      setMode('onboarding');
      setShowAuthForm(true);
    }
  }, [passwordRecoveryActive, needsCloudOnboarding, state.authSession]);

  const isSignedInOrGuest =
    (state.authSession.isAuthenticated || isGuestMode) &&
    !showAuthForm &&
    !passwordRecoveryActive &&
    !needsCloudOnboarding;
  const personalProfileExists = hasExistingPersonalProfile();

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!EMAIL_RE.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }

    if (cloudAuthEnabled) {
      if (password.length < 4) {
        setError('Enter your password.');
        return;
      }
      setSubmitting(true);
      const result = await signInWithEmail(email, password);
      setSubmitting(false);
      if (!result.ok) {
        setError(result.error || 'Unable to sign in with those credentials.');
        return;
      }
      setShowAuthForm(false);
      navigate('/app/dashboard');
      return;
    }

    const result = loginWithLocalEmail(email, password);
    if (!result.ok) {
      setError(result.error || 'Unable to sign in with those credentials.');
      return;
    }
    navigate('/app/dashboard');
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!EMAIL_RE.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    setSubmitting(true);
    const res = await sendPasswordReset(email.trim().toLowerCase());
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Unable to send reset link.');
      return;
    }
    setNotice('Reset link sent. Check your inbox to choose a new password.');
  };

  const handleRecoverySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    const res = await updatePassword(password);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Unable to update password.');
      return;
    }
    setPassword('');
    setConfirmPassword('');
    setNotice('Password updated successfully.');
    setShowAuthForm(false);
    navigate('/app/dashboard');
  };

  const handleGoogleCta = async () => {
    setError(null);
    setNotice(null);
    if (!cloudAuthEnabled) {
      setMode('google');
      return;
    }
    setGoogleLoading(true);
    const res = await signInWithGoogle();
    setGoogleLoading(false);
    if (!res.ok) {
      setError(res.error || 'Google sign-in is unavailable right now.');
    }
  };

  const handleLaunchGuest = () => {
    enterGuestMode(true);
    navigate('/app/dashboard');
  };

  const handleSwitchAccount = async () => {
    await signOutAccount();
    setError(null);
    setNotice(null);
    setPassword('');
    setMode('signin');
    setShowAuthForm(true);
  };

  return (
    <div className="md:hidden relative min-h-[100dvh] w-full bg-[#030304] text-[#f3f2ee] flex flex-col justify-between pt-[calc(env(safe-area-inset-top)+2.5rem)] pb-[calc(env(safe-area-inset-bottom)+1.5rem)] px-6 overflow-y-auto">
      {/* Mobile 9:16 contour wave backdrop + calm obsidian scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <img
          src={publicAsset('/calendar-reference/kinetic-wave-background-mobile.jpg')}
          alt=""
          draggable={false}
          decoding="async"
          className="h-full w-full object-cover object-center opacity-[0.42]"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(3,3,4,0.52) 0%, rgba(3,3,4,0.28) 45%, rgba(3,3,4,0.68) 100%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(85% 42% at 50% 0%, rgba(255,255,255,0.065) 0%, rgba(255,255,255,0.018) 46%, transparent 78%)',
          }}
        />
      </div>

      {/* Top Minimal Brand Identity */}
      <header className="relative z-10 text-center pt-2">
        <div className="text-[22px] tracking-[0.42em] indent-[0.42em] font-light uppercase text-[#f3f2ee] leading-none">
          KINETIC
        </div>
        <p className="mt-2.5 text-[10px] tracking-[0.3em] uppercase text-[var(--text-muted)]">
          PERFORMANCE TRACKING
        </p>
      </header>

      {/* Centered Auth Surface */}
      <main className="relative z-10 w-full max-w-[400px] mx-auto my-8">
        <KineticTile
          tileId="mobile.auth-gate"
          surface="obsidian"
          elevation="front"
          rim="default"
          specularBloom
          animateEntrance={false}
          className="rounded-[22px]"
          contentClassName="p-6 space-y-5"
        >
          {isSignedInOrGuest ? (
            <div className="space-y-5 text-center">
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.15] bg-white/[0.04] px-3 py-1 text-[10px] uppercase tracking-[0.18em] text-[#dcdbd6]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#eae8e1]" />
                  <span>{isGuestMode ? 'DEMO WORKSPACE' : 'ACTIVE PROFILE'}</span>
                </span>
                <h1 className="text-[1.45rem] font-light tracking-[-0.02em] text-[#f5f4f0] pt-1">
                  {isGuestMode ? 'Maya Lin' : state.authSession.displayName}
                </h1>
                <p className="text-[12.5px] font-light text-[var(--text-muted)]">
                  {isGuestMode
                    ? 'Isolated demo dataset ready'
                    : state.authSession.email || 'Local personal workspace'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => navigate('/app/dashboard')}
                className="kinetic-cta-bezel w-full rounded-full p-[3.5px] cursor-pointer"
              >
                <span className="kinetic-cta-bezel-inner flex w-full items-center justify-center gap-2.5 rounded-full px-6 py-3 text-[13.5px] font-medium text-[#0a0a09] min-h-[48px]">
                  <span>Continue to Workspace</span>
                  <ArrowUpRightThin className="kinetic-arrow w-4 h-4 text-[#0a0a09]" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => void handleSwitchAccount()}
                className="w-full min-h-[44px] text-[13px] text-[var(--text-muted)] hover:text-white transition-colors"
              >
                Switch account
              </button>
            </div>
          ) : (
            <>
              {(mode === 'signin' || mode === 'onboarding') && (
                <div
                  role="tablist"
                  aria-label="Authentication mode"
                  className="grid grid-cols-2 rounded-full bg-[#09090b] p-1 border border-white/[0.12]"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'signin'}
                    onClick={() => {
                      setMode('signin');
                      setError(null);
                      setNotice(null);
                    }}
                    className={`min-h-[42px] rounded-full text-[13px] font-medium transition-colors ${
                      mode === 'signin'
                        ? 'bg-[#eae8e1] text-[#0a0a09]'
                        : 'text-[var(--text-muted)] hover:text-white'
                    }`}
                  >
                    Sign in
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'onboarding'}
                    onClick={() => {
                      setOnboardingProvider('email');
                      setOnboardingStage(1);
                      setOnboardingIdentity({ name: '', email: '', password: '' });
                      setMode('onboarding');
                      setError(null);
                      setNotice(null);
                    }}
                    className={`min-h-[42px] rounded-full text-[13px] font-medium transition-colors ${
                      mode === 'onboarding'
                        ? 'bg-[#eae8e1] text-[#0a0a09]'
                        : 'text-[var(--text-muted)] hover:text-white'
                    }`}
                  >
                    Create account
                  </button>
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

              {mode === 'signin' && (
                <div className="space-y-4">
                  <form onSubmit={handleSignInSubmit} noValidate className="space-y-3.5">
                    <div>
                      <label
                        htmlFor="mobile-auth-email"
                        className="block text-[10px] uppercase tracking-[0.2em] text-[var(--text-muted)] mb-1.5"
                      >
                        Email
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-[var(--text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="mobile-auth-email"
                          type="email"
                          autoComplete="email"
                          placeholder="athlete@kinetic.fit"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full h-12 rounded-[12px] bg-[#09090b] border border-white/10 pl-10 pr-3.5 text-[16px] text-[#f2f1ed] placeholder:text-[#5c5b57] focus:border-white/40 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label
                          htmlFor="mobile-auth-password"
                          className="block text-[10px] uppercase tracking-[0.2em] text-[var(--text-muted)]"
                        >
                          Password
                        </label>
                        {cloudAuthEnabled && (
                          <button
                            type="button"
                            onClick={() => {
                              setMode('forgot');
                              setError(null);
                              setNotice(null);
                            }}
                            className="text-[11px] text-[var(--text-muted)] hover:text-white min-h-[24px]"
                          >
                            Forgot password?
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <input
                          id="mobile-auth-password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="current-password"
                          placeholder="Enter password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full h-12 rounded-[12px] bg-[#09090b] border border-white/10 px-3.5 pr-12 text-[16px] text-[#f2f1ed] placeholder:text-[#5c5b57] focus:border-white/40 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center text-[var(--text-muted)] hover:text-white"
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="kinetic-cta-bezel w-full rounded-full p-[3.5px] cursor-pointer pt-1 disabled:opacity-60"
                    >
                      <span className="kinetic-cta-bezel-inner flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-[13.5px] font-medium text-[#0a0a09] min-h-[48px]">
                        {submitting && <Loader2 className="w-4 h-4 animate-spin text-[#0a0a09]" />}
                        <span>Sign in</span>
                        {!submitting && <ArrowUpRightThin className="kinetic-arrow w-4 h-4 text-[#0a0a09]" />}
                      </span>
                    </button>
                  </form>

                  <div className="relative py-1 flex items-center">
                    <div className="flex-1 h-px bg-white/10" />
                    <span className="px-3 text-[10px] uppercase tracking-[0.22em] text-[var(--text-subtle)]">
                      OR
                    </span>
                    <div className="flex-1 h-px bg-white/10" />
                  </div>

                  <div className="space-y-2.5">
                    <button
                      type="button"
                      disabled={googleLoading}
                      onClick={() => void handleGoogleCta()}
                      className="kinetic-pill-smoked w-full h-12 rounded-full px-4 flex items-center justify-between text-[13.5px] font-normal text-[#f2f1ed] disabled:opacity-60"
                    >
                      <span className="flex items-center gap-3">
                        {googleLoading ? (
                          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        ) : (
                          <GoogleMarkIcon className="w-4 h-4 shrink-0 text-[#f2f1ed]" />
                        )}
                        <span>{googleLoading ? 'Redirecting…' : 'Continue with Google'}</span>
                      </span>
                      <span className="text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                        {cloudAuthEnabled ? 'OAuth' : 'Prototype'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleLaunchGuest}
                      className="kinetic-pill-smoked w-full h-12 rounded-full px-4 flex items-center justify-between text-[13.5px] font-normal text-[#dcdbd6]"
                    >
                      <span>Try Demo Workspace</span>
                      <ArrowUpRightThin className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                    </button>
                  </div>
                </div>
              )}

              {mode === 'forgot' && (
                <form onSubmit={handleForgotSubmit} noValidate className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] uppercase tracking-[0.2em] text-[var(--text-secondary)]">
                      Reset Password
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('signin');
                        setError(null);
                        setNotice(null);
                      }}
                      className="text-[12px] text-[var(--text-muted)] hover:text-white min-h-[40px]"
                    >
                      Back
                    </button>
                  </div>
                  <p className="text-[12.5px] font-light text-[var(--text-secondary)]">
                    Enter your account email and we will send a recovery link.
                  </p>
                  <input
                    type="email"
                    autoComplete="email"
                    placeholder="athlete@kinetic.fit"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-12 rounded-[12px] bg-[#09090b] border border-white/10 px-3.5 text-[16px] text-[#f2f1ed] placeholder:text-[#5c5b57] focus:border-white/40 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="kinetic-cta-bezel w-full rounded-full p-[3.5px] cursor-pointer disabled:opacity-60"
                  >
                    <span className="kinetic-cta-bezel-inner flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-[13.5px] font-medium text-[#0a0a09] min-h-[48px]">
                      {submitting && <Loader2 className="w-4 h-4 animate-spin text-[#0a0a09]" />}
                      <span>Send reset link</span>
                    </span>
                  </button>
                </form>
              )}

              {mode === 'recovery' && (
                <form onSubmit={handleRecoverySubmit} noValidate className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] uppercase tracking-[0.2em] text-[var(--text-secondary)]">
                      Set New Password
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        dismissPasswordRecovery();
                        setMode('signin');
                      }}
                      className="text-[12px] text-[var(--text-muted)] hover:text-white min-h-[40px]"
                    >
                      Cancel
                    </button>
                  </div>
                  <input
                    type="password"
                    autoComplete="new-password"
                    placeholder="New password (6+ characters)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full h-12 rounded-[12px] bg-[#09090b] border border-white/10 px-3.5 text-[16px] text-[#f2f1ed] placeholder:text-[#5c5b57] focus:border-white/40 focus:outline-none"
                  />
                  <input
                    type="password"
                    autoComplete="new-password"
                    placeholder="Confirm new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full h-12 rounded-[12px] bg-[#09090b] border border-white/10 px-3.5 text-[16px] text-[#f2f1ed] placeholder:text-[#5c5b57] focus:border-white/40 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="kinetic-cta-bezel w-full rounded-full p-[3.5px] cursor-pointer disabled:opacity-60"
                  >
                    <span className="kinetic-cta-bezel-inner flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-[13.5px] font-medium text-[#0a0a09] min-h-[48px]">
                      {submitting && <Loader2 className="w-4 h-4 animate-spin text-[#0a0a09]" />}
                      <span>Update password</span>
                    </span>
                  </button>
                </form>
              )}

              {mode === 'google' && (
                <GoogleAuthentication
                  hasExistingProfile={personalProfileExists}
                  cloudAuthEnabled={cloudAuthEnabled}
                  onCloudGoogleSignIn={signInWithGoogle}
                  onConfirmGooglePrototype={({ displayName, email: gEmail, needsOnboarding }) => {
                    if (!needsOnboarding) {
                      loginWithGooglePrototype(displayName, gEmail);
                      navigate('/app/dashboard');
                      return;
                    }
                    setOnboardingProvider('google-prototype');
                    setOnboardingIdentity({ name: displayName, email: gEmail, password: '' });
                    setOnboardingStage(2);
                    setMode('onboarding');
                  }}
                  onBack={() => setMode('signin')}
                />
              )}

              {mode === 'onboarding' && (
                <OnboardingFlow
                  initialStage={onboardingStage}
                  initialAuthData={onboardingIdentity}
                  initialSettings={state.settings}
                  provider={onboardingProvider}
                  onSwitchToGoogle={() => void handleGoogleCta()}
                  onCancelToChoice={() => {
                    setError(null);
                    setNotice(null);
                    setMode('signin');
                  }}
                  onFinish={async (payload) => {
                    setError(null);
                    setNotice(null);
                    const alreadyCloudAuth =
                      state.sessionMode === 'personal' &&
                      state.authSession.mode === 'cloud' &&
                      state.authSession.isAuthenticated;

                    if (
                      cloudAuthEnabled &&
                      payload.auth.provider === 'email' &&
                      payload.auth.password &&
                      !alreadyCloudAuth
                    ) {
                      setSubmitting(true);
                      const res = await signUpWithEmail({
                        email: payload.auth.email,
                        password: payload.auth.password,
                        displayName: payload.auth.name,
                      });
                      setSubmitting(false);
                      if (!res.ok) {
                        setError(res.error || 'Unable to create your account.');
                        return;
                      }
                      if (res.requiresEmailConfirmation) {
                        setNotice(
                          'Account created. Confirm your email from the link we sent, then sign in.'
                        );
                        setMode('signin');
                        return;
                      }
                      completeOnboardingProfile({
                        auth: {
                          provider: 'email',
                          name: payload.auth.name,
                          email: payload.auth.email,
                        },
                        profile: payload.profile,
                      });
                      setShowAuthForm(false);
                      navigate('/app/dashboard');
                      return;
                    }

                    completeOnboardingProfile(payload);
                    setShowAuthForm(false);
                    navigate('/app/dashboard');
                  }}
                />
              )}
            </>
          )}
        </KineticTile>
      </main>

      {/* Subtle Bottom Legal Footer */}
      <footer className="relative z-10 text-center pb-1">
        <KineticLink
          to="/privacy"
          className="inline-flex items-center justify-center min-h-[44px] px-4 text-[12px] text-[var(--text-muted)] hover:text-white transition-colors"
        >
          Privacy Policy
        </KineticLink>
      </footer>
    </div>
  );
};
