import React from 'react';
import { KineticStoreProvider } from './KineticStoreContext';
import { ActiveSessionProvider } from './ActiveSessionContext';
import { KineticStorageService } from '../services/storage/kineticStorage';

export const KineticProviders: React.FC<{
  storage?: KineticStorageService;
  children: React.ReactNode;
}> = ({ storage, children }) => {
  return (
    <KineticStoreProvider storage={storage}>
      <ActiveSessionProvider>{children}</ActiveSessionProvider>
    </KineticStoreProvider>
  );
};
