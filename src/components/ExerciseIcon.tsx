import React from 'react';

export interface ExerciseIconProps {
  exerciseId?: string;
  exerciseName?: string;
  muscleGroup?: string;
  className?: string;
}

/**
 * Technical athletic icon system for ApexFit Pro.
 * Replaces emojis and generic fallbacks with crisp, monochrome SVG silhouettes & kinetic line paths.
 */
export const ExerciseIcon: React.FC<ExerciseIconProps> = ({
  exerciseId = '',
  exerciseName = '',
  muscleGroup = '',
  className = 'w-5 h-5',
}) => {
  const normId = exerciseId.toLowerCase();
  const normName = exerciseName.toLowerCase();
  const normGroup = muscleGroup.toLowerCase();

  // Helper matching
  const matches = (keywords: string[]) =>
    keywords.some(k => normId.includes(k) || normName.includes(k));

  // --- 1. PUSH-UPS & CHEST PRESS ---
  if (matches(['push-up', 'push up', 'pushup', 'bench press', 'chest press', 'floor press'])) {
    return (
      <svg
        className={className}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {/* Athletic Push-up angle / Ground vector */}
        <circle cx="5" cy="8" r="2" />
        <path d="M7 9l5 3 7-2" />
        <path d="M12 12l-2 5-6-1" />
        <path d="M16 11l4 5" />
        <line x1="2" y1="20" x2="22" y2="20" strokeWidth="1.4" strokeOpacity="0.5" />
      </svg>
    );
  }

  // --- 2. SQUATS & QUAD / LEG MOVEMENTS ---
  if (matches(['squat', 'wall sit', 'invisible chair', 'lunge', 'split squat', 'leg press'])) {
    return (
      <svg
        className={className}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {/* Kinetic Squat Silhouette */}
        <circle cx="12" cy="4" r="2" />
        <path d="M12 6v6l-4 3-2 5" />
        <path d="M12 12l4 3 2 5" />
        <path d="M9 10h6" strokeWidth="1.4" />
        <line x1="4" y1="21" x2="20" y2="21" strokeWidth="1.4" strokeOpacity="0.5" />
      </svg>
    );
  }

  // --- 3. PULL-UPS & CHIN-UPS & LATS ---
  if (matches(['pull-up', 'pull up', 'pullup', 'chin-up', 'chin up', 'lat pull', 'row', 'back'])) {
    return (
      <svg
        className={className}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {/* Bar & Hanging Pull-up Trajectory */}
        <line x1="2" y1="4" x2="22" y2="4" strokeWidth="2.2" />
        <circle cx="12" cy="7.5" r="2" />
        <path d="M6 4l4 4.5v5l-2 5" />
        <path d="M18 4l-4 4.5v5l2 5" />
        <line x1="10" y1="13.5" x2="14" y2="13.5" />
      </svg>
    );
  }

  // --- 4. PLANKS & ISOMETRIC CORE ---
  if (matches(['plank', 'hollow', 'isometric'])) {
    return (
      <svg
        className={className}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {/* Rigid Horizontal Plank Line */}
        <circle cx="5" cy="11" r="1.8" />
        <path d="M7 12h11l3 4" />
        <path d="M8 12v5h3" />
        <line x1="3" y1="19" x2="22" y2="19" strokeWidth="1.4" strokeOpacity="0.5" />
      </svg>
    );
  }

  // --- 5. CRUNCHES, ABS & RUSSIAN TWISTS ---
  if (matches(['crunch', 'abdom', 'abs', 'twist', 'leg raise', 'core', 'sit-up', 'situp'])) {
    return (
      <svg
        className={className}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {/* Contracted Abdominal Flexion Curve */}
        <circle cx="8" cy="10" r="2" />
        <path d="M10 12c2 3 5 4 8 2l2 4" />
        <path d="M7 16l3-2" />
        <path d="M14 18l-2 3" />
        <line x1="3" y1="21" x2="21" y2="21" strokeWidth="1.4" strokeOpacity="0.5" />
      </svg>
    );
  }

  // --- 6. BICEP CURLS & ARM ISOLATION ---
  if (matches(['bicep', 'curl', 'hammer', 'arm', 'concentration'])) {
    return (
      <svg
        className={className}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {/* Forearm & Bicep Peak Flexion */}
        <path d="M6 18c0-3 2-6 6-6" />
        <path d="M12 12l3-6 4 2-3 6" />
        <circle cx="17.5" cy="5.5" r="1.5" fill="currentColor" />
        <line x1="4" y1="18" x2="8" y2="18" strokeWidth="2" />
        <circle cx="11" cy="14" r="1.5" />
      </svg>
    );
  }

  // --- 7. JUMP ROPE ---
  if (matches(['jump rope', 'skipping', 'rope'])) {
    return (
      <svg
        className={className}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {/* Parabolic Jump Rope arc & Athletic stance */}
        <circle cx="12" cy="6" r="2" />
        <path d="M12 8v6l-2 4" />
        <path d="M12 14l2 4" />
        <path d="M4 14c0 6 4 8 8 8s8-2 8-8" strokeDasharray="2.5 2" />
        <line x1="8" y1="12" x2="10" y2="10" />
        <line x1="16" y1="12" x2="14" y2="10" />
      </svg>
    );
  }

  // --- 8. JUMPING JACKS & AGILITY ---
  if (matches(['jumping jack', 'jumping-jack', 'jack', 'burpee', 'agility'])) {
    return (
      <svg
        className={className}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {/* Dynamic X-Pose Jumping Jack */}
        <circle cx="12" cy="4" r="2" />
        <path d="M12 6v6" />
        <path d="M6 7l6 3 6-3" />
        <path d="M8 20l4-8 4 8" />
      </svg>
    );
  }

  // --- 9. RUNNING & WALKING & CARDIO ---
  if (matches(['run', 'walk', 'sprint', 'jog', 'cardio', 'stamina']) || normGroup === 'cardio') {
    return (
      <svg
        className={className}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {/* Forward Momentum Runner Silhouette */}
        <circle cx="15" cy="4" r="2" />
        <path d="M13 7l-3 4 4 3-2 6" />
        <path d="M10 11l-4-2 1-3" />
        <path d="M14 14l4-1 3 3" />
      </svg>
    );
  }

  // --- 10. SHOULDERS & OVERHEAD PRESS ---
  if (matches(['shoulder', 'overhead', 'military', 'deltoid', 'lateral raise']) || normGroup === 'shoulders') {
    return (
      <svg
        className={className}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {/* Deltoid V-Taper and Overhead Lockout */}
        <circle cx="12" cy="11" r="2" />
        <path d="M12 13v6" />
        <path d="M7 6l5 3 5-3" />
        <line x1="5" y1="5" x2="9" y2="5" strokeWidth="2" />
        <line x1="15" y1="5" x2="19" y2="5" strokeWidth="2" />
      </svg>
    );
  }

  // --- 11. DEADLIFT & POSTERIOR CHAIN ---
  if (matches(['deadlift', 'romanian', 'rdl', 'good morning', 'posterior'])) {
    return (
      <svg
        className={className}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {/* Barbell Deadlift Pull from Floor */}
        <line x1="3" y1="18" x2="21" y2="18" strokeWidth="2.5" />
        <circle cx="12" cy="7" r="2" />
        <path d="M12 9v4l-3 5" />
        <path d="M12 13l3 5" />
        <path d="M9 13l3-2 3 2" strokeWidth="1.4" />
      </svg>
    );
  }

  // --- 12. MUSCLE GROUP FALLBACKS ---
  if (normGroup === 'chest') {
    return (
      <svg
        className={className}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M4 8l8-3 8 3v6c0 5-8 7-8 7s-8-2-8-7V8z" />
        <line x1="12" y1="5" x2="12" y2="21" strokeWidth="1.4" strokeOpacity="0.4" />
      </svg>
    );
  }

  if (normGroup === 'back') {
    return (
      <svg
        className={className}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M6 4h12l-2 8-4 8-4-8z" />
        <line x1="12" y1="4" x2="12" y2="20" strokeWidth="1.4" strokeOpacity="0.5" />
      </svg>
    );
  }

  if (normGroup === 'legs') {
    return (
      <svg
        className={className}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="4" r="2" />
        <path d="M12 6v6l-4 3-2 5" />
        <path d="M12 12l4 3 2 5" />
      </svg>
    );
  }

  if (normGroup === 'core') {
    return (
      <svg
        className={className}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="7" y="4" width="10" height="16" rx="2" />
        <line x1="12" y1="4" x2="12" y2="20" strokeWidth="1.4" strokeOpacity="0.4" />
        <line x1="7" y1="9" x2="17" y2="9" strokeWidth="1.4" strokeOpacity="0.4" />
        <line x1="7" y1="15" x2="17" y2="15" strokeWidth="1.4" strokeOpacity="0.4" />
      </svg>
    );
  }

  // --- DEFAULT UNIVERSAL ATHLETIC DUMBBELL GLYPH ---
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12" />
    </svg>
  );
};
