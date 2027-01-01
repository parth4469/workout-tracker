import React from 'react';
import { MotionConfig } from 'framer-motion';
import { KineticProviders } from './store';
import { RouterProvider, useKineticRouter } from './router/KineticRouter';
import { AppShell } from './components/kinetic';
import { AuthModalProvider } from './components/auth/AuthModalContext';
import { AuthenticationModal } from './pages/auth/AuthenticationModal';
import { LandingPage } from './pages/home/LandingPage';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { TrainingRoomPage } from './pages/workout/TrainingRoomPage';
import { ActiveWorkoutHandoffPage } from './pages/workout/ActiveWorkoutHandoffPage';
import { CalendarPage } from './pages/calendar/CalendarPage';
import { ProfilePage } from './pages/profile/ProfilePage';
import { WorkspaceRouteView } from './pages/workspace/WorkspaceScaffold';
import { ProgressPage } from './pages/analytics/ProgressPage';
import { ReportsPage } from './pages/reports/ReportsPage';
import { AnatomyPage } from './pages/workspace/AnatomyPage';
import { ExerciseLibraryPage } from './pages/workspace/ExerciseLibraryPage';
import { ActivityPage } from './pages/activity/ActivityPage';
import { PrivacyPolicyPage } from './pages/legal/PrivacyPolicyPage';

const RouteView: React.FC = () => {
  const { pathname } = useKineticRouter();

  if (pathname === '/') {
    return <LandingPage />;
  }

  if (pathname === '/privacy') {
    return <PrivacyPolicyPage />;
  }

  return (
    <AppShell>
      {pathname === '/app/dashboard' ? (
        <DashboardPage />
      ) : pathname === '/app/workout' ? (
        <TrainingRoomPage />
      ) : pathname === '/app/workout/active' ? (
        <ActiveWorkoutHandoffPage />
      ) : pathname === '/app/activity' ? (
        <ActivityPage />
      ) : pathname === '/app/calendar' ? (
        <CalendarPage />
      ) : pathname === '/app/profile' ? (
        <ProfilePage />
      ) : pathname === '/app/analytics' ? (
        <ProgressPage />
      ) : pathname === '/app/reports' ? (
        <ReportsPage />
      ) : pathname === '/app/exercises' ? (
        <AnatomyPage />
      ) : pathname === '/app/exercise-library' ? (
        <ExerciseLibraryPage />
      ) : (
        <WorkspaceRouteView route={pathname} />
      )}
    </AppShell>
  );
};

export const App: React.FC = () => {
  return (
    <MotionConfig reducedMotion="user">
      <KineticProviders>
        <AuthModalProvider>
          <RouterProvider>
            <RouteView />
            <AuthenticationModal />
          </RouterProvider>
        </AuthModalProvider>
      </KineticProviders>
    </MotionConfig>
  );
};

export default App;
