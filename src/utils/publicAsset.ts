/**
 * Resolves a static asset placed in `public/` against Vite's configured `BASE_URL`
 * so assets work identically on root origins (`/` in dev & Capacitor Android)
 * and subpath deployments (`/workout-tracker/` on GitHub Pages).
 */
export function publicAsset(assetPath: string): string {
  const clean = assetPath.replace(/^\/+/, '');
  let base = '/';
  try {
    const raw = import.meta.env.BASE_URL;
    if (typeof raw === 'string' && raw.trim()) {
      base = raw.trim().endsWith('/') ? raw.trim() : `${raw.trim()}/`;
    }
  } catch {
    // Non-Vite Node test runtime
  }
  return `${base}${clean}`;
}
