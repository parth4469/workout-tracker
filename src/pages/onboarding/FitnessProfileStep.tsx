import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { DifficultyLevel, UserSettings, WeightUnit } from '../../domain/models/workout';
import { convertWeight } from '../../domain/calculations/unitsAndMetrics';
import { ArrowUpRightThin } from '../../components/FeatureIcons';

export interface FitnessProfileStepProps {
  initialSettings: UserSettings;
  onComplete: (profile: Partial<UserSettings>) => void;
  onBack: () => void;
}

const EXPERIENCE_OPTIONS: Array<{ value: DifficultyLevel; label: string; sub: string }> = [
  { value: 'beginner', label: 'Beginner', sub: '< 6 months structured training' },
  { value: 'intermediate', label: 'Intermediate', sub: '6–24 months consistent load' },
  { value: 'advanced', label: 'Advanced', sub: '2+ years progressive programming' },
];

const GOAL_OPTIONS = [
  'Muscle gain',
  'Strength',
  'Fat loss',
  'General fitness',
] as const;

const EQUIPMENT_OPTIONS = [
  'Bodyweight',
  'Dumbbells',
  'Barbell',
  'Pull-up Bar',
  'Cable / Machine',
  'Mat',
] as const;

export const FitnessProfileStep: React.FC<FitnessProfileStepProps> = ({
  initialSettings,
  onComplete,
  onBack,
}) => {
  const [age, setAge] = useState<string>(String(initialSettings.age ?? 26));
  const [heightUnit, setHeightUnit] = useState<'cm' | 'ft'>('cm');
  const [heightCmInput, setHeightCmInput] = useState<string>(String(initialSettings.height ?? 175));
  const [heightFtInput, setHeightFtInput] = useState<string>('5');
  const [heightInInput, setHeightInInput] = useState<string>('9');

  const [weightUnit, setWeightUnit] = useState<WeightUnit>(initialSettings.preferredUnit || 'kg');
  const [weightInput, setWeightInput] = useState<string>(String(initialSettings.weight ?? 70));

  const [experienceLevel, setExperienceLevel] = useState<DifficultyLevel>(
    initialSettings.experienceLevel || 'intermediate'
  );
  const [primaryGoal, setPrimaryGoal] = useState<string>(
    initialSettings.fitnessGoals?.[0] || 'Strength'
  );
  const [weeklyTarget, setWeeklyTarget] = useState<number>(initialSettings.weeklyWorkoutTarget || 3);
  const [equipment, setEquipment] = useState<string[]>(
    initialSettings.availableEquipment?.length
      ? initialSettings.availableEquipment
      : ['Bodyweight', 'Dumbbells', 'Mat']
  );
  const [error, setError] = useState<string | null>(null);

  const handleHeightUnitToggle = (nextUnit: 'cm' | 'ft') => {
    if (nextUnit === heightUnit) return;
    if (nextUnit === 'ft') {
      const cm = Number(heightCmInput) || 175;
      const totalInches = Math.round(cm / 2.54);
      setHeightFtInput(String(Math.floor(totalInches / 12)));
      setHeightInInput(String(totalInches % 12));
    } else {
      const ft = Number(heightFtInput) || 5;
      const inches = Number(heightInInput) || 9;
      setHeightCmInput(String(Math.round((ft * 12 + inches) * 2.54)));
    }
    setHeightUnit(nextUnit);
  };

  const handleWeightUnitToggle = (nextUnit: WeightUnit) => {
    if (nextUnit === weightUnit) return;
    const currentVal = Number(weightInput);
    if (Number.isFinite(currentVal) && currentVal > 0) {
      setWeightInput(String(convertWeight(currentVal, weightUnit, nextUnit, 1)));
    }
    setWeightUnit(nextUnit);
  };

  const toggleEquipment = (item: string) => {
    setEquipment((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedAge = Number(age);
    if (!Number.isFinite(parsedAge) || parsedAge < 13 || parsedAge > 100) {
      setError('Enter a realistic age between 13 and 100.');
      return;
    }

    const parsedHeightCm =
      heightUnit === 'cm'
        ? Number(heightCmInput)
        : Math.round(((Number(heightFtInput) || 0) * 12 + (Number(heightInInput) || 0)) * 2.54);

    if (!Number.isFinite(parsedHeightCm) || parsedHeightCm < 100 || parsedHeightCm > 250) {
      setError('Enter a valid height (100–250 cm).');
      return;
    }

    const parsedWeight = Number(weightInput);
    const minW = weightUnit === 'kg' ? 30 : 66;
    const maxW = weightUnit === 'kg' ? 250 : 550;
    if (!Number.isFinite(parsedWeight) || parsedWeight < minW || parsedWeight > maxW) {
      setError(`Enter a valid weight (${minW}–${maxW} ${weightUnit}).`);
      return;
    }

    onComplete({
      age: Math.round(parsedAge),
      height: Math.round(parsedHeightCm),
      weight: Math.round(parsedWeight * 10) / 10,
      preferredUnit: weightUnit,
      experienceLevel,
      fitnessGoals: [primaryGoal],
      weeklyWorkoutTarget: weeklyTarget,
      availableEquipment: equipment.length > 0 ? equipment : ['Bodyweight'],
      hasCompletedOnboarding: true,
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {/* Compact Biometrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label htmlFor="cal-age" className="block text-[11px] uppercase tracking-[0.18em] text-[var(--text-muted)] mb-1.5">
            Age
          </label>
          <input
            id="cal-age"
            type="number"
            min={13}
            max={100}
            value={age}
            onChange={(e) => setAge(e.target.value)}
            className="w-full tabular-nums rounded-[10px] bg-[#0b0b0a] border border-white/15 px-3 py-2 text-[14px] text-[#f2f1ed] focus:border-white/50 focus:outline-none"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="cal-height" className="text-[11px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
              Height
            </label>
            <div className="inline-flex rounded-md bg-white/[0.05] p-0.5 text-[10.5px]">
              <button
                type="button"
                onClick={() => handleHeightUnitToggle('cm')}
                className={`px-1.5 py-0.5 rounded ${heightUnit === 'cm' ? 'bg-white/20 text-white' : 'text-[var(--text-muted)]'}`}
              >
                cm
              </button>
              <button
                type="button"
                onClick={() => handleHeightUnitToggle('ft')}
                className={`px-1.5 py-0.5 rounded ${heightUnit === 'ft' ? 'bg-white/20 text-white' : 'text-[var(--text-muted)]'}`}
              >
                ft
              </button>
            </div>
          </div>
          {heightUnit === 'cm' ? (
            <input
              id="cal-height"
              type="number"
              min={100}
              max={250}
              value={heightCmInput}
              onChange={(e) => setHeightCmInput(e.target.value)}
              className="w-full tabular-nums rounded-[10px] bg-[#0b0b0a] border border-white/15 px-3 py-2 text-[14px] text-[#f2f1ed] focus:border-white/50 focus:outline-none"
            />
          ) : (
            <div className="grid grid-cols-2 gap-1.5">
              <input
                id="cal-height"
                type="number"
                aria-label="Feet"
                min={3}
                max={8}
                value={heightFtInput}
                onChange={(e) => setHeightFtInput(e.target.value)}
                className="w-full tabular-nums rounded-[10px] bg-[#0b0b0a] border border-white/15 px-2.5 py-2 text-[14px] text-[#f2f1ed] focus:border-white/50 focus:outline-none"
              />
              <input
                type="number"
                aria-label="Inches"
                min={0}
                max={11}
                value={heightInInput}
                onChange={(e) => setHeightInInput(e.target.value)}
                className="w-full tabular-nums rounded-[10px] bg-[#0b0b0a] border border-white/15 px-2.5 py-2 text-[14px] text-[#f2f1ed] focus:border-white/50 focus:outline-none"
              />
            </div>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="cal-weight" className="text-[11px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
              Weight
            </label>
            <div className="inline-flex rounded-md bg-white/[0.05] p-0.5 text-[10.5px]">
              <button
                type="button"
                onClick={() => handleWeightUnitToggle('kg')}
                className={`px-1.5 py-0.5 rounded ${weightUnit === 'kg' ? 'bg-white/20 text-white' : 'text-[var(--text-muted)]'}`}
              >
                kg
              </button>
              <button
                type="button"
                onClick={() => handleWeightUnitToggle('lb')}
                className={`px-1.5 py-0.5 rounded ${weightUnit === 'lb' ? 'bg-white/20 text-white' : 'text-[var(--text-muted)]'}`}
              >
                lb
              </button>
            </div>
          </div>
          <input
            id="cal-weight"
            type="number"
            step="0.5"
            value={weightInput}
            onChange={(e) => setWeightInput(e.target.value)}
            className="w-full tabular-nums rounded-[10px] bg-[#0b0b0a] border border-white/15 px-3 py-2 text-[14px] text-[#f2f1ed] focus:border-white/50 focus:outline-none"
          />
        </div>
      </div>

      {/* Training Experience */}
      <div>
        <span className="block text-[11px] uppercase tracking-[0.18em] text-[var(--text-muted)] mb-2">
          Training Experience
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {EXPERIENCE_OPTIONS.map((opt) => {
            const active = experienceLevel === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setExperienceLevel(opt.value)}
                className={`text-left rounded-[10px] border px-3 py-2.5 transition-colors min-h-[44px] ${
                  active
                    ? 'bg-white/[0.09] border-white/45 text-[#f6f5f2]'
                    : 'bg-[#0b0b0a] border-white/10 text-[var(--text-secondary)] hover:border-white/25'
                }`}
              >
                <div className="text-[13px] font-medium">{opt.label}</div>
                <div className="text-[11px] font-light text-[var(--text-muted)] mt-0.5 leading-tight">
                  {opt.sub}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Primary Fitness Goal */}
      <div>
        <span className="block text-[11px] uppercase tracking-[0.18em] text-[var(--text-muted)] mb-2">
          Primary Goal
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {GOAL_OPTIONS.map((goal) => {
            const active = primaryGoal === goal;
            return (
              <button
                key={goal}
                type="button"
                onClick={() => setPrimaryGoal(goal)}
                className={`rounded-[10px] border px-3 py-2 text-[12.5px] font-medium transition-colors min-h-[40px] ${
                  active
                    ? 'bg-[#eae8e1] border-[#eae8e1] text-[#0a0a09]'
                    : 'bg-[#0b0b0a] border-white/10 text-[var(--text-secondary)] hover:border-white/25'
                }`}
              >
                {goal}
              </button>
            );
          })}
        </div>
      </div>

      {/* Optional: Weekly Days & Available Equipment */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-1">
        <div className="sm:col-span-4">
          <span className="block text-[11px] uppercase tracking-[0.18em] text-[var(--text-muted)] mb-1.5">
            Days / Week (Opt.)
          </span>
          <div className="flex gap-1">
            {[2, 3, 4, 5, 6].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setWeeklyTarget(d)}
                className={`flex-1 py-1.5 rounded-[8px] border text-[12.5px] tabular-nums transition-colors ${
                  weeklyTarget === d
                    ? 'bg-white/15 border-white/45 text-white font-medium'
                    : 'bg-[#0b0b0a] border-white/10 text-[var(--text-muted)]'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        <div className="sm:col-span-8">
          <span className="block text-[11px] uppercase tracking-[0.18em] text-[var(--text-muted)] mb-1.5">
            Available Equipment (Opt.)
          </span>
          <div className="flex flex-wrap gap-1.5">
            {EQUIPMENT_OPTIONS.map((item) => {
              const selected = equipment.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleEquipment(item)}
                  className={`px-2.5 py-1 rounded-full border text-[11.5px] transition-colors ${
                    selected
                      ? 'bg-white/12 border-white/40 text-[#f2f1ed]'
                      : 'bg-[#0b0b0a] border-white/10 text-[var(--text-muted)]'
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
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

        <button
          type="submit"
          className="kinetic-cta-solid inline-flex items-center gap-2 rounded-full bg-[#eae8e1] px-5 py-2.5 text-[13.5px] font-medium text-[#0a0a09] min-h-[42px]"
        >
          <span>Enter Performance Desk</span>
          <ArrowUpRightThin className="kinetic-arrow w-3.5 h-3.5 text-[#0a0a09]" />
        </button>
      </div>
    </form>
  );
};
