import { ActivityDaySummary, ActivityRecord, HealthDataState, Workout } from '../types/workout';

export interface ActivityDataProvider {
  readonly state: HealthDataState;
  getDay(date: string, workouts: Workout[], activities: ActivityRecord[]): ActivityDaySummary;
}

/** Browser fallback. It returns no fabricated health measurements; recorded ApexFit sessions stay separate. */
export class WebActivityProvider implements ActivityDataProvider {
  readonly state: HealthDataState = 'not-connected';
  getDay(date: string, workouts: Workout[], activities: ActivityRecord[]): ActivityDaySummary {
    const recordedActivities = activities.filter(activity => activity.date === date);
    const seconds = recordedActivities.reduce((total, activity) => total + Math.max(0, activity.duration || 0), 0);
    const distance = recordedActivities.reduce((total, activity) => total + Math.max(0, activity.distance || 0), 0);
    const workoutSeconds = summarizeRecordedWorkoutTime(date, workouts);
    const walkingDistance = recordedActivities.filter(activity => activity.type === 'walking').reduce((total, activity) => total + activity.distance, 0);
    const runningDistance = recordedActivities.filter(activity => activity.type === 'running').reduce((total, activity) => total + activity.distance, 0);
    const summary: ActivityDaySummary = {
      date,
      workoutMinutes: Math.round(workoutSeconds / 60),
      workoutSessions: workouts.filter(workout => workout.date === date).length,
      walkingDistance,
      runningDistance,
      source: recordedActivities[0]?.source || (workoutSeconds > 0 ? 'web' : 'none'),
    };
    if (recordedActivities.length) {
      summary.activeMinutes = Math.round(seconds / 60);
      summary.distance = distance;
      summary.averagePace = distance > 0 ? seconds / (distance / 1000) : undefined;
      summary.averageSpeed = seconds > 0 ? distance / seconds * 3.6 : undefined;
    }
    return summary;
  }
}

/** Native bridge boundary for a future Android Health Connect adapter. */
export class AndroidHealthConnectProvider extends WebActivityProvider {
  readonly state: HealthDataState = 'unavailable';
}

export const activityDataProvider: ActivityDataProvider = new WebActivityProvider();

export function summarizeRecordedWorkoutTime(date: string, workouts: Workout[]): number {
  return workouts.filter(workout => workout.date === date).reduce((total, workout) => total + Math.max(0, workout.duration || 0), 0);
}

export function haversineDistanceMeters(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }): number {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const latDelta = radians(b.latitude - a.latitude);
  const lonDelta = radians(b.longitude - a.longitude);
  const h = Math.sin(latDelta / 2) ** 2 + Math.cos(radians(a.latitude)) * Math.cos(radians(b.latitude)) * Math.sin(lonDelta / 2) ** 2;
  return 6_371_000 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function formatPace(distanceMeters: number, durationSeconds: number): string {
  if (distanceMeters < 10 || durationSeconds <= 0) return '—';
  const secondsPerKm = Math.round(durationSeconds / (distanceMeters / 1000));
  return `${Math.floor(secondsPerKm / 60)}:${String(secondsPerKm % 60).padStart(2, '0')} /km`;
}
