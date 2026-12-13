import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './components/AppLayout';
import { ProtectedRoute, PublicOnlyRoute } from './components/RouteGuards';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ReadingsPage from './pages/ReadingsPage';
import Spinner from './components/Spinner';
import NotFoundPage from './pages/NotFoundPage';

// Charts are only needed on the reports page, so load that bundle on demand.
const ReportsPage = lazy(() => import('./pages/ReportsPage'));

export default function App() {
  return (
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Navigate to="/readings" replace />} />
          <Route path="/readings" element={<ReadingsPage />} />
          <Route
            path="/reports"
            element={<Suspense fallback={<Spinner label="Loading reports" />}><ReportsPage /></Suspense>}
          />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
