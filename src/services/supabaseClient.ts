import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { KineticPersistedSnapshot } from '../domain/models/storage';
import type { RouteGeoJsonLineString } from './activity/activitySessionTypes';

export interface ProfileRow {
  id: string;
  display_name: string;
  email: string;
  unit: 'kg' | 'lb';
  age: number | null;
  height_cm: number | null;
  weight: number | null;
  experience: string | null;
  goal: string | null;
  weekly_target: number | null;
  equipment: string[];
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserSnapshotRow {
  user_id: string;
  schema_version: number;
  revision: number;
  snapshot: KineticPersistedSnapshot;
  updated_at: string;
}

export interface DailyActivityRow {
  id: string;
  user_id: string;
  date_key: string;
  steps: number;
  distance_m: number;
  active_calories: number;
  source: string;
  updated_at: string;
}

export interface ActivitySessionRow {
  id: string;
  client_session_id: string;
  user_id: string;
  activity_type: string;
  date_key: string;
  started_at: string;
  ended_at: string | null;
  duration_sec: number;
  distance_m: number;
  avg_pace_sec_per_km: number | null;
  calories: number;
  steps: number | null;
  route_geojson: RouteGeoJsonLineString | null;
  source: string;
  created_at: string;
  updated_at: string;
}

function readPublicEnv(): { url: string; anonKey: string } {
  try {
    // Use direct literal property access so Vite statically injects .env.local values at build/dev time
    const rawUrl = import.meta.env.VITE_SUPABASE_URL;
    const rawAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
    const url = typeof rawUrl === 'string' ? rawUrl.trim() : '';
    const anonKey = typeof rawAnonKey === 'string' ? rawAnonKey.trim() : '';
    return { url, anonKey };
  } catch {
    return { url: '', anonKey: '' };
  }
}

let cachedClient: SupabaseClient | null = null;
let cachedConfigKey = '';

export function isSupabaseConfigured(): boolean {
  const { url, anonKey } = readPublicEnv();
  return Boolean(url && anonKey);
}

export function getSupabaseClient(): SupabaseClient | null {
  const { url, anonKey } = readPublicEnv();
  if (!url || !anonKey) {
    return null;
  }

  const configKey = `${url}::${anonKey}`;
  if (cachedClient && cachedConfigKey === configKey) {
    return cachedClient;
  }

  cachedClient = createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      flowType: 'pkce',
    },
  });
  cachedConfigKey = configKey;
  return cachedClient;
}
