import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Loader2, Mail, UserCheck, X } from 'lucide-react';
import { useAuthModal } from '../../components/auth/AuthModalContext';
import { KineticTile } from '../../components/kinetic';
import { ArrowUpRightThin } from '../../components/FeatureIcons';
import { useKineticStore } from '../../store';
import { useKineticRouter } from '../../router/KineticRouter';
import { DURATIONS, EASE_ARCH } from '../../tokens/motion';
import { EmailAuthentication } from './EmailAuthentication';
import { GoogleAuthentication, GoogleMarkIcon } from './GoogleAuthentication';
import { GuestEntry } from './GuestEntry';
import { OnboardingFlow } from '../onboarding/OnboardingFlow';
import { IdentityStepData } from '../onboarding/IdentityStep';

type ModalScreen = 'choice' | 'email' | 'google' | 'onboarding' | 'recovery';

export const AuthenticationModal: React.FC = () => {
  const { isOpen, intent, closeAuthModal } = useAuthModal();
  const {
    state,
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
    exitGuestToPersonal,
  } = useKineticStore();
  const { navigate } = useKineticRouter();

  const [screen, setScreen] = useState<ModalScreen>('choice');
  const [emailInitialTab, setEmailInitialTab] = useState<'login' | 'register'>('register');
  const [onboardingStage, setOnboardingStage] = useState<1 | 2>(1);
  const [onboardingProvider, setOnboardingProvider] = useState<'email' | 'google' | 'google-prototype'>('email');
  const [onboardingIdentity, setOnboardingIdentity] = useState<IdentityStepData>({
    name: '',
    email: '',
    password: '',
  });
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  useEffect(() => {
    if (!isOpen && !passwordRecoveryActive) return;
    setAuthNotice(null);
    setAuthError(null);
    if (passwordRecoveryActive) {
      setScreen('recovery');
      return;
    }
    if (needsCloudOnboarding && state.authSession.isAuthenticated && state.authSession.mode === 'cloud') {
      setOnboardingProvider(state.authSession.provider === 'google' ? 'google' : 'email');
      setOnboardingIdentity({
        name: state.authSession.displayName || '',
        email: state.authSession.email || '',
        password: '',
      });
      setOnboardingStage(2);
      setScreen('onboarding');
      return;
    }
    if (intent === 'login') {
      setEmailInitialTab('login');
      setScreen('choice');
    } else if (intent === 'register-email') {
      setOnboardingProvider('email');
      setOnboardingStage(1);
      setScreen('onboarding');
    } else {
      setEmailInitialTab('register');
      setScreen('choice');
    }
  }, [isOpen, intent, passwordRecoveryActive, needsCloudOnboarding, state.authSession]);

  // Escape key closes modal cleanly
  useEffect(() => {
    if (!isOpen && !passwordRecoveryActive) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (passwordRecoveryActive) dismissPasswordRecovery();
        closeAuthModal();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, passwordRecoveryActive, closeAuthModal, dismissPasswordRecovery]);

  const personalProfileExists = isOpen ? hasExistingPersonalProfile() : false;
  const visible = isOpen || passwordRecoveryActive;

  const handleEnterDashboard = () => {
    closeAuthModal();
    navigate('/app/dashboard');
  };

  const handleRecoverySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);
    if (newPassword.length < 6) {
      setAuthError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    setIsSubmitting(true);
    const res = await updatePassword(newPassword);
    setIsSubmitting(false);
    if (!res.ok) {
      setAuthError(res.error || 'Unable to update password.');
      return;
    }
    setNewPassword('');
    setConfirmNewPassword('');
    setAuthNotice('Password updated. You can continue to your workspace.');
    setTimeout(() => {
      handleEnterDashboard();
    }, 600);
  };

  const handleOnboardingFinish = async (payload: {
    auth: {
      provider: 'email' | 'google' | 'google-prototype';
      name: string;
      email: string;
      password?: string;
    };
    profile: Parameters<typeof completeOnboardingProfile>[0]['profile'];
  }) => {
    setAuthError(null);
    setAuthNotice(null);

    const alreadyCloudAuthenticated =
      state.sessionMode === 'personal' &&
      state.authSession.mode === 'cloud' &&
      state.authSession.isAuthenticated;

    if (
      cloudAuthEnabled &&
      payload.auth.provider === 'email' &&
      payload.auth.password &&
      !alreadyCloudAuthenticated
    ) {
      setIsSubmitting(true);
      const res = await signUpWithEmail({
        email: payload.auth.email,
        password: payload.auth.password,
        displayName: payload.auth.name,
      });
      setIsSubmitting(false);
      if (!res.ok) {
        setAuthError(res.error || 'Unable to create your account.');
        return;
      }
      if (res.requiresEmailConfirmation) {
        setAuthNotice(
          'Account created. Please check your email and confirm your address, then sign in to sync your profile.'
        );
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
      handleEnterDashboard();
      return;
    }

    completeOnboardingProfile(payload);
    handleEnterDashboard();
  };

  return (
    <AnimatePresence>
      {visible && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="kinetic-auth-title"
          className="fixed inset-0 z-[var(--k-z-overlay)] flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
        >
          {/* Dimmed obsidian backdrop */}
          <motion.button
            type="button"
            aria-label="Close authentication modal"
            onClick={() => {
              if (passwordRecoveryActive) dismissPasswordRecovery();
              closeAuthModal();
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: DURATIONS.ui }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm cursor-default"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: DURATIONS.panel, ease: EASE_ARCH }}
            className="relative z-10 w-full max-w-[540px] my-auto"
          >
            <KineticTile
              tileId="modal.auth-entry"
              surface="elevated"
              elevation="front"
              rim="bright"
              specularBloom
              animateEntrance={false}
              contentClassName="p-6 sm:p-8"
            >
              {/* Modal Top Bar */}
              <div className="flex items-start justify-between gap-4 mb-6">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-[10.5px] uppercase tracking-[0.26em] text-[var(--text-muted)]">
                      KINETIC // ATHLETE ACCESS
                    </span>
                    <span className="h-px w-10 bg-white/25" aria-hidden="true" />
                  </div>
                  <h2
                    id="kinetic-auth-title"
                    className="text-[1.75rem] sm:text-[2rem] font-light tracking-[-0.02em] text-[#f3f2ee] leading-tight"
                  >
                    {screen === 'recovery'
                      ? 'Set New Password.'
                      : screen === 'onboarding'
                        ? 'Calibrate Your Profile.'
                        : intent === 'login'
                          ? 'Welcome Back.'
                          : 'Enter KINETIC.'}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (passwordRecoveryActive) dismissPasswordRecovery();
                    closeAuthModal();
                  }}
                  aria-label="Close modal"
                  className="p-2 -mr-2 -mt-1 rounded-full border border-white/10 bg-white/[0.04] text-[var(--text-muted)] hover:text-white hover:border-white/30 transition-colors min-w-[40px] min-h-[40px] flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {authError && screen !== 'email' && screen !== 'google' && (
                <div
                  role="alert"
                  className="mb-4 rounded-[10px] border border-white/25 bg-white/[0.06] px-3.5 py-2.5 text-[12.5px] text-[#f2f1ed]"
                >
                  {authError}
                </div>
              )}

              {authNotice && (
                <div
                  role="status"
                  className="mb-4 rounded-[10px] border border-white/25 bg-white/[0.06] px-3.5 py-2.5 flex items-start gap-2.5 text-[12.5px] text-[#f2f1ed]"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#eae8e1]" />
                  <span>{authNotice}</span>
                </div>
              )}

              {/* Password Recovery Completion View */}
              {screen === 'recovery' && (
                <form onSubmit={handleRecoverySubmit} noValidate className="space-y-4">
                  <p className="text-[12.5px] font-light text-[var(--text-secondary)]">
                    Enter a new password for your KINETIC account.
                  </p>
                  <div>
                    <label
                      htmlFor="rec-new-pw"
                      className="block text-[11px] uppercase tracking-[0.18em] text-[var(--text-muted)] mb-1.5"
                    >
                      New Password
                    </label>
                    <input
                      id="rec-new-pw"
                      type="password"
                      autoComplete="new-password"
                      placeholder="Minimum 6 characters"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full rounded-[10px] bg-[#0b0b0a] border border-white/15 px-3.5 py-2.5 text-[14px] text-[#f2f1ed] focus:border-white/50 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="rec-confirm-pw"
                      className="block text-[11px] uppercase tracking-[0.18em] text-[var(--text-muted)] mb-1.5"
                    >
                      Confirm New Password
                    </label>
                    <input
                      id="rec-confirm-pw"
                      type="password"
                      autoComplete="new-password"
                      placeholder="Repeat new password"
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      className="w-full rounded-[10px] bg-[#0b0b0a] border border-white/15 px-3.5 py-2.5 text-[14px] text-[#f2f1ed] focus:border-white/50 focus:outline-none"
                    />
                  </div>
                  <div className="flex justify-end pt-1">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="kinetic-cta-solid inline-flex items-center gap-2 rounded-full bg-[#eae8e1] px-5 py-2.5 text-[13.5px] font-medium text-[#0a0a09] min-h-[44px] disabled:opacity-60"
                    >
                      {isSubmitting && <Loader2 className="w-4 h-4 animate-spin text-[#0a0a09]" />}
                      <span>Update password</span>
                    </button>
                  </div>
                </form>
              )}

              {/* Choice Hub: Email / Google / Guest */}
              {screen === 'choice' && (
                <div className="space-y-4">
                  {personalProfileExists && (
                    <button
                      type="button"
                      onClick={() => {
                        exitGuestToPersonal();
                        handleEnterDashboard();
                      }}
                      className="w-full rounded-[12px] border border-white/25 bg-white/[0.06] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-white/[0.09] transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <UserCheck className="w-4 h-4 text-[#eae8e1] shrink-0" />
                        <div className="truncate">
                          <div className="text-[13.5px] font-medium text-[#f2f1ed] truncate">
                            Continue as {state.sessionMode === 'personal' ? state.settings.name : 'Saved Athlete Profile'}
                          </div>
                          <div className="text-[11.5px] text-[var(--text-secondary)]">
                            {state.authSession.mode === 'cloud'
                              ? 'Resume cloud-synced workspace'
                              : 'Resume local personal workspace'}
                          </div>
                        </div>
                      </div>
                      <ArrowUpRightThin className="w-4 h-4 text-[#eae8e1] shrink-0" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setAuthError(null);
                      setAuthNotice(null);
                      if (intent === 'login') {
                        setEmailInitialTab('login');
                        setScreen('email');
                      } else {
                        setOnboardingProvider('email');
                        setOnboardingIdentity({ name: '', email: '', password: '' });
                        setOnboardingStage(1);
                        setScreen('onboarding');
                      }
                    }}
                    className="w-full kinetic-cta-solid rounded-[12px] bg-[#eae8e1] px-4 py-3.5 flex items-center justify-between text-[#0a0a09] min-h-[52px]"
                  >
                    <span className="flex items-center gap-3 text-[14px] font-medium">
                      <Mail className="w-4 h-4" />
                      <span>
                        {intent === 'login' ? 'Sign in with Email' : 'Continue with Email'}
                      </span>
                    </span>
                    <ArrowUpRightThin className="kinetic-arrow w-4 h-4" />
                  </button>

                  {intent !== 'login' && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setAuthError(null);
                          setAuthNotice(null);
                          setEmailInitialTab('login');
                          setScreen('email');
                        }}
                        className="text-[12px] text-[var(--text-muted)] hover:text-white transition-colors"
                      >
                        Already have an account? Log in
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setAuthError(null);
                      setAuthNotice(null);
                      setScreen('google');
                    }}
                    className="w-full kinetic-cta-ghost rounded-[12px] border border-white/20 bg-[#0b0b0a] px-4 py-3.5 flex items-center justify-between text-[#f2f1ed] min-h-[52px]"
                  >
                    <span className="flex items-center gap-3 text-[14px] font-normal">
                      <GoogleMarkIcon className="w-4 h-4 text-[#f2f1ed]" />
                      <span>Continue with Google</span>
                    </span>
                    <span className="text-[10.5px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                      {cloudAuthEnabled ? 'OAuth' : 'Prototype'}
                    </span>
                  </button>

                  <div className="relative py-1 flex items-center">
                    <div className="flex-1 h-px bg-white/10" />
                    <span className="px-3 text-[10.5px] uppercase tracking-[0.22em] text-[var(--text-subtle)]">
                      or
                    </span>
                    <div className="flex-1 h-px bg-white/10" />
                  </div>

                  <GuestEntry
                    onEnterGuest={() => {
                      enterGuestMode(true);
                      handleEnterDashboard();
                    }}
                  />
                </div>
              )}

              {/* Email Login / Register / Forgot Password */}
              {screen === 'email' && (
                <EmailAuthentication
                  initialTab={emailInitialTab}
                  existingEmail={state.sessionMode === 'personal' ? state.authSession.email : undefined}
                  cloudAuthEnabled={cloudAuthEnabled}
                  onSubmitLogin={loginWithLocalEmail}
                  onCloudSignIn={signInWithEmail}
                  onSendPasswordReset={sendPasswordReset}
                  onLoginSuccess={handleEnterDashboard}
                  onProceedToOnboarding={(data) => {
                    setOnboardingProvider('email');
                    setOnboardingIdentity(data);
                    setOnboardingStage(2);
                    setScreen('onboarding');
                  }}
                  onSwitchToGoogle={() => setScreen('google')}
                  onBack={() => setScreen('choice')}
                />
              )}

              {/* Google OAuth / Prototype Fallback */}
              {screen === 'google' && (
                <GoogleAuthentication
                  hasExistingProfile={personalProfileExists}
                  cloudAuthEnabled={cloudAuthEnabled}
                  onCloudGoogleSignIn={signInWithGoogle}
                  onConfirmGooglePrototype={({ displayName, email, needsOnboarding }) => {
                    if (!needsOnboarding) {
                      loginWithGooglePrototype(displayName, email);
                      handleEnterDashboard();
                      return;
                    }
                    setOnboardingProvider('google-prototype');
                    setOnboardingIdentity({ name: displayName, email, password: '' });
                    setOnboardingStage(2);
                    setScreen('onboarding');
                  }}
                  onBack={() => setScreen('choice')}
                />
              )}

              {/* Two-Stage Onboarding */}
              {screen === 'onboarding' && (
                <OnboardingFlow
                  initialStage={onboardingStage}
                  initialAuthData={onboardingIdentity}
                  initialSettings={state.settings}
                  provider={onboardingProvider}
                  onSwitchToGoogle={() => setScreen('google')}
                  onCancelToChoice={() => {
                    setAuthError(null);
                    setAuthNotice(null);
                    setScreen('choice');
                  }}
                  onFinish={handleOnboardingFinish}
                />
              )}
            </KineticTile>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
