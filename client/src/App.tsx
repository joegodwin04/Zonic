import type { ReactNode } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { HomePage } from './pages/HomePage';
import { DiscoverPage } from './pages/DiscoverPage';
import { MyRoomsPage } from './pages/MyRoomsPage';
import { FriendsPage } from './pages/FriendsPage';
import { RecentPage } from './pages/RecentPage';
import { RoomPage } from './pages/RoomPage';
import { SettingsPage } from './pages/SettingsPage';
import { WelcomePage } from './pages/WelcomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { useAuth } from './contexts/AuthContext';
import { AuthLoadingScreen } from './components/ui/AuthLoadingScreen';
import { BackendUnavailableScreen } from './components/ui/BackendUnavailableScreen';

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading, backendError, retryAuth } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <AuthLoadingScreen />;
  }

  if (backendError) {
    return <BackendUnavailableScreen error={backendError} onRetry={retryAuth} />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return <>{children}</>;
}

function PublicAuthRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <AuthLoadingScreen />;
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

function RootRoute() {
  const { isAuthenticated, isLoading, backendError, retryAuth } = useAuth();

  if (isLoading) {
    return <AuthLoadingScreen />;
  }

  if (backendError) {
    return <BackendUnavailableScreen error={backendError} onRetry={retryAuth} />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/welcome" replace />;
  }

  return (
    <AppShell>
      <HomePage />
    </AppShell>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<RootRoute />} />
      <Route path="/welcome" element={<PublicAuthRoute><WelcomePage /></PublicAuthRoute>} />
      <Route path="/login" element={<PublicAuthRoute><LoginPage /></PublicAuthRoute>} />
      <Route path="/register" element={<PublicAuthRoute><RegisterPage /></PublicAuthRoute>} />
      <Route path="/room/:code" element={<ProtectedRoute><RoomPage /></ProtectedRoute>} />
      <Route path="/discover" element={<ProtectedRoute><AppShell><DiscoverPage /></AppShell></ProtectedRoute>} />
      <Route path="/rooms" element={<ProtectedRoute><AppShell><MyRoomsPage /></AppShell></ProtectedRoute>} />
      <Route path="/friends" element={<ProtectedRoute><AppShell><FriendsPage /></AppShell></ProtectedRoute>} />
      <Route path="/recent" element={<ProtectedRoute><AppShell><RecentPage /></AppShell></ProtectedRoute>} />
      <Route path="/settings" element={<ProtectedRoute><AppShell><SettingsPage /></AppShell></ProtectedRoute>} />
      <Route path="/404" element={<NotFoundPage />} />
      <Route path="*" element={<Navigate to="/404" replace />} />
    </Routes>
  );
}
