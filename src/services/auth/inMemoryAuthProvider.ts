import type {
  AuthChangeEventKind,
  AuthResult,
  AuthService,
  AuthStateListener,
  AuthUser,
} from './authTypes';

interface InMemoryAccount {
  user: AuthUser;
  password: string;
}

/**
 * Deterministic in-memory AuthService implementation for automated Node tests.
 * Tracks invocation counts so tests can assert Guest Demo triggers zero auth calls.
 */
export class InMemoryAuthProvider implements AuthService {
  private accounts = new Map<string, InMemoryAccount>();
  private currentUser: AuthUser | null = null;
  private listeners = new Set<AuthStateListener>();
  public callCounts = {
    getSession: 0,
    signUpWithEmail: 0,
    signInWithEmail: 0,
    signInWithGoogle: 0,
    sendPasswordReset: 0,
    updatePassword: 0,
    signOut: 0,
  };
  public resetTokensSent: string[] = [];

  constructor(options?: { seedUsers?: Array<{ id: string; email: string; password: string; displayName: string; provider?: 'email' | 'google' }> }) {
    if (options?.seedUsers) {
      for (const seed of options.seedUsers) {
        const cleanEmail = seed.email.trim().toLowerCase();
        this.accounts.set(cleanEmail, {
          password: seed.password,
          user: {
            id: seed.id,
            email: cleanEmail,
            displayName: seed.displayName,
            provider: seed.provider ?? 'email',
            emailConfirmed: true,
          },
        });
      }
    }
  }

  isConfigured(): boolean {
    return true;
  }

  async getSession(): Promise<AuthUser | null> {
    this.callCounts.getSession += 1;
    return this.currentUser;
  }

  onAuthStateChange(listener: AuthStateListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  async signUpWithEmail(params: {
    email: string;
    password: string;
    displayName: string;
  }): Promise<AuthResult> {
    this.callCounts.signUpWithEmail += 1;
    const cleanEmail = params.email.trim().toLowerCase();
    if (this.accounts.has(cleanEmail)) {
      return { ok: false, error: 'An account with this email already exists.' };
    }
    const user: AuthUser = {
      id: `user-${this.accounts.size + 1}`,
      email: cleanEmail,
      displayName: params.displayName.trim() || 'Athlete',
      provider: 'email',
      emailConfirmed: true,
    };
    this.accounts.set(cleanEmail, { user, password: params.password });
    this.currentUser = user;
    this.emit(user, 'SIGNED_IN');
    return { ok: true, user, requiresEmailConfirmation: false };
  }

  async signInWithEmail(email: string, password: string): Promise<AuthResult> {
    this.callCounts.signInWithEmail += 1;
    const cleanEmail = email.trim().toLowerCase();
    const record = this.accounts.get(cleanEmail);
    if (!record || record.password !== password) {
      return { ok: false, error: 'Incorrect email or password.' };
    }
    this.currentUser = record.user;
    this.emit(record.user, 'SIGNED_IN');
    return { ok: true, user: record.user };
  }

  async signInWithGoogle(): Promise<AuthResult> {
    this.callCounts.signInWithGoogle += 1;
    const email = 'google.athlete@kinetic.fit';
    let record = this.accounts.get(email);
    if (!record) {
      record = {
        password: '',
        user: {
          id: `google-user-${this.accounts.size + 1}`,
          email,
          displayName: 'Google Athlete',
          provider: 'google',
          emailConfirmed: true,
        },
      };
      this.accounts.set(email, record);
    }
    this.currentUser = record.user;
    this.emit(record.user, 'SIGNED_IN');
    return { ok: true, user: record.user };
  }

  async sendPasswordReset(email: string): Promise<{ ok: boolean; error?: string }> {
    this.callCounts.sendPasswordReset += 1;
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail.includes('@')) {
      return { ok: false, error: 'Enter a valid email address.' };
    }
    this.resetTokensSent.push(cleanEmail);
    return { ok: true };
  }

  async updatePassword(newPassword: string): Promise<{ ok: boolean; error?: string }> {
    this.callCounts.updatePassword += 1;
    if (!this.currentUser?.email) {
      return { ok: false, error: 'No active user session.' };
    }
    if (newPassword.length < 6) {
      return { ok: false, error: 'Password must be at least 6 characters long.' };
    }
    const record = this.accounts.get(this.currentUser.email.toLowerCase());
    if (record) {
      record.password = newPassword;
    }
    this.emit(this.currentUser, 'USER_UPDATED');
    return { ok: true };
  }

  async signOut(): Promise<void> {
    this.callCounts.signOut += 1;
    this.currentUser = null;
    this.emit(null, 'SIGNED_OUT');
  }

  triggerPasswordRecovery(user: AuthUser): void {
    this.currentUser = user;
    this.emit(user, 'PASSWORD_RECOVERY');
  }

  private emit(user: AuthUser | null, event: AuthChangeEventKind): void {
    for (const listener of this.listeners) {
      listener(user, event);
    }
  }
}
