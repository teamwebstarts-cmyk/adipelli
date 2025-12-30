import React, { Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import MainLayout from './layouts/MainLayout';
import { privateRoutes, publicRoutes } from './routes/allRoutes';
import PageNotFound from './screens/PageNotFound';
import { SessionProvider } from './contexts/SessionContext';
import { ProtectedRoute } from './routes/ProtectedRoute';

import PublicRoute from './routes/PublicRoute'; // Add import

const App: React.FC = () => {

    return (
        <SessionProvider>
            <Suspense fallback={<div style={{ padding: '50px', textAlign: 'center' }}>Loading...</div>}>
                <Toaster position="top-right" containerStyle={{ zIndex: 99999 }} />
                <Routes>
                    {/* Public routes - wrapped in PublicRoute */}
                    {publicRoutes.map(route => (
                        <Route
                            key={route.path}
                            path={route.path}
                            element={
                                <PublicRoute>
                                    {route.element}
                                </PublicRoute>
                            }
                        />
                    ))}

                    {/* Main Application Layout (Protected) */}
                    <Route element={<MainLayout />}>
                        {privateRoutes.map(route => (
                            <Route
                                key={route.path}
                                path={route.path}
                                element={
                                    <ProtectedRoute allowedRoles={route.roles}>
                                        {route.element}
                                    </ProtectedRoute>
                                }
                            />
                        ))}
                        {/* 404 for protected paths */}
                        <Route path="*" element={<PageNotFound />} />
                    </Route>
                </Routes>
            </Suspense>
        </SessionProvider>
    );
};

export default App;
