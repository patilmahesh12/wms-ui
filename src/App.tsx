import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { ToastProvider } from '@/context/ToastContext';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { AppLayout } from '@/components/layout/AppLayout';
import { LoginPage } from '@/pages/LoginPage';
import { WarehouseMapPage } from '@/pages/WarehouseMapPage';
import { ShuttlePage } from '@/pages/ShuttlePage';
import { DashboardPage } from '@/pages/DashboardPage';
import { UsersPage } from '@/pages/UsersPage';
import { ForbiddenPage } from '@/pages/ForbiddenPage';
import { NotFoundPage } from '@/pages/NotFoundPage';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
          {/* Public login route */}
          <Route path="/login" element={<LoginPage />} />

          {/* Protected routes wrapped in AppLayout */}
          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            {/* Root redirects to /map */}
            <Route index element={<Navigate to="/map" replace />} />

            {/* Warehouse Map - accessible to all authenticated roles */}
            <Route path="/map" element={<WarehouseMapPage />} />

            {/* Shuttle Telemetry - accessible to all authenticated roles */}
            <Route path="/shuttle" element={<ShuttlePage />} />

            {/* Dashboard - restricted to Auditor and Admin */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute allowedRoles={['admin', 'auditor']}>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />

            {/* User Administration - restricted to Admin only */}
            <Route
              path="/users"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <UsersPage />
                </ProtectedRoute>
              }
            />

            {/* Explicit forbidden page */}
            <Route path="/forbidden" element={<ForbiddenPage />} />

            {/* 404 catch-all within layout */}
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
};
export default App;
