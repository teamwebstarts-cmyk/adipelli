import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSession } from '../contexts/SessionContext';

export const ProtectedRoute: React.FC = () => {
    const { isLoggedIn, isCheckingSession } = useSession();
    const location = useLocation();

    if (isCheckingSession) {
        return (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
                <div className="spinner"></div> {/* Basic spinner or loading text */}
                <span style={{ marginLeft: '10px' }}>Loading...</span>
            </div>
        );
    }

    if (!isLoggedIn) {
        // Redirect to login but save the attempted location
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    return <Outlet />;
};
