import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { ArrowUpRightThin } from '../../components/FeatureIcons';

export interface IdentityStepData {
  name: string;
  email: string;
  password: string;
}

export interface IdentityStepProps {
  initialData: IdentityStepData;
  onContinue: (data: IdentityStepData) => void;
  onBack: () => void;
  onSwitchToGoogle?: () => void;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const IdentityStep: React.FC<IdentityStepProps> = ({
  initialData,
  onContinue,
  onBack,
  onSwitchToGoogle,
}) => {
  const [name, setName] = useState(initialData.name);
  const [email, setEmail] = useState(initialData.email);
  const [password, setPassword] = useState(initialData.password);
  const [confirmPassword, setConfirmPassword] = useState(initialData.password);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError('Enter your full name (minimum 2 characters).');
      return;
    }
    if (!EMAIL_RE.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Password confirmation does not match.');
      return;
    }

    onContinue({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div>
        <label htmlFor="onb-name" className="block text-[11px] uppercase tracking-[0.18em] text-[var(--text-muted)] mb-1.5">
          Full Name
        </label>
        <input
          id="onb-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Jordan Vance"
          className="w-full rounded-[10px] bg-[#0b0b0a] border border-white/15 px-3.5 py-2.5 text-[14px] text-[#f2f1ed] placeholder:text-[#666561] focus:border-white/50 focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="onb-email" className="block text-[11px] uppercase tracking-[0.18em] text-[var(--text-muted)] mb-1.5">
          Email Address
        </label>
        <input
          id="onb-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="athlete@kinetic.fit"
          className="w-full rounded-[10px] bg-[#0b0b0a] border border-white/15 px-3.5 py-2.5 text-[14px] text-[#f2f1ed] placeholder:text-[#666561] focus:border-white/50 focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="onb-pw" className="block text-[11px] uppercase tracking-[0.18em] text-[var(--text-muted)] mb-1.5">
            Password
          </label>
          <input
            id="onb-pw"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="6+ characters"
            className="w-full rounded-[10px] bg-[#0b0b0a] border border-white/15 px-3.5 py-2.5 text-[14px] text-[#f2f1ed] focus:border-white/50 focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="onb-pw2" className="block text-[11px] uppercase tracking-[0.18em] text-[var(--text-muted)] mb-1.5">
            Confirm Password
          </label>
          <input
            id="onb-pw2"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Repeat password"
            className="w-full rounded-[10px] bg-[#0b0b0a] border border-white/15 px-3.5 py-2.5 text-[14px] text-[#f2f1ed] focus:border-white/50 focus:outline-none"
          />
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-[10px] border border-[var(--signal-missed)]/40 bg-[var(--signal-missed)]/10 px-3.5 py-2 text-[12.5px] text-[#f2b8b8]"
        >
          {error}
        </div>
      )}

      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-[13px] text-[var(--text-muted)] hover:text-white min-h-[40px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <div className="flex items-center gap-3">
          {onSwitchToGoogle && (
            <button
              type="button"
              onClick={onSwitchToGoogle}
              className="hidden sm:inline text-[12px] text-[var(--text-muted)] hover:text-white"
            >
              Google prototype
            </button>
          )}
          <button
            type="submit"
            className="kinetic-cta-solid inline-flex items-center gap-2 rounded-full bg-[#eae8e1] px-5 py-2.5 text-[13.5px] font-medium text-[#0a0a09] min-h-[42px]"
          >
            <span>Continue</span>
            <ArrowUpRightThin className="kinetic-arrow w-3.5 h-3.5 text-[#0a0a09]" />
          </button>
        </div>
      </div>
    </form>
  );
};
