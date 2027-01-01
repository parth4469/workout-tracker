import React from 'react';
import { Compass } from 'lucide-react';
import { ArrowUpRightThin } from '../../components/FeatureIcons';

export interface GuestEntryProps {
  onEnterGuest: () => void;
}

export const GuestEntry: React.FC<GuestEntryProps> = ({ onEnterGuest }) => {
  return (
    <div className="rounded-[12px] border border-white/12 bg-white/[0.02] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-[9px] bg-white/[0.06] border border-white/12 flex items-center justify-center shrink-0 mt-0.5">
          <Compass className="w-4 h-4 text-[#e0dfda]" />
        </div>
        <div>
          <p className="text-[13.5px] font-medium text-[#f2f1ed]">Explore as Guest</p>
          <p className="text-[12px] font-light text-[var(--text-muted)] leading-snug mt-0.5">
            Launch immediately with Maya Lin’s isolated demo dataset. Your personal data stays untouched.
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onEnterGuest}
        className="kinetic-cta-ghost shrink-0 inline-flex items-center justify-center gap-2 rounded-full border border-white/30 bg-[#0b0b0a] px-4 py-2 text-[12.5px] font-normal text-[#f2f1ed] min-h-[40px]"
      >
        <span>Demo workspace</span>
        <ArrowUpRightThin className="kinetic-arrow w-3.5 h-3.5" />
      </button>
    </div>
  );
};
