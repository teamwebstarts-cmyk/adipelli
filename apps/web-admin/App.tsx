import React, { Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import { privateRoutes, publicRoutes } from './routes/allRoutes';
import PageNotFound from './screens/PageNotFound';

const App: React.FC = () => {

  return (

    <Suspense fallback={<div style={{ padding: '50px', textAlign: 'center' }}>Loading...</div>}>
      <Routes>
        {/* Public routes (login, forgot password, etc.) */}
        {publicRoutes.map(route => (
          <Route key={route.path} path={route.path} element={route.element} />
        ))}

        {/* Layout ALWAYS visible */}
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
      </Routes>
    </Suspense>
  );
};

export default App;
