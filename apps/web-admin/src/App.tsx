import { Suspense, lazy } from 'react';
import { Routes, Route, BrowserRouter, Navigate } from 'react-router-dom';
import Markup from './router/index';

// Lazy load Auth pages
const Login = lazy(() => import('./pages/Login'));

// Dummy state for now - change to true to see the dashboard
const isAuthenticated = true;

function App() {
  let authRoutes = (
    <Routes>
      <Route path="/login" element={<Login />} />
      {/* Redirect any unknown route to login if not authenticated */}
      <Route path="*" element={<Navigate to="/login" />} />
    </Routes>
  );

  return (
    <BrowserRouter>
      <Suspense fallback={<div id="preloader">Loading...</div>}>
        {isAuthenticated ? (
          <Markup />
        ) : (
          <div className="vh-100">{authRoutes}</div>
        )}
      </Suspense>
    </BrowserRouter>
  );
}

export default App;