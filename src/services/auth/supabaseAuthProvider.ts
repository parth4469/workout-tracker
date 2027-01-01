import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import type { AuthChangeEvent, User } from '@supabase/supabase-js';
import { getSupabaseClient, isSupabaseConfigured } from '../supabaseClient';
import type {
  AuthChangeEventKind,
  AuthProviderKind,
  AuthResult,
  AuthService,
  AuthStateListener,
  AuthUser,
} from './authTypes';

export const NATIVE_AUTH_CALLBACK_URL = 'com.kinetic.app://auth-callback';

function isNativePlatform(): boolean {
  try {
    return typeof window !== 'undefined' && Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

function getBasePath(): string {
  try {
    const raw = import.meta.env.BASE_URL;
    if (typeof raw === 'string' && raw.trim()) {
      const normalized = raw.trim();
      return normalized.endsWith('/') ? normalized : `${normalized}/`;
    }
  } catch {
    // Node test runtime
  }
  return '/';
}

function getAppRedirectUrl(routePath: string): string | undefined {
  if (isNativePlatform()) {
    return NATIVE_AUTH_CALLBACK_URL;
  }
  try {
    if (typeof window !== 'undefined' && window.location?.origin) {
      const base = getBasePath();
      const suffix = routePath.replace(/^\/+/, '');
      return `${window.location.origin}${base}${suffix}`;
    }
  } catch {
    // Non-browser environment
  }
  return undefined;
}

let nativeListenerAttached = false;
const handledAuthCodes = new Set<string>();

async function handleNativeAuthCallbackUrl(url: string | undefined): Promise<void> {
  if (!url || !url.startsWith(NATIVE_AUTH_CALLBACK_URL)) return;

  try {
    await Browser.close();
  } catch {
    // Browser may already be closed
  }

  const client = getSupabaseClient();
  if (!client) return;

  try {
    const parsed = new URL(url);
    const code = parsed.searchParams.get('code');
    if (code) {
      if (handledAuthCodes.has(code)) return;
      handledAuthCodes.add(code);
      await client.auth.exchangeCodeForSession(code);
      return;
    }

    const hash = parsed.hash.startsWith('#') ? parsed.hash.slice(1) : parsed.hash;
    const hashParams = new URLSearchParams(hash);
    const accessToken = hashParams.get('access_token');
    const refreshToken = hashParams.get('refresh_token');
    if (accessToken && refreshToken) {
      await client.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken,
      });
    }
  } catch {
    // Malformed callback URL ignored safely
  }
}

/**
 * Registers Capacitor `appUrlOpen` and cold-start `getLaunchUrl()` handlers for native
 * Android/iOS Google OAuth & password-reset deep links (`com.kinetic.app://auth-callback`).
 * No-op on web browsers and Node tests.
 */
export function initNativeAuthDeepLinkListener(): void {
  if (nativeListenerAttached || !isNativePlatform()) return;
  nativeListenerAttached = true;

  void App.addListener('appUrlOpen', ({ url }) => {
    void handleNativeAuthCallbackUrl(url);
  });

  void App.getLaunchUrl().then((launch) => {
    if (launch?.url) {
      void handleNativeAuthCallbackUrl(launch.url);
    }
  });
}

function mapProvider(user: User): AuthProviderKind {
  const raw = user.app_metadata?.provider;
  if (raw === 'google') return 'google';
  if (raw === 'email') return 'email';
  const identities = user.identities;
  if (Array.isArray(identities) && identities.some((id) => id.provider === 'google')) {
    return 'google';
  }
  return 'email';
}

function mapSupabaseUser(user: User | null | undefined): AuthUser | null {
  if (!user) return null;
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const fullName =
    typeof meta.full_name === 'string' && meta.full_name.trim()
      ? meta.full_name.trim()
      : typeof meta.name === 'string' && meta.name.trim()
        ? meta.name.trim()
        : user.email?.split('@')[0] || 'Athlete';

  return {
    id: user.id,
    email: user.email ?? null,
    displayName: fullName,
    provider: mapProvider(user),
    emailConfirmed: Boolean(user.email_confirmed_at),
  };
}

function mapAuthEvent(event: AuthChangeEvent): AuthChangeEventKind | undefined {
  switch (event) {
    case 'INITIAL_SESSION':
    case 'SIGNED_IN':
    case 'SIGNED_OUT':
    case 'TOKEN_REFRESHED':
    case 'USER_UPDATED':
    case 'PASSWORD_RECOVERY':
      return event;
    default:
      return undefined;
  }
}

function normalizeAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Incorrect email or password.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Please confirm your email address from the link we sent before signing in.';
  }
  if (lower.includes('user already registered')) {
    return 'An account with this email already exists. Try signing in instead.';
  }
  if (lower.includes('provider is not enabled') || lower.includes('unsupported provider')) {
    return 'Google sign-in is not enabled in this Supabase project yet. Enable the Google provider in Supabase Auth settings or sign in with email.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Too many attempts. Please wait a moment and try again.';
  }
  if (lower.includes('password should be at least')) {
    return 'Password must be at least 6 characters long.';
  }
  if (lower.includes('fetch') || lower.includes('network')) {
    return 'Network unavailable. Check your connection and try again.';
  }
  return message;
}

export class SupabaseAuthProvider implements AuthService {
  isConfigured(): boolean {
    return isSupabaseConfigured();
  }

  async getSession(): Promise<AuthUser | null> {
    const client = getSupabaseClient();
    if (!client) return null;
    try {
      const { data, error } = await client.auth.getSession();
      if (error) return null;
      return mapSupabaseUser(data.session?.user);
    } catch {
      return null;
    }
  }

  onAuthStateChange(listener: AuthStateListener): () => void {
    const client = getSupabaseClient();
    if (!client) return () => {};
    const { data } = client.auth.onAuthStateChange((event, session) => {
      listener(mapSupabaseUser(session?.user), mapAuthEvent(event));
    });
    return () => {
      data.subscription.unsubscribe();
    };
  }

  async signUpWithEmail(params: {
    email: string;
    password: string;
    displayName: string;
    emailRedirectTo?: string;
  }): Promise<AuthResult> {
    const client = getSupabaseClient();
    if (!client) {
      return { ok: false, error: 'Cloud authentication is not configured.' };
    }
    const cleanEmail = params.email.trim().toLowerCase();
    const cleanName = params.displayName.trim() || 'Athlete';
    const emailRedirectTo =
      params.emailRedirectTo ?? getAppRedirectUrl('/app/dashboard');

    try {
      const { data, error } = await client.auth.signUp({
        email: cleanEmail,
        password: params.password,
        options: {
          data: { full_name: cleanName },
          ...(emailRedirectTo ? { emailRedirectTo } : {}),
        },
      });
      if (error) {
        return { ok: false, error: normalizeAuthError(error.message) };
      }

      const mapped = mapSupabaseUser(data.user);
      const requiresEmailConfirmation = Boolean(data.user && !data.session);
      return {
        ok: true,
        user: mapped,
        requiresEmailConfirmation,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to create account.';
      return { ok: false, error: normalizeAuthError(msg) };
    }
  }

  async signInWithEmail(email: string, password: string): Promise<AuthResult> {
    const client = getSupabaseClient();
    if (!client) {
      return { ok: false, error: 'Cloud authentication is not configured.' };
    }
    try {
      const { data, error } = await client.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (error) {
        return { ok: false, error: normalizeAuthError(error.message) };
      }
      return {
        ok: true,
        user: mapSupabaseUser(data.user),
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in.';
      return { ok: false, error: normalizeAuthError(msg) };
    }
  }

  async signInWithGoogle(redirectTo?: string): Promise<AuthResult> {
    const client = getSupabaseClient();
    if (!client) {
      return { ok: false, error: 'Cloud authentication is not configured.' };
    }

    const native = isNativePlatform();
    const target = redirectTo ?? getAppRedirectUrl('/app/dashboard');

    try {
      if (native) {
        const { data, error } = await client.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: NATIVE_AUTH_CALLBACK_URL,
            skipBrowserRedirect: true,
          },
        });
        if (error) {
          return { ok: false, error: normalizeAuthError(error.message) };
        }
        if (data?.url) {
          await Browser.open({ url: data.url });
        }
        return { ok: true, user: null, redirecting: true };
      }

      const { error } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: target ? { redirectTo: target } : undefined,
      });
      if (error) {
        return { ok: false, error: normalizeAuthError(error.message) };
      }
      return { ok: true, user: null, redirecting: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to start Google sign-in.';
      return { ok: false, error: normalizeAuthError(msg) };
    }
  }

  async sendPasswordReset(
    email: string,
    redirectTo?: string
  ): Promise<{ ok: boolean; error?: string }> {
    const client = getSupabaseClient();
    if (!client) {
      return { ok: false, error: 'Cloud authentication is not configured.' };
    }
    const target = redirectTo ?? getAppRedirectUrl('/');

    try {
      const { error } = await client.auth.resetPasswordForEmail(
        email.trim().toLowerCase(),
        target ? { redirectTo: target } : undefined
      );
      if (error) {
        return { ok: false, error: normalizeAuthError(error.message) };
      }
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to send reset email.';
      return { ok: false, error: normalizeAuthError(msg) };
    }
  }

  async updatePassword(newPassword: string): Promise<{ ok: boolean; error?: string }> {
    const client = getSupabaseClient();
    if (!client) {
      return { ok: false, error: 'Cloud authentication is not configured.' };
    }
    if (newPassword.length < 6) {
      return { ok: false, error: 'Password must be at least 6 characters long.' };
    }
    try {
      const { error } = await client.auth.updateUser({ password: newPassword });
      if (error) {
        return { ok: false, error: normalizeAuthError(error.message) };
      }
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to update password.';
      return { ok: false, error: normalizeAuthError(msg) };
    }
  }

  async signOut(): Promise<void> {
    const client = getSupabaseClient();
    if (!client) return;
    try {
      await client.auth.signOut();
    } catch {
      // Clear local session regardless of network failure
    }
  }
}
