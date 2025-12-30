import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSession } from '../contexts/SessionContext';
import { UserRole } from '@adipeli/shared-types/src/user';

interface ProtectedRouteProps {
    allowedRoles?: UserRole[];
    children?: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ allowedRoles, children }) => {
    const { isLoggedIn, isCheckingSession, user } = useSession();
    const location = useLocation();

    if (isCheckingSession) {
        return (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
                <div style={{ width: '40px', height: '40px', border: '3px solid #E5E7EB', borderRadius: '50%', borderTopColor: '#4F46E5', animation: 'spin 1s linear infinite' }}></div>
                <span style={{ marginLeft: '10px' }}>Loading...</span>
            </div>
        );
    }

    if (!isLoggedIn) {
        return <Navigate to="/" state={{ from: location }} replace />;
    }

    if (allowedRoles && user) {
        if (!allowedRoles.includes(user.role)) {
            return <Navigate to="/unauthorized" replace />;
        }
    }

    return children ? <>{children}</> : <Outlet />;
};
