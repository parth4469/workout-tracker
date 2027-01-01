import type { AuthService } from './authTypes';
import { SupabaseAuthProvider } from './supabaseAuthProvider';

let activeAuthService: AuthService = new SupabaseAuthProvider();

export function getAuthService(): AuthService {
  return activeAuthService;
}

export function isCloudAuthConfigured(): boolean {
  return activeAuthService.isConfigured();
}

export function setAuthServiceForTesting(service: AuthService | null): void {
  activeAuthService = service ?? new SupabaseAuthProvider();
}

/**
 * Singleton proxy delegating to the active AuthService implementation
 * (SupabaseAuthProvider in production, InMemoryAuthProvider in automated tests).
 */
export const authService: AuthService = {
  isConfigured: () => activeAuthService.isConfigured(),
  getSession: () => activeAuthService.getSession(),
  onAuthStateChange: (listener) => activeAuthService.onAuthStateChange(listener),
  signUpWithEmail: (params) => activeAuthService.signUpWithEmail(params),
  signInWithEmail: (email, password) => activeAuthService.signInWithEmail(email, password),
  signInWithGoogle: (redirectTo) => activeAuthService.signInWithGoogle(redirectTo),
  sendPasswordReset: (email, redirectTo) => activeAuthService.sendPasswordReset(email, redirectTo),
  updatePassword: (newPassword) => activeAuthService.updatePassword(newPassword),
  signOut: () => activeAuthService.signOut(),
};
