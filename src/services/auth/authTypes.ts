export type AuthProviderKind = 'email' | 'google' | 'local';

export type AuthChangeEventKind =
  | 'INITIAL_SESSION'
  | 'SIGNED_IN'
  | 'SIGNED_OUT'
  | 'TOKEN_REFRESHED'
  | 'USER_UPDATED'
  | 'PASSWORD_RECOVERY';

export interface AuthUser {
  id: string;
  email: string | null;
  displayName: string;
  provider: AuthProviderKind;
  emailConfirmed?: boolean;
}

export type AuthResult =
  | {
      ok: true;
      user: AuthUser | null;
      requiresEmailConfirmation?: boolean;
      redirecting?: boolean;
    }
  | {
      ok: false;
      error: string;
    };

export type AuthStateListener = (user: AuthUser | null, event?: AuthChangeEventKind) => void;

export interface AuthService {
  isConfigured(): boolean;
  getSession(): Promise<AuthUser | null>;
  onAuthStateChange(listener: AuthStateListener): () => void;
  signUpWithEmail(params: {
    email: string;
    password: string;
    displayName: string;
    emailRedirectTo?: string;
  }): Promise<AuthResult>;
  signInWithEmail(email: string, password: string): Promise<AuthResult>;
  signInWithGoogle(redirectTo?: string): Promise<AuthResult>;
  sendPasswordReset(
    email: string,
    redirectTo?: string
  ): Promise<{ ok: boolean; error?: string }>;
  updatePassword(newPassword: string): Promise<{ ok: boolean; error?: string }>;
  signOut(): Promise<void>;
}
