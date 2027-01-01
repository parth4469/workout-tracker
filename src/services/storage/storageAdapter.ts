export interface KeyValueStorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface AsyncKeyValueStorageAdapter {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
  keys(): Promise<string[]>;
}

export class BrowserLocalStorageAdapter implements KeyValueStorageAdapter {
  getItem(key: string): string | null {
    try {
      if (typeof localStorage === 'undefined') return null;
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  setItem(key: string, value: string): void {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(key, value);
    } catch {
      // Storage quota or private-mode restrictions handled silently by caller diagnostics
    }
  }

  removeItem(key: string): void {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.removeItem(key);
    } catch {
      // Ignore
    }
  }
}

export class InMemoryStorageAdapter implements KeyValueStorageAdapter {
  private map = new Map<string, string>();

  constructor(initial?: Record<string, string>) {
    if (initial) {
      for (const [k, v] of Object.entries(initial)) {
        this.map.set(k, v);
      }
    }
  }

  getItem(key: string): string | null {
    return this.map.has(key) ? this.map.get(key)! : null;
  }

  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }

  removeItem(key: string): void {
    this.map.delete(key);
  }

  clear(): void {
    this.map.clear();
  }

  keys(): string[] {
    return Array.from(this.map.keys());
  }
}

/**
 * Synchronous in-memory cache bridge backed by an AsyncKeyValueStorageAdapter
 * (e.g., Capacitor Preferences or SQLite in Phases 3/4).
 * Call `await adapter.hydrate()` before reading so existing synchronous domain stores work unchanged.
 */
export class CachedAsyncStorageAdapter implements KeyValueStorageAdapter {
  private readonly cache = new Map<string, string>();
  private readonly backing: AsyncKeyValueStorageAdapter;
  private pendingOps: Set<Promise<void>> = new Set();
  private hydrated = false;

  constructor(backing: AsyncKeyValueStorageAdapter) {
    this.backing = backing;
  }

  get isHydrated(): boolean {
    return this.hydrated;
  }

  async hydrate(): Promise<void> {
    const allKeys = await this.backing.keys();
    const entries = await Promise.all(
      allKeys.map(async (key) => [key, await this.backing.getItem(key)] as const)
    );
    this.cache.clear();
    for (const [key, value] of entries) {
      if (value !== null) {
        this.cache.set(key, value);
      }
    }
    this.hydrated = true;
  }

  getItem(key: string): string | null {
    return this.cache.has(key) ? this.cache.get(key)! : null;
  }

  setItem(key: string, value: string): void {
    this.cache.set(key, value);
    this.enqueue(this.backing.setItem(key, value));
  }

  removeItem(key: string): void {
    this.cache.delete(key);
    this.enqueue(this.backing.removeItem(key));
  }

  async flush(): Promise<void> {
    while (this.pendingOps.size > 0) {
      await Promise.allSettled(Array.from(this.pendingOps));
    }
  }

  private enqueue(op: Promise<void>): void {
    const tracked = op.catch(() => {
      // Async persistence failures are surfaced via caller diagnostics without crashing sync state
    });
    this.pendingOps.add(tracked);
    void tracked.finally(() => {
      this.pendingOps.delete(tracked);
    });
  }
}
