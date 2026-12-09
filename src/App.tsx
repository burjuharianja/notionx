import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { WorkspaceProvider } from './context/WorkspaceContext';
import { PomodoroProvider } from './context/PomodoroContext';
import {
  AuthOnlyRoute,
  ProtectedRoute,
  PublicOnlyRoute,
} from './components/auth/RouteGuards';
import { AppLayout } from './components/layout/AppLayout';
import { PageLoadingState } from './components/ui/LoadingState';

const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const OnboardingPage = lazy(() =>
  import('./pages/OnboardingPage').then((m) => ({ default: m.OnboardingPage }))
);
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const TasksPage = lazy(() =>
  import('./pages/TasksPage').then((m) => ({ default: m.TasksPage }))
);
const NotesPage = lazy(() =>
  import('./pages/NotesPage').then((m) => ({ default: m.NotesPage }))
);
const BucketListPage = lazy(() =>
  import('./pages/BucketListPage').then((m) => ({ default: m.BucketListPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);

export function App() {
  return (
    <AuthProvider>
      <WorkspaceProvider>
        <PomodoroProvider>
          <BrowserRouter>
          <Suspense
            fallback={
              <div className="min-h-screen bg-cream flex items-center justify-center">
                <PageLoadingState label="Opening Little Space..." />
              </div>
            }
          >
            <Routes>
              {/* Public auth routes */}
              <Route element={<PublicOnlyRoute />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
              </Route>

              {/* Authenticated onboarding route (create or join workspace) */}
              <Route element={<AuthOnlyRoute />}>
                <Route path="/onboarding" element={<OnboardingPage />} />
              </Route>

              {/* Protected workspace routes */}
              <Route element={<ProtectedRoute />}>
                <Route element={<AppLayout />}>
                  <Route path="/" element={<DashboardPage />} />
                  <Route path="/tasks" element={<TasksPage />} />
                  <Route path="/notes" element={<NotesPage />} />
                  <Route path="/bucket-list" element={<BucketListPage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
          </BrowserRouter>
        </PomodoroProvider>
      </WorkspaceProvider>
    </AuthProvider>
  );
}

export default App;
