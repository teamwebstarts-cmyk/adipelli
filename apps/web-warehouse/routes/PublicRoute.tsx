import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useSession } from '../contexts/SessionContext';
import { Loader } from '../components/Loader/Loader';

const PublicRoute: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
    const { isLoggedIn, isCheckingSession } = useSession();

    if (isCheckingSession) {
        return <Loader fullScreen message="Checking session..." />;
    }

    if (isLoggedIn) {
        return <Navigate to="/dashboard" replace />;
    }

    return children ? <>{children}</> : <Outlet />;
};

export default PublicRoute;
