import React, { useState } from 'react';
import { UserSettings } from '../../domain/models/workout';
import { IdentityStep, IdentityStepData } from './IdentityStep';
import { FitnessProfileStep } from './FitnessProfileStep';

export interface OnboardingFlowProps {
  initialStage?: 1 | 2;
  initialAuthData?: IdentityStepData;
  initialSettings: UserSettings;
  provider: 'email' | 'google' | 'google-prototype';
  onFinish: (params: {
    auth: {
      provider: 'email' | 'google' | 'google-prototype';
      name: string;
      email: string;
      password?: string;
    };
    profile: Partial<UserSettings>;
  }) => void | Promise<void>;
  onCancelToChoice: () => void;
  onSwitchToGoogle?: () => void;
}

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({
  initialStage = 1,
  initialAuthData = { name: '', email: '', password: '' },
  initialSettings,
  provider,
  onFinish,
  onCancelToChoice,
  onSwitchToGoogle,
}) => {
  const [stage, setStage] = useState<1 | 2>(initialStage);
  const [identity, setIdentity] = useState<IdentityStepData>(initialAuthData);

  return (
    <div className="space-y-5">
      {/* Stage Progress Indicator */}
      <div>
        <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.2em] text-[var(--text-muted)] mb-2">
          <span>
            {stage === 1 ? 'Stage 01 / 02 — Identity' : 'Stage 02 / 02 — Fitness Calibration'}
          </span>
          <span className="tabular-nums text-[var(--text-secondary)]">
            {stage === 1 ? '50%' : '100%'}
          </span>
        </div>
        <div className="h-[2px] w-full bg-white/10 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#eae8e1] transition-all duration-300"
            style={{ width: stage === 1 ? '50%' : '100%' }}
          />
        </div>
      </div>

      {stage === 1 ? (
        <IdentityStep
          initialData={identity}
          onContinue={(nextIdentity) => {
            setIdentity(nextIdentity);
            setStage(2);
          }}
          onBack={onCancelToChoice}
          onSwitchToGoogle={onSwitchToGoogle}
        />
      ) : (
        <FitnessProfileStep
          initialSettings={{
            ...initialSettings,
            name: identity.name || initialSettings.name,
          }}
          onBack={() => {
            if (provider === 'google' || provider === 'google-prototype') {
              onCancelToChoice();
            } else {
              setStage(1);
            }
          }}
          onComplete={(profile) => {
            void onFinish({
              auth: {
                provider,
                name: identity.name,
                email: identity.email,
                password: identity.password || undefined,
              },
              profile,
            });
          }}
        />
      )}
    </div>
  );
};
