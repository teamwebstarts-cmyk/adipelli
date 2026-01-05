import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSession } from '../contexts/SessionContext';
import { UserRole } from '@adipeli/shared-types/src/user';
import { Loader } from '../components/common/Loader';

interface ProtectedRouteProps {
    allowedRoles?: UserRole[];
    children?: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ allowedRoles, children }) => {
    const { isLoggedIn, isCheckingSession, user } = useSession();
    const location = useLocation();

    if (isCheckingSession) {
        return <Loader centered message="Authenticating..." />;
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
