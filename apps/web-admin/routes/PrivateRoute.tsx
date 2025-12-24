import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';

const PrivateRoute: React.FC = () => {
    // Check for token in localStorage
    const token = localStorage.getItem('token');
    const isAuthenticated = !!token; 

    return isAuthenticated ? <Outlet /> : <Navigate to="/login" replace />;
};

export default PrivateRoute;