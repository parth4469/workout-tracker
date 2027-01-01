import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

export type AuthModalIntent = 'get-started' | 'login' | 'register-email' | 'guest-switch';

interface AuthModalContextValue {
  isOpen: boolean;
  intent: AuthModalIntent;
  openAuthModal: (intent?: AuthModalIntent) => void;
  closeAuthModal: () => void;
}

const AuthModalContext = createContext<AuthModalContextValue | null>(null);

export const AuthModalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [intent, setIntent] = useState<AuthModalIntent>('get-started');

  const openAuthModal = useCallback((nextIntent: AuthModalIntent = 'get-started') => {
    setIntent(nextIntent);
    setIsOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setIsOpen(false);
  }, []);

  const value = useMemo(
    () => ({ isOpen, intent, openAuthModal, closeAuthModal }),
    [isOpen, intent, openAuthModal, closeAuthModal]
  );

  return <AuthModalContext.Provider value={value}>{children}</AuthModalContext.Provider>;
};

export function useAuthModal(): AuthModalContextValue {
  const ctx = useContext(AuthModalContext);
  if (!ctx) {
    throw new Error('useAuthModal must be used inside <AuthModalProvider>.');
  }
  return ctx;
}
