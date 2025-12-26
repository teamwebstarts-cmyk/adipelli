import React, { Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import MainLayout from './layouts/MainLayout';
import { privateRoutes, publicRoutes } from './routes/allRoutes';
import PageNotFound from './screens/PageNotFound';
import { SessionProvider } from './contexts/SessionContext';
import { ProtectedRoute } from './routes/ProtectedRoute';

const App: React.FC = () => {

  return (
    <SessionProvider>
      <Suspense fallback={<div style={{ padding: '50px', textAlign: 'center' }}>Loading...</div>}>
        <Toaster position="top-right" containerStyle={{ zIndex: 99999 }} />
        <Routes>
          {/* Public routes (login, forgot password, etc.) */}
          {publicRoutes.map(route => (
            <Route key={route.path} path={route.path} element={route.element} />
          ))}

          {/* Protected Routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<MainLayout />}>
              {/* Default route */}
              <Route index element={<Navigate to="/dashboard" replace />} />

              {/* Private routes */}
              {privateRoutes.map(route => (
                <Route key={route.path} path={route.path} element={route.element} />
              ))}

              {/* 404 INSIDE layout */}
              <Route path="*" element={<PageNotFound />} />
            </Route>
          </Route>
        </Routes>
      </Suspense>
    </SessionProvider>
  );
};

export default App;
