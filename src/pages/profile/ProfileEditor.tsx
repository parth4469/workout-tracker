import React, { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { DifficultyLevel, UserSettings, WeightUnit } from '../../domain/models/workout';
import { convertWeight } from '../../domain/calculations/unitsAndMetrics';
import { KineticTile } from '../../components/kinetic';

const EXPERIENCE_LEVELS: Array<{ value: DifficultyLevel; label: string }> = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

const GOALS = ['Muscle gain', 'Strength', 'Fat loss', 'General fitness'] as const;

export interface ProfileEditorProps {
  settings: UserSettings;
  onSaveProfile: (patch: Partial<UserSettings>) => void;
}

export const ProfileEditor: React.FC<ProfileEditorProps> = ({ settings, onSaveProfile }) => {
  const [name, setName] = useState(settings.name);
  const [age, setAge] = useState(String(settings.age ?? 28));
  const [height, setHeight] = useState(String(settings.height ?? 175));
  const [weight, setWeight] = useState(String(settings.weight ?? 70));
  const [unit, setUnit] = useState<WeightUnit>(settings.preferredUnit || 'kg');
  const [experienceLevel, setExperienceLevel] = useState<DifficultyLevel>(
    settings.experienceLevel || 'intermediate'
  );
  const [goal, setGoal] = useState(settings.fitnessGoals?.[0] || 'Strength');
  const [weeklyTarget, setWeeklyTarget] = useState(settings.weeklyWorkoutTarget || 3);
  const [restSeconds, setRestSeconds] = useState(String(settings.defaultRestTime ?? 60));
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  // Synchronize editor fields if active session switches (Personal <-> Guest)
  useEffect(() => {
    setName(settings.name);
    setAge(String(settings.age ?? 28));
    setHeight(String(settings.height ?? 175));
    setWeight(String(settings.weight ?? 70));
    setUnit(settings.preferredUnit || 'kg');
    setExperienceLevel(settings.experienceLevel || 'intermediate');
    setGoal(settings.fitnessGoals?.[0] || 'Strength');
    setWeeklyTarget(settings.weeklyWorkoutTarget || 3);
    setRestSeconds(String(settings.defaultRestTime ?? 60));
    setSavedNotice(false);
    setError(null);
  }, [settings]);

  const handleUnitChange = (nextUnit: WeightUnit) => {
    if (nextUnit === unit) return;
    const numericW = Number(weight);
    if (Number.isFinite(numericW) && numericW > 0) {
      setWeight(String(convertWeight(numericW, unit, nextUnit, 1)));
    }
    setUnit(nextUnit);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedNotice(false);

    if (name.trim().length < 2) {
      setError('Name must be at least 2 characters.');
      return;
    }

    const parsedAge = Number(age);
    if (!Number.isFinite(parsedAge) || parsedAge < 13 || parsedAge > 100) {
      setError('Age must be between 13 and 100.');
      return;
    }

    const parsedHeight = Number(height);
    if (!Number.isFinite(parsedHeight) || parsedHeight < 100 || parsedHeight > 250) {
      setError('Height must be between 100 and 250 cm.');
      return;
    }

    const parsedWeight = Number(weight);
    const minW = unit === 'kg' ? 30 : 66;
    const maxW = unit === 'kg' ? 250 : 550;
    if (!Number.isFinite(parsedWeight) || parsedWeight < minW || parsedWeight > maxW) {
      setError(`Weight must be between ${minW} and ${maxW} ${unit}.`);
      return;
    }

    const parsedRest = Math.min(300, Math.max(15, Math.round(Number(restSeconds) || 60)));

    onSaveProfile({
      name: name.trim(),
      age: Math.round(parsedAge),
      height: Math.round(parsedHeight),
      weight: Math.round(parsedWeight * 10) / 10,
      preferredUnit: unit,
      experienceLevel,
      fitnessGoals: [goal],
      weeklyWorkoutTarget: weeklyTarget,
      defaultRestTime: parsedRest,
    });

    setSavedNotice(true);
  };

  return (
    <KineticTile
      tileId="profile.athlete-identity"
      layoutId="spatial-profile.athlete-identity"
      slotRole="primary"
      surface="graphite"
      elevation="front"
      rim="bright"
      specularBloom
      entranceIndex={0}
      className="lg:col-span-7"
      contentClassName="p-5 sm:p-7"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <span className="text-[10.5px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
              ATHLETE CALIBRATION
            </span>
            <h2 className="text-[1.4rem] font-normal text-[#f3f2ee] mt-1">
              Personal & Training Profile
            </h2>
          </div>

          <div className="inline-flex rounded-full bg-white/[0.05] p-1 border border-white/10">
            <button
              type="button"
              onClick={() => handleUnitChange('kg')}
              className={`px-3 py-1 rounded-full text-[11.5px] font-medium transition-colors ${
                unit === 'kg' ? 'bg-[#eae8e1] text-[#0a0a09]' : 'text-[var(--text-muted)]'
              }`}
            >
              KG
            </button>
            <button
              type="button"
              onClick={() => handleUnitChange('lb')}
              className={`px-3 py-1 rounded-full text-[11.5px] font-medium transition-colors ${
                unit === 'lb' ? 'bg-[#eae8e1] text-[#0a0a09]' : 'text-[var(--text-muted)]'
              }`}
            >
              LB
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label htmlFor="prof-name" className="block text-[11px] uppercase tracking-[0.18em] text-[var(--text-muted)] mb-1.5">
              Athlete Name
            </label>
            <input
              id="prof-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-[10px] bg-[#0b0b0a] border border-white/15 px-3.5 py-2.5 text-[14px] text-[#f2f1ed] focus:border-white/50 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="prof-age" className="block text-[11px] uppercase tracking-[0.18em] text-[var(--text-muted)] mb-1.5">
              Age (yrs)
            </label>
            <input
              id="prof-age"
              type="number"
              inputMode="numeric"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className="w-full min-h-[44px] tabular-nums rounded-[10px] bg-[#0b0b0a] border border-white/15 px-3.5 py-2.5 text-[16px] sm:text-[14px] text-[#f2f1ed] focus:border-white/50 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="prof-height" className="block text-[11px] uppercase tracking-[0.18em] text-[var(--text-muted)] mb-1.5">
              Height (cm)
            </label>
            <input
              id="prof-height"
              type="number"
              inputMode="numeric"
              value={height}
              onChange={(e) => setHeight(e.target.value)}
              className="w-full min-h-[44px] tabular-nums rounded-[10px] bg-[#0b0b0a] border border-white/15 px-3.5 py-2.5 text-[16px] sm:text-[14px] text-[#f2f1ed] focus:border-white/50 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="prof-weight" className="block text-[11px] uppercase tracking-[0.18em] text-[var(--text-muted)] mb-1.5">
              Current Weight ({unit})
            </label>
            <input
              id="prof-weight"
              type="number"
              inputMode="decimal"
              step="0.5"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              className="w-full min-h-[44px] tabular-nums rounded-[10px] bg-[#0b0b0a] border border-white/15 px-3.5 py-2.5 text-[16px] sm:text-[14px] text-[#f2f1ed] focus:border-white/50 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="prof-rest" className="block text-[11px] uppercase tracking-[0.18em] text-[var(--text-muted)] mb-1.5">
              Default Rest (sec)
            </label>
            <input
              id="prof-rest"
              type="number"
              inputMode="numeric"
              min={15}
              max={300}
              value={restSeconds}
              onChange={(e) => setRestSeconds(e.target.value)}
              className="w-full min-h-[44px] tabular-nums rounded-[10px] bg-[#0b0b0a] border border-white/15 px-3.5 py-2.5 text-[16px] sm:text-[14px] text-[#f2f1ed] focus:border-white/50 focus:outline-none"
            />
          </div>
        </div>

        {/* Experience Level */}
        <div>
          <span className="block text-[11px] uppercase tracking-[0.18em] text-[var(--text-muted)] mb-2">
            Experience Level
          </span>
          <div className="grid grid-cols-3 gap-2">
            {EXPERIENCE_LEVELS.map((lvl) => (
              <button
                key={lvl.value}
                type="button"
                onClick={() => setExperienceLevel(lvl.value)}
                className={`rounded-[10px] border py-2 px-3 text-[12.5px] font-medium transition-colors min-h-[40px] ${
                  experienceLevel === lvl.value
                    ? 'bg-white/15 border-white/45 text-[#f3f2ee]'
                    : 'bg-[#0b0b0a] border-white/10 text-[var(--text-muted)]'
                }`}
              >
                {lvl.label}
              </button>
            ))}
          </div>
        </div>

        {/* Fitness Goal */}
        <div>
          <span className="block text-[11px] uppercase tracking-[0.18em] text-[var(--text-muted)] mb-2">
            Primary Goal
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {GOALS.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGoal(g)}
                className={`rounded-[10px] border py-2 px-2.5 text-[12.5px] font-medium transition-colors min-h-[40px] ${
                  goal === g
                    ? 'bg-[#eae8e1] border-[#eae8e1] text-[#0a0a09]'
                    : 'bg-[#0b0b0a] border-white/10 text-[var(--text-secondary)]'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        {/* Weekly Target Days */}
        <div>
          <span className="block text-[11px] uppercase tracking-[0.18em] text-[var(--text-muted)] mb-2">
            Weekly Training Target
          </span>
          <div className="flex gap-2">
            {[2, 3, 4, 5, 6].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setWeeklyTarget(d)}
                className={`flex-1 py-2 rounded-[10px] border text-[13px] tabular-nums transition-colors ${
                  weeklyTarget === d
                    ? 'bg-white/15 border-white/45 text-white font-medium'
                    : 'bg-[#0b0b0a] border-white/10 text-[var(--text-muted)]'
                }`}
              >
                {d}d
              </button>
            ))}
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

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
          <div className="text-[12px]">
            {savedNotice ? (
              <span className="inline-flex items-center gap-1.5 text-[var(--signal-active)]">
                <Check className="w-4 h-4" />
                <span>Saved & synchronized across KINETIC</span>
              </span>
            ) : (
              <span className="text-[var(--text-subtle)]">
                Weight edits automatically preserve measurement history.
              </span>
            )}
          </div>

          <button
            type="submit"
            className="kinetic-cta-solid rounded-full bg-[#eae8e1] px-5 py-2.5 text-[13.5px] font-medium text-[#0a0a09] min-h-[42px]"
          >
            Save changes
          </button>
        </div>
      </form>
    </KineticTile>
  );
};
