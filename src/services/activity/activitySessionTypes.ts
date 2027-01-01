export interface GeoRoutePoint {
  latitude: number;
  longitude: number;
  altitudeMeters?: number | null;
  accuracyMeters?: number | null;
  speedMps?: number | null;
  timestamp: string;
}

export type ActivitySessionType =
  | 'walking'
  | 'running'
  | 'cycling'
  | 'hiking'
  | 'other';

export interface RouteGeoJsonLineString {
  type: 'LineString';
  coordinates: Array<[number, number] | [number, number, number]>;
}

export interface ActivitySessionRecord {
  clientSessionId: string;
  activityType: ActivitySessionType;
  dateKey: string;
  startedAt: string;
  endedAt: string;
  durationSec: number;
  distanceM: number;
  avgPaceSecPerKm: number | null;
  calories: number;
  steps?: number | null;
  routeGeoJson: RouteGeoJsonLineString | null;
  source: 'gps' | 'health_connect' | 'manual' | 'capacitor';
}
