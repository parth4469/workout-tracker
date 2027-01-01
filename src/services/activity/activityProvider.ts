import {
  ActivityDaySummary,
  ActivityRecord,
  HealthDataState,
  Workout,
} from '../../domain/models/workout';

export interface ActivityDataProvider {
  readonly state: HealthDataState;
  getDay(date: string, workouts: Workout[], activities: ActivityRecord[]): ActivityDaySummary;
}

export function summarizeRecordedWorkoutTime(date: string, workouts: Workout[]): number {
  return (workouts || [])
    .filter((w) => w && w.status !== 'cancelled' && w.date === date)
    .reduce((total, w) => total + Math.max(0, w.duration || 0), 0);
}

/**
 * Browser-safe provider that accurately summarizes user-logged activities & workouts
 * without ever fabricating step counts or sensor data.
 */
export class WebActivityProvider implements ActivityDataProvider {
  readonly state: HealthDataState = 'not-connected';

  getDay(date: string, workouts: Workout[], activities: ActivityRecord[]): ActivityDaySummary {
    const dayActivities = (activities || []).filter((a) => a && a.date === date);
    const totalActivitySeconds = dayActivities.reduce(
      (sum, a) => sum + Math.max(0, a.duration || 0),
      0
    );
    const totalDistance = dayActivities.reduce(
      (sum, a) => sum + Math.max(0, a.distance || 0),
      0
    );
    const stepsSum = dayActivities.reduce((sum, a) => sum + Math.max(0, a.steps || 0), 0);
    const activeCaloriesSum = dayActivities.reduce(
      (sum, a) => sum + Math.max(0, a.activeCalories || 0),
      0
    );
    const walkingDistance = dayActivities
      .filter((a) => a.type === 'walking')
      .reduce((sum, a) => sum + Math.max(0, a.distance || 0), 0);
    const runningDistance = dayActivities
      .filter((a) => a.type === 'running')
      .reduce((sum, a) => sum + Math.max(0, a.distance || 0), 0);
    const cyclingDistance = dayActivities
      .filter((a) => a.type === 'cycling')
      .reduce((sum, a) => sum + Math.max(0, a.distance || 0), 0);

    const workoutSeconds = summarizeRecordedWorkoutTime(date, workouts);
    const workoutSessions = (workouts || []).filter(
      (w) => w && w.status !== 'cancelled' && w.date === date
    ).length;

    const summary: ActivityDaySummary = {
      date,
      workoutMinutes: Math.round(workoutSeconds / 60),
      workoutSessions,
      walkingDistance,
      runningDistance,
      cyclingDistance,
      source: dayActivities[0]?.source || (workoutSeconds > 0 ? 'web' : 'none'),
    };

    if (stepsSum > 0) summary.steps = stepsSum;
    if (activeCaloriesSum > 0) summary.activeCalories = activeCaloriesSum;

    if (dayActivities.length > 0) {
      summary.activeMinutes = Math.round(totalActivitySeconds / 60);
      summary.distance = totalDistance;
      summary.averagePace =
        totalDistance > 0 && totalActivitySeconds > 0
          ? totalActivitySeconds / (totalDistance / 1000)
          : undefined;
      summary.averageSpeed =
        totalActivitySeconds > 0 ? (totalDistance / totalActivitySeconds) * 3.6 : undefined;
    }

    return summary;
  }
}

/**
 * Future native bridge boundary for Android Health Connect (returns 'unavailable' in web runtime).
 */
export class AndroidHealthConnectProvider extends WebActivityProvider {
  readonly state: HealthDataState = 'unavailable';
}

export function haversineDistanceMeters(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number }
): number {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const latDelta = radians(b.latitude - a.latitude);
  const lonDelta = radians(b.longitude - a.longitude);
  const h =
    Math.sin(latDelta / 2) ** 2 +
    Math.cos(radians(a.latitude)) *
      Math.cos(radians(b.latitude)) *
      Math.sin(lonDelta / 2) ** 2;
  return 6_371_000 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export const activityDataProvider: ActivityDataProvider = new WebActivityProvider();
