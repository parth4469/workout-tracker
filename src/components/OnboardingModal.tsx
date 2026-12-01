import React, { useState } from 'react';
import { UserSettings } from '../types/workout';
import { Button } from './ui';
import { BrandLogo } from './BrandLogo';
import {
  ChevronRight,
  ChevronLeft,
  Check,
  Sparkles,
  Dumbbell,
  Target,
  ShieldCheck,
  Activity,
  Layers,
} from 'lucide-react';

interface OnboardingModalProps {
  isOpen: boolean;
  initialSettings: UserSettings;
  onComplete: (updatedSettings: UserSettings) => void;
  onSkip: () => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  isOpen,
  initialSettings,
  onComplete,
  onSkip,
}) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Form State
  const [name, setName] = useState(initialSettings.name || 'Athlete');
  const [preferredUnit, setPreferredUnit] = useState<'kg' | 'lb'>(initialSettings.preferredUnit || 'kg');
  const [weight, setWeight] = useState<number>(initialSettings.weight || 70);
  const [selectedGoal, setSelectedGoal] = useState<string>(
    initialSettings.fitnessGoals?.[0] || 'Strength & Hypertrophy'
  );
  const [experienceLevel, setExperienceLevel] = useState<'beginner' | 'intermediate' | 'advanced'>(
    initialSettings.experienceLevel || 'intermediate'
  );
  const [trainingStyle, setTrainingStyle] = useState<string>(
    initialSettings.trainingStyle || 'Full Body Split'
  );
  const [selectedEquipment, setSelectedEquipment] = useState<string[]>(
    initialSettings.availableEquipment || ['Dumbbells', 'Bodyweight / Mat']
  );

  if (!isOpen) return null;

  const toggleEquipment = (item: string) => {
    setSelectedEquipment(prev =>
      prev.includes(item) ? prev.filter(e => e !== item) : [...prev, item]
    );
  };

  const handleFinish = () => {
    const updated: UserSettings = {
      ...initialSettings,
      name: name.trim() || 'Athlete',
      preferredUnit,
      weight: weight > 0 ? weight : 70,
      fitnessGoals: [selectedGoal],
      experienceLevel,
      trainingStyle,
      availableEquipment: selectedEquipment,
      hasCompletedOnboarding: true,
    };
    onComplete(updated);
  };

  const GOALS = [
    { id: 'Strength & Hypertrophy', desc: 'Build lean mass, maximize progressive mechanical tension' },
    { id: 'Athletic Conditioning', desc: 'Increase VO2 capacity, work density, and stamina' },
    { id: 'Body Recomposition', desc: 'Optimize metabolic burn, muscular tone, and bodyfat' },
    { id: 'Training Consistency', desc: 'Develop sustainable discipline, habits, and streaks' },
  ];

  const SPLITS = [
    { id: 'Full Body Split', desc: '3 sessions / week compound frequency' },
    { id: 'Upper / Lower Split', desc: '4 sessions / week balanced split' },
    { id: 'Push / Pull / Legs', desc: '5–6 sessions / week hypertrophy focus' },
  ];

  const EQUIPMENT_OPTIONS = [
    'Dumbbells',
    'Bodyweight / Mat',
    'Barbell & Rack',
    'Pull-up Bar',
    'Resistance Bands',
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/90 backdrop-blur-xl animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Athlete Onboarding and Protocol Calibration"
    >
      <div className="relative w-full max-w-lg bg-[#0c0c0e] border border-neutral-800 rounded-3xl shadow-[0_24px_80px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col max-h-[92vh]">
        {/* Top Progress & Header Bar */}
        <div className="p-4 sm:p-5 border-b border-neutral-850 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BrandLogo variant="badge" size="sm" decorative />
            <span className="text-[11px] font-mono tracking-widest text-neutral-400 uppercase">
              Athlete Calibration // Step 0{step} of 04
            </span>
          </div>

          <button
            onClick={onSkip}
            className="text-[11px] font-mono text-neutral-500 hover:text-neutral-300 transition-colors uppercase tracking-wider cursor-pointer"
          >
            Skip Setup
          </button>
        </div>

        {/* Multi-step Progress Segment Bar */}
        <div className="grid grid-cols-4 gap-1 px-4 sm:px-5 pt-3">
          {[1, 2, 3, 4].map(s => (
            <div
              key={s}
              className={`h-1 rounded-full transition-colors duration-300 ${
                s <= step ? 'bg-emerald-400' : 'bg-neutral-850'
              }`}
            />
          ))}
        </div>

        {/* Step Content Body */}
        <div className="p-5 sm:p-7 overflow-y-auto space-y-5 flex-1">
          {/* STEP 1: IDENTITY & UNITS */}
          {step === 1 && (
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-400 font-semibold">
                    System Calibration
                  </span>
                  <h2 className="text-2xl font-bold tracking-tight text-white mt-1">
                    Welcome to ApexFit Pro.
                  </h2>
                  <p className="text-xs text-neutral-400 leading-relaxed mt-1.5">
                    Let’s configure your athletic baseline for overload tracking and performance metrics.
                  </p>
                </div>
                <BrandLogo variant="badge" size="xl" decorative className="border border-white/10 shadow-lg hidden sm:block" />
              </div>

              <div className="space-y-4 pt-1">
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-neutral-400 mb-1.5">
                    Athlete Call-sign / Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Enter athlete name"
                    className="w-full h-11 bg-neutral-950 border border-neutral-800 rounded-xl px-3.5 text-sm font-medium text-white placeholder-neutral-600 focus:border-neutral-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-neutral-400 mb-1.5">
                      Units System
                    </label>
                    <div className="flex bg-neutral-950 p-1 rounded-xl border border-neutral-800">
                      <button
                        type="button"
                        onClick={() => setPreferredUnit('kg')}
                        className={`flex-1 py-1.5 text-xs font-mono font-semibold rounded-lg transition-colors cursor-pointer ${
                          preferredUnit === 'kg' ? 'bg-neutral-800 text-white' : 'text-neutral-500 hover:text-white'
                        }`}
                      >
                        KG (Metric)
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreferredUnit('lb')}
                        className={`flex-1 py-1.5 text-xs font-mono font-semibold rounded-lg transition-colors cursor-pointer ${
                          preferredUnit === 'lb' ? 'bg-neutral-800 text-white' : 'text-neutral-500 hover:text-white'
                        }`}
                      >
                        LB (Imperial)
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-neutral-400 mb-1.5">
                      Bodyweight ({preferredUnit})
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="30"
                      max="300"
                      value={weight}
                      onChange={e => setWeight(parseFloat(e.target.value) || 70)}
                      className="w-full h-11 bg-neutral-950 border border-neutral-800 rounded-xl px-3.5 text-sm font-mono font-medium text-white focus:border-neutral-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: OBJECTIVES & EXPERIENCE */}
          {step === 2 && (
            <div className="space-y-5">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-400 font-semibold">
                  Training Vector
                </span>
                <h2 className="text-2xl font-bold tracking-tight text-white mt-1">
                  Primary Objective.
                </h2>
                <p className="text-xs text-neutral-400 leading-relaxed mt-1.5">
                  Select your current performance priority to fine-tune progressive overload targets.
                </p>
              </div>

              <div className="space-y-2 pt-1">
                {GOALS.map(g => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setSelectedGoal(g.id)}
                    className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                      selectedGoal === g.id
                        ? 'bg-neutral-900 border-neutral-600 text-white shadow-sm'
                        : 'bg-neutral-950 border-neutral-900 text-neutral-400 hover:border-neutral-800'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold text-white">{g.id}</div>
                      <div className="text-[11px] text-neutral-500 mt-0.5 leading-tight">{g.desc}</div>
                    </div>
                    {selectedGoal === g.id && <Check className="w-4 h-4 text-emerald-400 shrink-0 ml-2" />}
                  </button>
                ))}
              </div>

              <div className="pt-2">
                <label className="block text-xs font-mono uppercase tracking-wider text-neutral-400 mb-1.5">
                  Experience Baseline
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['beginner', 'intermediate', 'advanced'] as const).map(lvl => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setExperienceLevel(lvl)}
                      className={`p-2.5 rounded-xl border text-center font-mono capitalize text-xs transition-colors cursor-pointer ${
                        experienceLevel === lvl
                          ? 'bg-white text-black font-semibold'
                          : 'bg-neutral-950 border-neutral-850 text-neutral-400 hover:text-white'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: ROUTINE SPLIT & HARDWARE */}
          {step === 3 && (
            <div className="space-y-5">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-400 font-semibold">
                  Protocol Blueprint
                </span>
                <h2 className="text-2xl font-bold tracking-tight text-white mt-1">
                  Split & Equipment.
                </h2>
                <p className="text-xs text-neutral-400 leading-relaxed mt-1.5">
                  Customize the preloaded training routines and exercise library to your available tools.
                </p>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-mono uppercase tracking-wider text-neutral-400">
                  Target Split Framework
                </label>
                {SPLITS.map(s => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setTrainingStyle(s.id)}
                    className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                      trainingStyle === s.id
                        ? 'bg-neutral-900 border-neutral-600 text-white'
                        : 'bg-neutral-950 border-neutral-900 text-neutral-400 hover:border-neutral-800'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold text-white">{s.id}</div>
                      <div className="text-[11px] text-neutral-500 mt-0.5">{s.desc}</div>
                    </div>
                    {trainingStyle === s.id && <Check className="w-4 h-4 text-emerald-400 shrink-0 ml-2" />}
                  </button>
                ))}
              </div>

              <div className="pt-2">
                <label className="block text-xs font-mono uppercase tracking-wider text-neutral-400 mb-1.5">
                  Available Equipment (Select all that apply)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {EQUIPMENT_OPTIONS.map(eq => {
                    const isSelected = selectedEquipment.includes(eq);
                    return (
                      <button
                        key={eq}
                        type="button"
                        onClick={() => toggleEquipment(eq)}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-mono transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-neutral-800 border-neutral-600 text-white font-medium'
                            : 'bg-neutral-950 border-neutral-900 text-neutral-500 hover:text-neutral-300'
                        }`}
                      >
                        {isSelected ? '✓ ' : '+ '}
                        {eq}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: CALIBRATION COMPLETE */}
          {step === 4 && (
            <div className="space-y-6 text-center py-4">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-neutral-900 border border-neutral-800 flex items-center justify-center text-emerald-400 shadow-[0_0_40px_rgba(52,211,153,0.15)]">
                <ShieldCheck className="w-8 h-8" />
              </div>

              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-400 font-semibold">
                  System Initialized
                </span>
                <h2 className="text-2xl font-bold tracking-tight text-white mt-1">
                  Ready to Train, {name}.
                </h2>
                <p className="text-xs text-neutral-400 max-w-sm mx-auto leading-relaxed mt-2">
                  Your baseline profile is stored. Automated PR detection, progressive overload algorithms, and body anatomy mapping are now armed.
                </p>
              </div>

              <div className="p-4 rounded-2xl border border-neutral-850 bg-neutral-950/80 text-left space-y-2 text-xs font-mono">
                <div className="flex justify-between py-1 border-b border-neutral-900">
                  <span className="text-neutral-500">Athlete</span>
                  <span className="text-white font-semibold">{name}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-neutral-900">
                  <span className="text-neutral-500">Primary Objective</span>
                  <span className="text-neutral-200">{selectedGoal}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-neutral-900">
                  <span className="text-neutral-500">Training Split</span>
                  <span className="text-neutral-200">{trainingStyle}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-neutral-500">Weight & Units</span>
                  <span className="text-neutral-200">{weight} {preferredUnit}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Navigation Buttons */}
        <div className="p-4 sm:p-5 border-t border-neutral-850 bg-[#09090b] flex items-center justify-between gap-3">
          {step > 1 ? (
            <Button
              variant="ghost"
              size="sm"
              icon={<ChevronLeft className="w-4 h-4" />}
              onClick={() => setStep((step - 1) as 1 | 2 | 3 | 4)}
            >
              Back
            </Button>
          ) : (
            <div />
          )}

          {step < 4 ? (
            <Button
              variant="primary"
              size="md"
              className="px-6"
              icon={<ChevronRight className="w-4 h-4 text-black" />}
              onClick={() => setStep((step + 1) as 1 | 2 | 3 | 4)}
            >
              Continue
            </Button>
          ) : (
            <Button
              variant="primary"
              size="md"
              className="w-full sm:w-auto px-8"
              icon={<Sparkles className="w-4 h-4 text-black" />}
              onClick={handleFinish}
            >
              Enter Command Center
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
