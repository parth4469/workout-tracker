import { TrainingProgram } from '../domain/models/workout';
import { DEFAULT_WEEKLY_SCHEDULE } from './defaultTemplates';

export const DEFAULT_PROGRAMS: TrainingProgram[] = [
  {
    id: 'program-full-body-foundation',
    name: 'Kinetic Foundation 3×',
    description:
      'Three structured full-body strength sessions per week balanced with intentional rest and active recovery.',
    goal: 'strength',
    level: 'beginner',
    durationWeeks: 8,
    daysPerWeek: 3,
    templateIds: ['template-full-body-a', 'template-full-body-b', 'template-cardio'],
    weeklySplit: DEFAULT_WEEKLY_SCHEDULE.days,
    currentWeek: 1,
    isActive: true,
    isDefault: true,
  },
  {
    id: 'program-upper-lower-4d',
    name: 'Upper / Lower Architecture',
    description:
      'Four-day push/pull upper and bilateral/unilateral lower split for focused hypertrophy and recovery.',
    goal: 'hypertrophy',
    level: 'intermediate',
    durationWeeks: 10,
    daysPerWeek: 4,
    templateIds: ['template-upper-body', 'template-lower-body', 'template-cardio'],
    weeklySplit: {
      Monday: {
        dayOfWeek: 'Monday',
        action: 'template',
        templateId: 'template-upper-body',
        templateName: 'UPPER BODY',
      },
      Tuesday: {
        dayOfWeek: 'Tuesday',
        action: 'template',
        templateId: 'template-lower-body',
        templateName: 'LOWER BODY',
      },
      Wednesday: {
        dayOfWeek: 'Wednesday',
        action: 'recovery',
        notes: 'Zone 2 walking or mobility work',
      },
      Thursday: {
        dayOfWeek: 'Thursday',
        action: 'template',
        templateId: 'template-upper-body',
        templateName: 'UPPER BODY',
      },
      Friday: {
        dayOfWeek: 'Friday',
        action: 'template',
        templateId: 'template-lower-body',
        templateName: 'LOWER BODY',
      },
      Saturday: {
        dayOfWeek: 'Saturday',
        action: 'optional',
        templateId: 'template-cardio',
        templateName: 'CARDIO & CORE',
      },
      Sunday: {
        dayOfWeek: 'Sunday',
        action: 'rest',
        notes: 'Full nervous system recovery',
      },
    },
    currentWeek: 1,
    isActive: false,
    isDefault: true,
  },
];
