import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { KINETIC_ROUTES, KineticRoutePath } from '../tokens/routes';

interface RouterContextValue {
  pathname: KineticRoutePath;
  navigate: (to: KineticRoutePath, options?: { replace?: boolean }) => void;
  isActive: (path: KineticRoutePath, matchPaths?: KineticRoutePath[]) => boolean;
}

const RouterContext = createContext<RouterContextValue | null>(null);

const KNOWN_PATHS = new Set<string>(Object.keys(KINETIC_ROUTES));

function getBasePrefix(): string {
  try {
    const raw = import.meta.env.BASE_URL;
    if (typeof raw === 'string' && raw.trim() && raw.trim() !== '/') {
      return `/${raw.trim().replace(/^\/+|\/+$/g, '')}`;
    }
  } catch {
    // Node test runtime
  }
  return '';
}

function stripBase(rawPath: string): string {
  const base = getBasePrefix();
  if (!base) return rawPath || '/';
  if (rawPath === base || rawPath === `${base}/`) return '/';
  if (rawPath.startsWith(`${base}/`)) {
    return rawPath.slice(base.length) || '/';
  }
  return rawPath || '/';
}

function withBase(routePath: KineticRoutePath): string {
  const base = getBasePrefix();
  if (!base) return routePath;
  return routePath === '/' ? `${base}/` : `${base}${routePath}`;
}

function normalizePath(rawPath: string): KineticRoutePath {
  const stripped = stripBase(rawPath);
  const cleaned = stripped.replace(/\/+$/, '') || '/';
  if (KNOWN_PATHS.has(cleaned)) {
    return cleaned as KineticRoutePath;
  }
  if (cleaned === '/app' || cleaned.startsWith('/app/')) {
    return '/app/dashboard';
  }
  return '/';
}

export const RouterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [pathname, setPathname] = useState<KineticRoutePath>(() =>
    normalizePath(typeof window !== 'undefined' ? window.location.pathname : '/')
  );

  useEffect(() => {
    const handlePopState = () => {
      setPathname(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback(
    (to: KineticRoutePath, options?: { replace?: boolean }) => {
      const target = normalizePath(to);
      if (target === pathname) return;

      if (typeof window !== 'undefined') {
        const browserUrl = withBase(target);
        if (options?.replace) {
          window.history.replaceState({}, '', browserUrl);
        } else {
          window.history.pushState({}, '', browserUrl);
        }
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
      setPathname(target);
    },
    [pathname]
  );

  const isActive = useCallback(
    (path: KineticRoutePath, matchPaths?: KineticRoutePath[]) => {
      if (pathname === path) return true;
      if (matchPaths && matchPaths.includes(pathname)) return true;
      return false;
    },
    [pathname]
  );

  const value = useMemo(
    () => ({ pathname, navigate, isActive }),
    [pathname, navigate, isActive]
  );

  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
};

export function useKineticRouter(): RouterContextValue {
  const ctx = useContext(RouterContext);
  if (!ctx) {
    throw new Error('useKineticRouter must be used inside <RouterProvider>.');
  }
  return ctx;
}

interface KineticLinkProps extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to: KineticRoutePath;
  replace?: boolean;
}

export const KineticLink: React.FC<KineticLinkProps> = ({
  to,
  replace,
  onClick,
  children,
  ...rest
}) => {
  const { navigate } = useKineticRouter();

  const handleClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    ) {
      return;
    }
    event.preventDefault();
    navigate(to, { replace });
  };

  return (
    <a href={withBase(to)} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
};
