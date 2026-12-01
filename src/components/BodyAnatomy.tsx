import React, { useState, useId, useMemo } from 'react';
import {
  AnatomicalMuscle,
  MuscleIntensity,
  MuscleActivationLevel,
  WorkoutAnatomySummary,
} from '../types/workout';
import { ANATOMICAL_MUSCLES } from '../services/anatomyEngine';
import { Activity, Target } from 'lucide-react';

export interface BodyAnatomyProps {
  /**
   * Active muscle activations mapped by muscle ID
   */
  activationMap?: Partial<Record<AnatomicalMuscle, MuscleActivationLevel>>;
  /**
   * Optional full workout summary for volume telemetry
   */
  summary?: WorkoutAnatomySummary;
  /**
   * List of primary muscles (if activationMap is not provided)
   */
  primaryMuscles?: AnatomicalMuscle[];
  /**
   * List of secondary muscles (if activationMap is not provided)
   */
  secondaryMuscles?: AnatomicalMuscle[];
  /**
   * Display mode:
   * - 'interactive': Biomechanics studio with Front/Back toggle, muscle telemetry & chain balance
   * - 'report': Dual Anterior/Posterior side-by-side map for Finish Workout report
   * - 'compact': Minimal preview thumbnail for exercise cards
   */
  mode?: 'interactive' | 'report' | 'compact';
  /**
   * Default view to display if not dual
   */
  initialView?: 'front' | 'back';
  /**
   * Interactive callback when user taps a muscle
   */
  onSelectMuscle?: (muscle: AnatomicalMuscle) => void;
  className?: string;
}

export const BodyAnatomy: React.FC<BodyAnatomyProps> = ({
  activationMap,
  summary,
  primaryMuscles = [],
  secondaryMuscles = [],
  mode = 'interactive',
  initialView = 'front',
  onSelectMuscle,
  className = '',
}) => {
  const [activeView, setActiveView] = useState<'front' | 'back'>(initialView);
  const [selectedMuscle, setSelectedMuscle] = useState<AnatomicalMuscle | null>(null);
  const [hoveredMuscle, setHoveredMuscle] = useState<AnatomicalMuscle | null>(null);
  const componentId = useId().replace(/:/g, '');

  const getMuscleStatus = (
    muscleId: AnatomicalMuscle
  ): {
    isActive: boolean;
    isPrimary: boolean;
    level: MuscleIntensity;
    score: number;
    sets: number;
  } => {
    if (activationMap && activationMap[muscleId]) {
      const act = activationMap[muscleId]!;
      return {
        isActive: act.score > 0 || act.isPrimary,
        isPrimary: act.isPrimary,
        level: act.level,
        score: act.score,
        sets: act.setsCount,
      };
    }

    const isPrimary = primaryMuscles.includes(muscleId);
    const isSecondary = secondaryMuscles.includes(muscleId);
    const isActive = isPrimary || isSecondary;

    return {
      isActive,
      isPrimary,
      level: isPrimary ? 'high' : isSecondary ? 'medium' : 'low',
      score: isPrimary ? 100 : isSecondary ? 50 : 0,
      sets: isPrimary ? 3 : isSecondary ? 1 : 0,
    };
  };

  const activeMusclesList = useMemo(() => {
    return Object.keys(ANATOMICAL_MUSCLES)
      .map(key => {
        const id = key as AnatomicalMuscle;
        const status = getMuscleStatus(id);
        return { id, meta: ANATOMICAL_MUSCLES[id], status };
      })
      .filter(item => item.status.isActive)
      .sort((a, b) => b.status.score - a.status.score);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activationMap, primaryMuscles, secondaryMuscles]);

  const chainBalance = useMemo(() => {
    const totals = { upper: 0, core: 0, lower: 0 };
    activeMusclesList.forEach(item => {
      totals[item.meta.region] += Math.max(10, item.status.score);
    });
    const sum = totals.upper + totals.core + totals.lower;
    if (sum === 0) return { upper: 0, core: 0, lower: 0 };
    return {
      upper: Math.round((totals.upper / sum) * 100),
      core: Math.round((totals.core / sum) * 100),
      lower: Math.round((totals.lower / sum) * 100),
    };
  }, [activeMusclesList]);

  // Default telemetry target: hovered -> clicked -> highest activated muscle -> chest/lats
  const inspectedMuscle: AnatomicalMuscle =
    hoveredMuscle ||
    selectedMuscle ||
    activeMusclesList[0]?.id ||
    (activeView === 'front' ? 'chest' : 'lats');

  const inspectedInfo = ANATOMICAL_MUSCLES[inspectedMuscle];
  const inspectedStatus = getMuscleStatus(inspectedMuscle);

  const getFill = (muscleId: AnatomicalMuscle) => {
    const status = getMuscleStatus(muscleId);
    const isFocused = hoveredMuscle === muscleId || selectedMuscle === muscleId;

    if (isFocused) {
      return status.isActive
        ? `url(#active-focus-${componentId})`
        : `url(#inactive-focus-${componentId})`;
    }
    if (!status.isActive) {
      return `url(#resting-muscle-${componentId})`;
    }
    if (status.isPrimary) {
      return status.level === 'high'
        ? `url(#primary-high-${componentId})`
        : `url(#primary-mid-${componentId})`;
    }
    return `url(#secondary-muscle-${componentId})`;
  };

  const getStroke = (muscleId: AnatomicalMuscle) => {
    const status = getMuscleStatus(muscleId);
    const isFocused = hoveredMuscle === muscleId || selectedMuscle === muscleId;
    if (isFocused) return 'rgba(255, 255, 255, 0.9)';
    if (!status.isActive) return 'rgba(255, 255, 255, 0.1)';
    if (status.isPrimary) return 'rgba(110, 231, 183, 0.78)';
    return 'rgba(52, 211, 153, 0.42)';
  };

  const getMuscleFilter = (muscleId: AnatomicalMuscle) => {
    const status = getMuscleStatus(muscleId);
    const isFocused = hoveredMuscle === muscleId || selectedMuscle === muscleId;
    if ((status.isActive && status.isPrimary) || isFocused) {
      return `url(#emerald-aura-${componentId})`;
    }
    return undefined;
  };

  const handleMuscleSelect = (muscleId: AnatomicalMuscle) => {
    setSelectedMuscle(prev => (prev === muscleId ? null : muscleId));
    if (onSelectMuscle) onSelectMuscle(muscleId);
  };

  const bindMuscleHandlers = (muscleId: AnatomicalMuscle, label: string) => ({
    className:
      'cursor-pointer transition-[opacity,filter] duration-150 focus:outline-none',
    onMouseEnter: () => setHoveredMuscle(muscleId),
    onMouseLeave: () => setHoveredMuscle(null),
    onClick: () => handleMuscleSelect(muscleId),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleMuscleSelect(muscleId);
      }
    },
    role: 'button' as const,
    tabIndex: 0,
    'aria-label': label,
  });

  const renderSvgDefs = (suffix: string) => (
    <defs>
      {/* Subtle 3D silhouette under-body gradient */}
      <linearGradient id={`body-shell-${suffix}-${componentId}`} x1="50%" y1="0%" x2="50%" y2="100%">
        <stop offset="0%" stopColor="#14161a" />
        <stop offset="45%" stopColor="#0e1014" />
        <stop offset="100%" stopColor="#08090c" />
      </linearGradient>

      {/* Resting sculpted muscle fiber relief */}
      <linearGradient id={`resting-muscle-${componentId}`} x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor="#23262d" />
        <stop offset="55%" stopColor="#17191e" />
        <stop offset="100%" stopColor="#101216" />
      </linearGradient>

      {/* Focused resting hover/tap */}
      <linearGradient id={`inactive-focus-${componentId}`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#3c414d" />
        <stop offset="100%" stopColor="#24272f" />
      </linearGradient>

      {/* Primary High Stimulus Emerald Gradient */}
      <linearGradient id={`primary-high-${componentId}`} x1="10%" y1="0%" x2="90%" y2="100%">
        <stop offset="0%" stopColor="#6ee7b7" />
        <stop offset="45%" stopColor="#10b981" />
        <stop offset="100%" stopColor="#047857" />
      </linearGradient>

      {/* Primary Moderate Stimulus */}
      <linearGradient id={`primary-mid-${componentId}`} x1="10%" y1="0%" x2="90%" y2="100%">
        <stop offset="0%" stopColor="#34d399" stopOpacity="0.88" />
        <stop offset="100%" stopColor="#059669" stopOpacity="0.88" />
      </linearGradient>

      {/* Secondary Synergist Activation */}
      <linearGradient id={`secondary-muscle-${componentId}`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#34d399" stopOpacity="0.42" />
        <stop offset="100%" stopColor="#065f46" stopOpacity="0.34" />
      </linearGradient>

      {/* Focused active highlight */}
      <linearGradient id={`active-focus-${componentId}`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ecfdf5" />
        <stop offset="55%" stopColor="#6ee7b7" />
        <stop offset="100%" stopColor="#10b981" />
      </linearGradient>

      {/* Subtle sports-science aura glow */}
      <filter id={`emerald-aura-${componentId}`} x="-18%" y="-18%" width="136%" height="136%">
        <feDropShadow dx="0" dy="0" stdDeviation="2.6" floodColor="#10b981" floodOpacity="0.42" />
      </filter>
    </defs>
  );

  // ===========================================================================
  // ANTERIOR ATHLETIC MUSCULAR ARCHITECTURE (280 x 540 high-precision coordinate system)
  // ===========================================================================
  const renderFrontAnatomy = (sizeClass = 'w-full max-w-[230px] h-[340px] sm:h-[395px]') => (
    <svg
      viewBox="0 0 280 540"
      className={`${sizeClass} select-none`}
      preserveAspectRatio="xMidYMid meet"
      aria-label="Anterior Athletic Muscular Anatomy"
    >
      {renderSvgDefs('front')}

      {/* Subtle Diagnostic Axis & Calibration Guides */}
      <line x1="140" y1="12" x2="140" y2="528" stroke="rgba(255,255,255,0.035)" strokeWidth="0.8" strokeDasharray="3 5" />
      <ellipse cx="140" cy="516" rx="52" ry="7" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.06)" strokeWidth="0.7" />

      {/* True Athletic Full-Body Silhouette Underlay (Broad shoulder-to-waist taper, realistic limbs & stance) */}
      <path
        d="M140 16
           C128 16 121 25 121 38
           C121 48 125 56 129 61
           L128 73
           C115 79 94 84 79 90
           C68 95 62 104 60 116
           C57 129 54 146 53 162
           C46 181 39 204 35 227
           C33 237 30 247 26 258
           C24 265 25 273 29 278
           C32 281 36 280 38 275
           L44 261
           C46 254 48 247 51 240
           C57 224 64 205 68 188
           C72 174 75 159 77 146
           C79 162 84 185 88 205
           C91 219 92 232 90 245
           C82 269 79 298 81 325
           C82 341 86 355 89 366
           C87 380 82 399 84 422
           C85 440 90 457 93 472
           L89 494
           C87 503 85 510 89 514
           C93 517 104 516 107 511
           C109 506 108 494 108 482
           C111 464 116 443 117 422
           C119 401 118 380 118 367
           C123 347 126 318 126 293
           L135 268
           L140 264
           L145 268
           L154 293
           C154 318 157 347 162 367
           C162 380 161 401 163 422
           C164 443 169 464 172 482
           C172 494 171 506 173 511
           C176 516 187 517 191 514
           C195 510 193 503 191 494
           L187 472
           C190 457 195 440 196 422
           C198 399 193 380 191 366
           C194 355 198 341 199 325
           C201 298 198 269 190 245
           C188 232 189 219 192 205
           C196 185 201 162 203 146
           C205 159 208 174 212 188
           C216 205 223 224 229 240
           C232 247 234 254 236 261
           L242 275
           C244 280 248 281 251 278
           C255 273 256 265 254 258
           C250 247 247 237 245 227
           C241 204 234 181 227 162
           C226 146 223 129 220 116
           C218 104 212 95 201 90
           C186 84 165 79 152 73
           L151 61
           C155 56 159 48 159 38
           C159 25 152 16 140 16 Z"
        fill={`url(#body-shell-front-${componentId})`}
        stroke="rgba(255,255,255,0.12)"
        strokeWidth="1.15"
      />

      {/* Cranium, Jawline & Sternocleidomastoid Neck Fascia */}
      <path
        d="M140 19 C130 19 123 26 123 37 C123 47 129 56 135 59 L145 59 C151 56 157 47 157 37 C157 26 150 19 140 19 Z"
        fill="#15171c"
        stroke="rgba(255,255,255,0.08)"
        strokeWidth="0.9"
      />
      {/* Upper Trap & Neck Collar Slopes + Clavicle Arch */}
      <path d="M129 61 L126 78 L140 87 L154 78 L151 61" fill="none" stroke="rgba(255,255,255,0.11)" strokeWidth="0.85" />
      <path d="M132 62 Q137 76 140 87 Q143 76 148 62" fill="none" stroke="rgba(255,255,255,0.13)" strokeWidth="0.9" />
      <path d="M84 91 C102 88 122 86 138 89" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
      <path d="M196 91 C178 88 158 86 142 89" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />

      {/* Subtle Upper Trapezius Front Collar Contour */}
      <path d="M126 77 C115 80 100 84 89 88 C104 86 120 84 128 84 Z" fill="#181b21" stroke="rgba(255,255,255,0.07)" strokeWidth="0.7" />
      <path d="M154 77 C165 80 180 84 191 88 C176 86 160 84 152 84 Z" fill="#181b21" stroke="rgba(255,255,255,0.07)" strokeWidth="0.7" />

      {/* 1. PECTORALIS MAJOR (Clavicular & Sternocostal Fan Architecture) */}
      <g filter={getMuscleFilter('chest')} {...bindMuscleHandlers('chest', 'Chest / Pectoralis Major')}>
        {/* Left Pectoral */}
        <path
          d="M137 92 C125 90 105 91 90 95 C85 103 82 117 85 130 C96 141 118 144 136 138 C138 125 138 106 137 92 Z"
          fill={getFill('chest')}
          stroke={getStroke('chest')}
          strokeWidth="1.15"
        />
        <path d="M136 105 C120 105 101 107 87 111" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="0.7" />
        {/* Right Pectoral */}
        <path
          d="M143 92 C155 90 175 91 190 95 C195 103 198 117 195 130 C184 141 162 144 144 138 C142 125 142 106 143 92 Z"
          fill={getFill('chest')}
          stroke={getStroke('chest')}
          strokeWidth="1.15"
        />
        <path d="M144 105 C160 105 179 107 193 111" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="0.7" />
      </g>

      {/* 2. ANTERIOR & LATERAL DELTOIDS (Sculpted Multi-Head Shoulder Caps) */}
      <g filter={getMuscleFilter('front_delts')} {...bindMuscleHandlers('front_delts', 'Front Deltoids')}>
        {/* Left Deltoid */}
        <path
          d="M86 91 C74 93 64 101 61 113 C58 126 62 137 70 142 C76 136 81 124 85 112 C87 104 88 97 86 91 Z"
          fill={getFill('front_delts')}
          stroke={getStroke('front_delts')}
          strokeWidth="1.15"
        />
        <path d="M77 95 C72 108 68 122 68 136" fill="none" stroke="rgba(255,255,255,0.13)" strokeWidth="0.75" />
        {/* Right Deltoid */}
        <path
          d="M194 91 C206 93 216 101 219 113 C222 126 218 137 210 142 C204 136 199 124 195 112 C193 104 192 97 194 91 Z"
          fill={getFill('front_delts')}
          stroke={getStroke('front_delts')}
          strokeWidth="1.15"
        />
        <path d="M203 95 C208 108 212 122 212 136" fill="none" stroke="rgba(255,255,255,0.13)" strokeWidth="0.75" />
      </g>

      {/* 3. BICEPS BRACHII & BRACHIALIS (Contoured Upper Arm Belly) */}
      <g filter={getMuscleFilter('biceps')} {...bindMuscleHandlers('biceps', 'Biceps Brachii')}>
        {/* Left Biceps */}
        <path
          d="M68 144 C60 149 56 161 55 174 C55 184 58 193 63 196 C69 194 74 182 76 168 C77 156 74 148 68 144 Z"
          fill={getFill('biceps')}
          stroke={getStroke('biceps')}
          strokeWidth="1.1"
        />
        <path d="M67 148 C65 162 63 177 63 191" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="0.7" />
        {/* Right Biceps */}
        <path
          d="M212 144 C220 149 224 161 225 174 C225 184 222 193 217 196 C211 194 206 182 204 168 C203 156 206 148 212 144 Z"
          fill={getFill('biceps')}
          stroke={getStroke('biceps')}
          strokeWidth="1.1"
        />
        <path d="M213 148 C215 162 217 177 217 191" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="0.7" />
      </g>

      {/* 4. FOREARMS / BRACHIORADIALIS & FLEXORS */}
      <g filter={getMuscleFilter('forearms')} {...bindMuscleHandlers('forearms', 'Forearms / Brachioradialis')}>
        {/* Left Forearm */}
        <path
          d="M54 196 C46 206 41 223 39 239 C38 248 40 255 44 256 C49 253 54 240 59 225 C63 212 63 200 59 195 Z"
          fill={getFill('forearms')}
          stroke={getStroke('forearms')}
          strokeWidth="1.05"
        />
        {/* Right Forearm */}
        <path
          d="M226 196 C234 206 239 223 241 239 C242 248 240 255 236 256 C231 253 226 240 221 225 C217 212 217 200 221 195 Z"
          fill={getFill('forearms')}
          stroke={getStroke('forearms')}
          strokeWidth="1.05"
        />
      </g>

      {/* 5. RECTUS ABDOMINIS (Anatomical Curved 6-Pack & Lower Core Taper) */}
      <g filter={getMuscleFilter('abs')} {...bindMuscleHandlers('abs', 'Core / Rectus Abdominis')}>
        {/* Upper Tier */}
        <path d="M123 144 C128 142 135 142 138 144 L138 164 C134 166 126 166 121 163 C120 156 121 149 123 144 Z" fill={getFill('abs')} stroke={getStroke('abs')} strokeWidth="1" />
        <path d="M157 144 C152 142 145 142 142 144 L142 164 C146 166 154 166 159 163 C160 156 159 149 157 144 Z" fill={getFill('abs')} stroke={getStroke('abs')} strokeWidth="1" />
        {/* Middle Tier */}
        <path d="M121 168 C126 169 134 169 138 168 L138 190 C133 192 125 191 120 189 C119 181 119 173 121 168 Z" fill={getFill('abs')} stroke={getStroke('abs')} strokeWidth="1" />
        <path d="M159 168 C154 169 146 169 142 168 L142 190 C147 192 155 191 160 189 C161 181 161 173 159 168 Z" fill={getFill('abs')} stroke={getStroke('abs')} strokeWidth="1" />
        {/* Lower Tier */}
        <path d="M121 194 C126 195 134 195 138 194 L138 220 C134 222 127 220 123 216 C120 208 119 200 121 194 Z" fill={getFill('abs')} stroke={getStroke('abs')} strokeWidth="1" />
        <path d="M159 194 C154 195 146 195 142 194 L142 220 C146 222 153 220 157 216 C160 208 161 200 159 194 Z" fill={getFill('abs')} stroke={getStroke('abs')} strokeWidth="1" />
        {/* Tapered Pyramidalis / Pubic Crest */}
        <path d="M124 223 C129 225 135 225 139 224 L139 250 C135 250 130 245 127 237 Z" fill={getFill('abs')} stroke={getStroke('abs')} strokeWidth="0.95" />
        <path d="M156 223 C151 225 145 225 141 224 L141 250 C145 250 150 245 153 237 Z" fill={getFill('abs')} stroke={getStroke('abs')} strokeWidth="0.95" />
      </g>

      {/* 6. EXTERNAL OBLIQUES & SERRATUS SWEEP (V-Taper Flanks) */}
      <g filter={getMuscleFilter('obliques')} {...bindMuscleHandlers('obliques', 'Obliques & Serratus')}>
        {/* Left Oblique + Serratus Digitation */}
        <path
          d="M90 144 C88 160 91 184 94 205 C96 220 97 233 101 240 C108 242 115 234 117 218 C117 192 115 162 108 144 C101 142 94 142 90 144 Z"
          fill={getFill('obliques')}
          stroke={getStroke('obliques')}
          strokeWidth="1.05"
        />
        <path d="M96 154 L109 162 M95 168 L110 176 M96 182 L111 190" stroke="rgba(255,255,255,0.11)" strokeWidth="0.7" />
        {/* Right Oblique + Serratus Digitation */}
        <path
          d="M190 144 C192 160 189 184 186 205 C184 220 183 233 179 240 C172 242 165 234 163 218 C163 192 165 162 172 144 C179 142 186 142 190 144 Z"
          fill={getFill('obliques')}
          stroke={getStroke('obliques')}
          strokeWidth="1.05"
        />
        <path d="M184 154 L171 162 M185 168 L170 176 M184 182 L169 190" stroke="rgba(255,255,255,0.11)" strokeWidth="0.7" />
      </g>

      {/* 7. QUADRICEPS (Sculpted Vastus Lateralis, Rectus Femoris & VMO Teardrop) */}
      <g filter={getMuscleFilter('quads')} {...bindMuscleHandlers('quads', 'Quadriceps Femoris')}>
        {/* Left Vastus Lateralis (Outer Sweep) */}
        <path
          d="M93 255 C83 278 81 311 86 340 C90 347 95 348 99 343 C101 318 102 284 102 257 Z"
          fill={getFill('quads')}
          stroke={getStroke('quads')}
          strokeWidth="1.05"
        />
        {/* Left Rectus Femoris (Central Belly) */}
        <path
          d="M104 257 C102 286 101 320 102 346 C106 350 112 349 115 343 C119 318 119 285 115 259 Z"
          fill={getFill('quads')}
          stroke={getStroke('quads')}
          strokeWidth="1.05"
        />
        {/* Left Vastus Medialis Obliquus (Teardrop above Knee) */}
        <path
          d="M119 294 C117 316 114 338 111 353 C116 357 123 353 124 340 C125 322 124 305 119 294 Z"
          fill={getFill('quads')}
          stroke={getStroke('quads')}
          strokeWidth="1.05"
        />

        {/* Right Vastus Lateralis */}
        <path
          d="M187 255 C197 278 199 311 194 340 C190 347 185 348 181 343 C179 318 178 284 178 257 Z"
          fill={getFill('quads')}
          stroke={getStroke('quads')}
          strokeWidth="1.05"
        />
        {/* Right Rectus Femoris */}
        <path
          d="M176 257 C178 286 179 320 178 346 C174 350 168 349 165 343 C161 318 161 285 165 259 Z"
          fill={getFill('quads')}
          stroke={getStroke('quads')}
          strokeWidth="1.05"
        />
        {/* Right Vastus Medialis Obliquus (Teardrop) */}
        <path
          d="M161 294 C163 316 166 338 169 353 C164 357 157 353 156 340 C155 322 156 305 161 294 Z"
          fill={getFill('quads')}
          stroke={getStroke('quads')}
          strokeWidth="1.05"
        />
      </g>

      {/* Patella / Knee Articulation Guides */}
      <ellipse cx="105" cy="364" rx="7" ry="6" fill="#13151a" stroke="rgba(255,255,255,0.14)" strokeWidth="0.9" />
      <ellipse cx="175" cy="364" rx="7" ry="6" fill="#13151a" stroke="rgba(255,255,255,0.14)" strokeWidth="0.9" />

      {/* 8. FRONT CALVES / TIBIALIS ANTERIOR & GASTROCNEMIUS FLARE */}
      <g filter={getMuscleFilter('calves_front')} {...bindMuscleHandlers('calves_front', 'Calves / Tibialis Anterior')}>
        {/* Left Lateral Peroneal + Tibialis */}
        <path
          d="M91 384 C84 401 84 426 89 452 C92 465 96 472 100 472 C104 468 106 446 105 422 C104 402 99 388 91 384 Z"
          fill={getFill('calves_front')}
          stroke={getStroke('calves_front')}
          strokeWidth="1.05"
        />
        {/* Left Medial Gastrocnemius Peek */}
        <path
          d="M111 387 C107 405 107 428 108 446 C113 443 116 426 116 408 C116 396 114 389 111 387 Z"
          fill={getFill('calves_front')}
          stroke={getStroke('calves_front')}
          strokeWidth="0.95"
        />

        {/* Right Lateral Peroneal + Tibialis */}
        <path
          d="M189 384 C196 401 196 426 191 452 C188 465 184 472 180 472 C176 468 174 446 175 422 C176 402 181 388 189 384 Z"
          fill={getFill('calves_front')}
          stroke={getStroke('calves_front')}
          strokeWidth="1.05"
        />
        {/* Right Medial Gastrocnemius Peek */}
        <path
          d="M169 387 C173 405 173 428 172 446 C167 443 164 426 164 408 C164 396 166 389 169 387 Z"
          fill={getFill('calves_front')}
          stroke={getStroke('calves_front')}
          strokeWidth="0.95"
        />
      </g>
    </svg>
  );

  // ===========================================================================
  // POSTERIOR ATHLETIC MUSCULAR ARCHITECTURE (280 x 540 high-precision)
  // ===========================================================================
  const renderBackAnatomy = (sizeClass = 'w-full max-w-[230px] h-[340px] sm:h-[395px]') => (
    <svg
      viewBox="0 0 280 540"
      className={`${sizeClass} select-none`}
      preserveAspectRatio="xMidYMid meet"
      aria-label="Posterior Athletic Muscular Anatomy"
    >
      {renderSvgDefs('back')}

      {/* Subtle Spinal & Floor Axis */}
      <line x1="140" y1="12" x2="140" y2="528" stroke="rgba(255,255,255,0.035)" strokeWidth="0.8" strokeDasharray="3 5" />
      <ellipse cx="140" cy="516" rx="52" ry="7" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.06)" strokeWidth="0.7" />

      {/* Athletic Posterior Silhouette Underlay */}
      <path
        d="M140 16
           C128 16 121 25 121 38
           C121 48 125 56 129 61
           L128 73
           C115 79 94 84 79 90
           C68 95 62 104 60 116
           C57 129 54 146 53 162
           C46 181 39 204 35 227
           C33 237 30 247 26 258
           C24 265 25 273 29 278
           C32 281 36 280 38 275
           L44 261
           C46 254 48 247 51 240
           C57 224 64 205 68 188
           C72 174 75 159 77 146
           C79 162 84 185 88 205
           C91 219 92 232 90 245
           C82 269 79 298 81 325
           C82 341 86 355 89 366
           C87 380 82 399 84 422
           C85 440 90 457 93 472
           L89 494
           C87 503 85 510 89 514
           C93 517 104 516 107 511
           C109 506 108 494 108 482
           C111 464 116 443 117 422
           C119 401 118 380 118 367
           C123 347 126 318 126 293
           L135 268
           L140 264
           L145 268
           L154 293
           C154 318 157 347 162 367
           C162 380 161 401 163 422
           C164 443 169 464 172 482
           C172 494 171 506 173 511
           C176 516 187 517 191 514
           C195 510 193 503 191 494
           L187 472
           C190 457 195 440 196 422
           C198 399 193 380 191 366
           C194 355 198 341 199 325
           C201 298 198 269 190 245
           C188 232 189 219 192 205
           C196 185 201 162 203 146
           C205 159 208 174 212 188
           C216 205 223 224 229 240
           C232 247 234 254 236 261
           L242 275
           C244 280 248 281 251 278
           C255 273 256 265 254 258
           C250 247 247 237 245 227
           C241 204 234 181 227 162
           C226 146 223 129 220 116
           C218 104 212 95 201 90
           C186 84 165 79 152 73
           L151 61
           C155 56 159 48 159 38
           C159 25 152 16 140 16 Z"
        fill={`url(#body-shell-back-${componentId})`}
        stroke="rgba(255,255,255,0.12)"
        strokeWidth="1.15"
      />

      {/* Occipital Cranium & Cervical Vertebrae Line */}
      <circle cx="140" cy="38" r="17" fill="#15171c" stroke="rgba(255,255,255,0.08)" strokeWidth="0.9" />
      <line x1="140" y1="62" x2="140" y2="255" stroke="rgba(255,255,255,0.09)" strokeWidth="0.9" strokeDasharray="2 3" />

      {/* 9. TRAPEZIUS (Diamond Upper/Mid/Lower Fibers) */}
      <g filter={getMuscleFilter('traps')} {...bindMuscleHandlers('traps', 'Trapezius')}>
        <path
          d="M138 64 L125 76 L92 91 L107 115 L125 142 L138 175 Z"
          fill={getFill('traps')}
          stroke={getStroke('traps')}
          strokeWidth="1.1"
        />
        <path
          d="M142 64 L155 76 L188 91 L173 115 L155 142 L142 175 Z"
          fill={getFill('traps')}
          stroke={getStroke('traps')}
          strokeWidth="1.1"
        />
        <path d="M138 92 L106 105 M142 92 L174 105" stroke="rgba(255,255,255,0.11)" strokeWidth="0.7" />
      </g>

      {/* 10. REAR DELTOIDS & INFRASPINATUS CAPS */}
      <g filter={getMuscleFilter('rear_delts')} {...bindMuscleHandlers('rear_delts', 'Rear Deltoids')}>
        <path
          d="M90 93 C76 96 65 104 62 117 C60 128 65 139 74 143 C81 136 86 123 89 109 Z"
          fill={getFill('rear_delts')}
          stroke={getStroke('rear_delts')}
          strokeWidth="1.1"
        />
        <path
          d="M190 93 C204 96 215 104 218 117 C220 128 215 139 206 143 C199 136 194 123 191 109 Z"
          fill={getFill('rear_delts')}
          stroke={getStroke('rear_delts')}
          strokeWidth="1.1"
        />
      </g>

      {/* 11. TRICEPS BRACHII (Horseshoe Lateral & Long Heads) */}
      <g filter={getMuscleFilter('triceps')} {...bindMuscleHandlers('triceps', 'Triceps Brachii')}>
        {/* Left Triceps */}
        <path
          d="M69 144 C59 151 55 166 56 181 C57 190 61 196 66 197 C71 193 75 179 76 164 C76 154 74 148 69 144 Z"
          fill={getFill('triceps')}
          stroke={getStroke('triceps')}
          strokeWidth="1.1"
        />
        <path d="M67 151 C63 163 63 177 65 190" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="0.75" />
        {/* Right Triceps */}
        <path
          d="M211 144 C221 151 225 166 224 181 C223 190 219 196 214 197 C209 193 205 179 204 164 C204 154 206 148 211 144 Z"
          fill={getFill('triceps')}
          stroke={getStroke('triceps')}
          strokeWidth="1.1"
        />
        <path d="M213 151 C217 163 217 177 215 190" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="0.75" />
      </g>

      {/* 12. LATISSIMUS DORSI / V-TAPER LATS */}
      <g filter={getMuscleFilter('lats')} {...bindMuscleHandlers('lats', 'Latissimus Dorsi / Lats')}>
        {/* Left Lat */}
        <path
          d="M114 128 C99 131 85 141 82 158 C80 176 87 198 95 218 C104 218 115 201 120 178 C122 158 121 140 114 128 Z"
          fill={getFill('lats')}
          stroke={getStroke('lats')}
          strokeWidth="1.1"
        />
        <path d="M88 156 Q104 168 117 180 M90 176 Q103 187 114 196" fill="none" stroke="rgba(255,255,255,0.11)" strokeWidth="0.7" />
        {/* Right Lat */}
        <path
          d="M166 128 C181 131 195 141 198 158 C200 176 193 198 185 218 C176 218 165 201 160 178 C158 158 159 140 166 128 Z"
          fill={getFill('lats')}
          stroke={getStroke('lats')}
          strokeWidth="1.1"
        />
        <path d="M192 156 Q176 168 163 180 M190 176 Q177 187 166 196" fill="none" stroke="rgba(255,255,255,0.11)" strokeWidth="0.7" />
      </g>

      {/* 13. LOWER BACK / ERECTOR SPINAE COLUMNS */}
      <g filter={getMuscleFilter('lower_back')} {...bindMuscleHandlers('lower_back', 'Lower Back / Erector Spinae')}>
        <path
          d="M124 182 C121 198 120 220 123 242 C128 245 135 243 137 229 C137 208 134 191 124 182 Z"
          fill={getFill('lower_back')}
          stroke={getStroke('lower_back')}
          strokeWidth="1.05"
        />
        <path
          d="M156 182 C159 198 160 220 157 242 C152 245 145 243 143 229 C143 208 146 191 156 182 Z"
          fill={getFill('lower_back')}
          stroke={getStroke('lower_back')}
          strokeWidth="1.05"
        />
      </g>

      {/* 14. GLUTES / GLUTEUS MAXIMUS & MEDIUS */}
      <g filter={getMuscleFilter('glutes')} {...bindMuscleHandlers('glutes', 'Glutes / Gluteus Maximus')}>
        <path
          d="M101 242 C89 253 84 275 88 296 C95 307 116 307 126 296 C133 280 132 257 121 245 C113 241 106 241 101 242 Z"
          fill={getFill('glutes')}
          stroke={getStroke('glutes')}
          strokeWidth="1.15"
        />
        <path d="M93 266 Q109 275 124 279" fill="none" stroke="rgba(255,255,255,0.11)" strokeWidth="0.7" />
        <path
          d="M179 242 C191 253 196 275 192 296 C185 307 164 307 154 296 C147 280 148 257 159 245 C167 241 174 241 179 242 Z"
          fill={getFill('glutes')}
          stroke={getStroke('glutes')}
          strokeWidth="1.15"
        />
        <path d="M187 266 Q171 275 156 279" fill="none" stroke="rgba(255,255,255,0.11)" strokeWidth="0.7" />
      </g>

      {/* 15. HAMSTRINGS (Biceps Femoris & Semitendinosus Split) */}
      <g filter={getMuscleFilter('hamstrings')} {...bindMuscleHandlers('hamstrings', 'Hamstrings')}>
        {/* Left Outer + Inner Hamstring */}
        <path
          d="M92 306 C85 324 85 352 91 372 C96 376 102 375 106 369 C108 345 107 322 103 306 Z"
          fill={getFill('hamstrings')}
          stroke={getStroke('hamstrings')}
          strokeWidth="1.05"
        />
        <path
          d="M107 306 C108 327 109 351 111 369 C117 372 123 367 124 353 C124 333 122 315 117 304 Z"
          fill={getFill('hamstrings')}
          stroke={getStroke('hamstrings')}
          strokeWidth="1.05"
        />

        {/* Right Outer + Inner Hamstring */}
        <path
          d="M188 306 C195 324 195 352 189 372 C184 376 178 375 174 369 C172 345 173 322 177 306 Z"
          fill={getFill('hamstrings')}
          stroke={getStroke('hamstrings')}
          strokeWidth="1.05"
        />
        <path
          d="M173 306 C172 327 171 351 169 369 C163 372 157 367 156 353 C156 333 158 315 163 304 Z"
          fill={getFill('hamstrings')}
          stroke={getStroke('hamstrings')}
          strokeWidth="1.05"
        />
      </g>

      {/* 16. GASTROCNEMIUS (Twin Lateral & Medial Calf Heads + Achilles Tendon) */}
      <g filter={getMuscleFilter('calves_back')} {...bindMuscleHandlers('calves_back', 'Calves / Gastrocnemius')}>
        {/* Left Lateral + Medial Heads */}
        <path
          d="M93 386 C85 402 85 426 91 446 C95 450 100 448 103 438 C105 418 103 397 98 386 Z"
          fill={getFill('calves_back')}
          stroke={getStroke('calves_back')}
          strokeWidth="1.05"
        />
        <path
          d="M104 388 C105 408 105 432 108 446 C113 446 117 434 117 416 C117 401 112 390 104 388 Z"
          fill={getFill('calves_back')}
          stroke={getStroke('calves_back')}
          strokeWidth="1.05"
        />

        {/* Right Lateral + Medial Heads */}
        <path
          d="M187 386 C195 402 195 426 189 446 C185 450 180 448 177 438 C175 418 177 397 182 386 Z"
          fill={getFill('calves_back')}
          stroke={getStroke('calves_back')}
          strokeWidth="1.05"
        />
        <path
          d="M176 388 C175 408 175 432 172 446 C167 446 163 434 163 416 C163 401 168 390 176 388 Z"
          fill={getFill('calves_back')}
          stroke={getStroke('calves_back')}
          strokeWidth="1.05"
        />
      </g>

      {/* Achilles Tendon Lines */}
      <line x1="101" y1="450" x2="100" y2="500" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
      <line x1="179" y1="450" x2="180" y2="500" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
    </svg>
  );

  // ===========================================================================
  // MODE 1: COMPACT PREVIEW
  // ===========================================================================
  if (mode === 'compact') {
    return (
      <div className={`inline-flex items-center gap-3 p-2.5 rounded-xl bg-neutral-950/90 border border-white/10 ${className}`}>
        <div className="w-14 h-24 flex items-center justify-center shrink-0">
          {activeView === 'front' ? renderFrontAnatomy('w-full h-full') : renderBackAnatomy('w-full h-full')}
        </div>
        <div className="text-[10px] font-mono space-y-1.5">
          <div className="text-neutral-400 uppercase tracking-wider font-semibold flex items-center gap-1">
            <Target className="w-3 h-3 text-emerald-400" />
            <span>Target Map</span>
          </div>
          <div className="flex gap-1 bg-neutral-900 p-0.5 rounded-md border border-neutral-800">
            <button
              type="button"
              onClick={() => setActiveView('front')}
              className={`px-2 py-0.5 rounded text-[9px] transition-colors cursor-pointer ${
                activeView === 'front' ? 'bg-white text-black font-semibold' : 'text-neutral-400 hover:text-white'
              }`}
            >
              Front
            </button>
            <button
              type="button"
              onClick={() => setActiveView('back')}
              className={`px-2 py-0.5 rounded text-[9px] transition-colors cursor-pointer ${
                activeView === 'back' ? 'bg-white text-black font-semibold' : 'text-neutral-400 hover:text-white'
              }`}
            >
              Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ===========================================================================
  // MODE 2: FINISH WORKOUT REPORT (Dual Anterior / Posterior)
  // ===========================================================================
  if (mode === 'report') {
    return (
      <div className={`rounded-2xl bg-[#0a0b0e] border border-white/10 overflow-hidden ${className}`}>
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.07]">
          <div className="flex items-center gap-2">
            <Activity className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-neutral-200 font-semibold">
              Muscular Activation Map
            </span>
          </div>
          <div className="flex items-center gap-3 text-[10px] font-mono text-neutral-400">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400" /> Primary
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400/40" /> Synergist
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:gap-4 place-items-center py-4 px-3 bg-[radial-gradient(circle_at_50%_40%,rgba(16,185,129,0.07),transparent_70%)]">
          <div className="flex flex-col items-center gap-1 w-full">
            <span className="text-[9px] font-mono uppercase tracking-[0.2em] text-neutral-500">Anterior</span>
            {renderFrontAnatomy('w-full max-w-[150px] sm:max-w-[175px] h-[250px] sm:h-[295px]')}
          </div>
          <div className="flex flex-col items-center gap-1 w-full">
            <span className="text-[9px] font-mono uppercase tracking-[0.2em] text-neutral-500">Posterior</span>
            {renderBackAnatomy('w-full max-w-[150px] sm:max-w-[175px] h-[250px] sm:h-[295px]')}
          </div>
        </div>

        <div className="px-4 py-3 border-t border-white/[0.07] bg-black/30 flex items-center justify-between gap-3 text-xs font-mono">
          <div className="flex items-center gap-2 min-w-0">
            <span className={`w-2 h-2 rounded-full shrink-0 ${inspectedStatus.isActive ? 'bg-emerald-400' : 'bg-neutral-700'}`} />
            <span className="text-white font-semibold truncate">{inspectedInfo.label}</span>
            <span className="text-neutral-500 text-[10px] hidden sm:inline">• {inspectedInfo.latinName}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`text-[10px] px-2 py-0.5 rounded font-semibold uppercase ${
                inspectedStatus.level === 'high' && inspectedStatus.isActive
                  ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-800/70'
                  : 'bg-neutral-900 text-neutral-400 border border-neutral-800'
              }`}
            >
              {inspectedStatus.isActive ? `${inspectedStatus.score}%` : 'Resting'}
            </span>
            {inspectedStatus.sets > 0 && (
              <span className="text-neutral-400 text-[10px]">{inspectedStatus.sets} sets</span>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ===========================================================================
  // MODE 3: INTERACTIVE BIOMECHANICS DIAGNOSTICS SUITE (Clean Single Surface)
  // ===========================================================================
  return (
    <div className={`rounded-2xl bg-[#090a0d] border border-white/10 overflow-hidden ${className}`}>
      {/* Top Bar */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.07]">
        <div className="flex items-center gap-3 text-[10px] font-mono text-neutral-400">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.6)]" /> Primary
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400/40" /> Synergist
          </span>
          <span className="flex items-center gap-1.5 hidden sm:flex">
            <span className="w-2 h-2 rounded-full bg-neutral-700" /> Resting
          </span>
        </div>

        {/* Anterior / Posterior Segmented Switch */}
        <div className="flex items-center gap-0.5 bg-black/70 p-0.5 rounded-lg border border-white/10">
          <button
            type="button"
            onClick={() => setActiveView('front')}
            className={`px-3 py-1 rounded-md text-[10px] font-mono uppercase tracking-wider transition-colors duration-150 cursor-pointer ${
              activeView === 'front'
                ? 'bg-white text-black font-semibold'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            Anterior
          </button>
          <button
            type="button"
            onClick={() => setActiveView('back')}
            className={`px-3 py-1 rounded-md text-[10px] font-mono uppercase tracking-wider transition-colors duration-150 cursor-pointer ${
              activeView === 'back'
                ? 'bg-white text-black font-semibold'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            Posterior
          </button>
        </div>
      </div>

      {/* Unified Diagnostic Body + Telemetry Stage */}
      <div className="grid grid-cols-1 md:grid-cols-[1.05fr_0.95fr]">
        {/* Anatomical Stage */}
        <div className="relative flex flex-col items-center justify-center py-4 px-4 bg-[radial-gradient(ellipse_at_50%_45%,rgba(16,185,129,0.08),rgba(9,10,13,0)_68%)] border-b md:border-b-0 md:border-r border-white/[0.07]">
          <div key={activeView} className="w-full flex justify-center animate-fade-in">
            {activeView === 'front'
              ? renderFrontAnatomy('w-full max-w-[195px] sm:max-w-[215px] h-[300px] sm:h-[365px]')
              : renderBackAnatomy('w-full max-w-[195px] sm:max-w-[215px] h-[300px] sm:h-[365px]')}
          </div>
          <span className="mt-1 text-[9px] font-mono uppercase tracking-[0.22em] text-neutral-500">
            Tap any muscle group to inspect
          </span>
        </div>

        {/* Telemetry & Chain Balance Column */}
        <div className="p-4 sm:p-5 flex flex-col justify-between gap-4 bg-black/25">
          {/* Inspected Muscle Readout */}
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.18em] text-neutral-500">
                  {inspectedInfo.region} chain • {inspectedInfo.view}
                </div>
                <h4 className="text-base sm:text-lg font-semibold text-white tracking-tight mt-0.5">
                  {inspectedInfo.label}
                </h4>
                <p className="text-[11px] font-mono text-neutral-500">{inspectedInfo.latinName}</p>
              </div>
              <span
                className={`text-[10px] font-mono px-2.5 py-1 rounded-full uppercase font-semibold shrink-0 ${
                  inspectedStatus.isActive && inspectedStatus.isPrimary
                    ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800/70'
                    : inspectedStatus.isActive
                    ? 'bg-neutral-900 text-emerald-400/90 border border-white/10'
                    : 'bg-neutral-900 text-neutral-500 border border-white/[0.06]'
                }`}
              >
                {inspectedStatus.isActive
                  ? inspectedStatus.isPrimary
                    ? 'Primary'
                    : 'Synergist'
                  : 'Resting'}
              </span>
            </div>

            {/* Activation Progress Meter */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-neutral-400">
                  {inspectedStatus.sets > 0 ? `${inspectedStatus.sets} sets logged` : 'No direct sets logged'}
                </span>
                <span className="text-white font-semibold tabular-nums">{inspectedStatus.score}% load</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-neutral-900 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-[width] duration-300 ${
                    inspectedStatus.isActive ? 'bg-gradient-to-r from-emerald-600 to-emerald-400' : 'bg-neutral-800'
                  }`}
                  style={{ width: `${Math.max(4, inspectedStatus.score)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Regional Chain Distribution (If Active Data) */}
          {activeMusclesList.length > 0 && (
            <div className="space-y-2 pt-3 border-t border-white/[0.06]">
              <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.16em] text-neutral-500">
                <span>Chain Distribution</span>
                {summary?.totalVolume ? (
                  <span className="text-neutral-300">{summary.totalVolume.toLocaleString()} kg</span>
                ) : null}
              </div>
              <div className="grid grid-cols-3 gap-2 text-center font-mono">
                {(['upper', 'core', 'lower'] as const).map(region => (
                  <div key={region} className="px-2 py-2 rounded-lg bg-white/[0.03] border border-white/[0.06]">
                    <div className="text-[9px] text-neutral-500 uppercase">{region}</div>
                    <div className="text-xs font-semibold text-white mt-0.5 tabular-nums">{chainBalance[region]}%</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Trained Muscle Selector Pills */}
          {activeMusclesList.length > 0 && (
            <div className="space-y-2 pt-3 border-t border-white/[0.06]">
              <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-neutral-500">
                Recruited ({activeMusclesList.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {activeMusclesList.map(item => {
                  const isActivePill = inspectedMuscle === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveView(item.meta.view);
                        setSelectedMuscle(item.id);
                        if (onSelectMuscle) onSelectMuscle(item.id);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-mono flex items-center gap-1.5 transition-colors duration-150 cursor-pointer ${
                        isActivePill
                          ? 'bg-white text-black font-semibold'
                          : item.status.isPrimary
                          ? 'bg-emerald-950/60 border border-emerald-800/70 text-emerald-300 hover:border-emerald-500/80'
                          : 'bg-neutral-900 border border-white/[0.08] text-neutral-300 hover:text-white'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${isActivePill ? 'bg-emerald-600' : item.status.isPrimary ? 'bg-emerald-400' : 'bg-emerald-400/50'}`} />
                      <span>{item.meta.label}</span>
                      <span className="opacity-70">{item.status.sets}s</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
